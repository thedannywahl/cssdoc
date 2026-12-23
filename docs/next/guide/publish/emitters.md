# Generate documentation

Turn the button from [Document a component](/guide/write/authoring) into Markdown pages.
Use Node.js 26.15.1 or later and run these commands beside button.css.

## Install the emitter

```sh
npm install -D @cssdoc/markdown
```

## Write a build script

Save this as build-css-docs.mjs:

<<< ../../../../examples/documentation/guide-publish-emitters/write-a-build-script.mjs.txt{js}

Run `node build-css-docs.mjs`. Open generated/css/button.md: it contains the button description,
quiet modifier, and consumed custom property. The build also writes index.md and css-sidebar.json.
The sourceKey is a portable project-relative identity, not an absolute machine path.

## Build a project

For multiple files, install @cssdoc/config and create cssdoc.json:

```sh
npm install -D @cssdoc/config
```

Keep its installed version aligned with @cssdoc/markdown.

<<< ../../../../examples/documentation/guide-publish-emitters/build-a-project.json{json}

Use the project loader in your build script:

<<< ../../../../examples/documentation/guide-publish-emitters/build-a-project-2.mjs.txt{js}

The resolved project supplies cross-file references and the original context for private links.
Fix project loading errors before publishing. Builds remove only previously tracked generated pages;
review untracked output yourself.

## Choose an output

### Standalone HTML

Install `@cssdoc/html` to generate browser pages without a client-side framework:

```sh
npm install -D @cssdoc/html
```

```js
import { buildHtml } from "@cssdoc/html";

buildHtml({
  css: "/** @component button - A button. */ .button {}",
  sourceKey: "button.css",
  outDir: "generated/css",
  theme: {
    id: "brand",
    contractVersion: 1,
    css: ":root { --cssdoc-color-link: #075e9b; }",
  },
  hooks: {
    sections: [
      {
        key: "custom:note",
        title: "Usage note",
        render: ({ entry, escapeHtml }) => `<p>Use ${escapeHtml(entry.name)} consistently.</p>`,
      },
    ],
  },
});
```

The index and record pages embed their default stylesheet and require no JavaScript. Authored
links and images may still use external resources. A Content Security Policy must permit the inline
stylesheet, for example with an appropriate hash. Private content is excluded by default. Theme CSS
and hook callbacks are trusted programmatic inputs; callback HTML isn't sanitized. Consumers are
responsible for their content's safety and accessibility, including any markup replaced by hooks.
See the [HTML API](/api/packages/@cssdoc/html/) for the full programmatic API.

#### Themes

`renderPage`, `renderIndex`, and `buildHtml` accept the same optional `theme` and `language`
settings. The default language is `en`. `language` must be a valid BCP 47 tag and is escaped
for the document shell.

An `HtmlTheme` is versioned trusted CSS appended after the built-in standalone stylesheet. Use
`--cssdoc-*` properties to override design tokens without rebuilding every default rule:

```ts
import { buildHtml, type HtmlTheme } from "@cssdoc/html";

const theme: HtmlTheme = {
  id: "brand",
  contractVersion: 1,
  css: `
    :root {
      --cssdoc-color-background: #f5f8fc;
      --cssdoc-color-text: #18324a;
      --cssdoc-color-link: #075e9b;
      --cssdoc-font-family-body: "Atkinson Hyperlegible", system-ui, sans-serif;
    }
  `,
};

buildHtml({
  css: "/** @component card */ .card {}",
  sourceKey: "components.css",
  outDir: "dist",
  theme,
  language: "en-GB",
});
```

The built-in tokens are:

- Colors: `--cssdoc-color-text` (`CanvasText`), `--cssdoc-color-background` (`Canvas`),
  `--cssdoc-color-link` (`inherit`), `--cssdoc-color-border` (`#8884`),
  `--cssdoc-color-badge-border` (`#8886`), `--cssdoc-color-code-background` (`#8881`),
  `--cssdoc-color-table-border` (`#8883`), `--cssdoc-color-warning-background` (`#f5a5`), and
  `--cssdoc-color-warning-border` (`#d80`).
- Typography and sizing: `--cssdoc-font-family-body` (`system-ui, sans-serif`),
  `--cssdoc-font-family-code` (`ui-monospace, monospace`), and
  `--cssdoc-content-width` (`60rem`).
- Spacing and shape: `--cssdoc-page-spacing` and `--cssdoc-section-spacing` (`2rem`),
  `--cssdoc-cell-spacing` (`0.4em 0.6em`), `--cssdoc-small-radius` (`3px`), and
  `--cssdoc-pill-radius` (`999px`).
- Focus: `--cssdoc-focus-outline` (`2px solid Highlight`).

Theme CSS is trusted programmatic input, not sanitized author prose. The renderer rejects any
case-insensitive `</style` sequence so a stylesheet cannot terminate the inline style element.
Themes add no external assets or runtime dependencies.

The stable styling hooks use the `cssdoc-` class and `--cssdoc-*` custom-property namespaces. The
shell exposes `data-cssdoc-theme`; section headings use IDs formed from `cssdoc-section-` and their
canonical section key, with characters outside ASCII letters, digits, and hyphens encoded as
`_u<hex>_`. Existing `.badge`, `.warn`, and `.prose-plain` classes remain as aliases for
compatibility. Other generated classes, markup details, and whitespace are not stable theme APIs.

#### HTML and CSS support

Generated pages use a skip link, semantic `header` and `main` landmarks, labeled `section` elements,
column-scoped table headers, and captions. Wide tables scroll inside a keyboard-focusable region
rather than forcing the whole page to overflow. Links remain underlined, keyboard focus is visible,
forced-colors mode uses system colors for key boundaries, and reduced-transparency mode uses the
page background for code and warning surfaces. Layout uses logical CSS properties
and a narrow-viewport fallback; cascade layers and balanced headings are progressive enhancements.
The base layout remains usable when those enhancements are ignored.

The minimum support target for full CSS enhancements is Chrome/Edge 99, Firefox 97, and Safari 15.4,
the first releases supporting CSS cascade layers according to [MDN's `@layer` compatibility data](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer#browser_compatibility).
This is a fixed feature floor, not a claim that those are the latest stable releases. Older browsers
can still read the semantic HTML and retain the unlayered baseline styles, but they are outside the
supported target. [Logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values)
and [forced-colors mode](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) are
used as documented progressive CSS features.

Theme CSS is appended after the defaults. Unlayered consumer rules can override the default rules;
the built-in `cssdoc.enhancements` layer only supplies optional improvements and does not change the
base layout. Prefer token overrides for color, spacing, and typography. If a render hook replaces
the default document, index, or section markup, the hook is responsible for preserving equivalent
landmarks, labels, keyboard access, and heading structure.

#### Rendering hooks

`renderPage`, `renderIndex`, and `buildHtml` accept the same optional `hooks` object. It provides
one document-shell callback, one index callback, and ordered record-section callbacks:

```ts
import { buildHtml, type HtmlRenderHooks } from "@cssdoc/html";

const hooks: HtmlRenderHooks = {
  document: ({ defaultHtml, kind, escapeHtml }) =>
    defaultHtml.replace(
      "</body>",
      `<footer data-page="${escapeHtml(kind)}">Generated for this project</footer></body>`,
    ),
  index: ({ body, entries, escapeHtml }) =>
    body.replace(
      "</main>",
      `<p>${entries.map((entry) => escapeHtml(entry.name)).join(", ")}</p></main>`,
    ),
  sections: [
    {
      key: "modifiers",
      render: ({ defaultContent }) => `<div class="my-modifiers">${defaultContent}</div>`,
    },
    {
      key: "custom:usage-note",
      title: "Usage note",
      render: ({ entry, escapeHtml }) => `<p>${escapeHtml(entry.name)} usage notes.</p>`,
    },
  ],
};

buildHtml({
  css: "/** @component card */ .card {}",
  sourceKey: "components.css",
  outDir: "dist",
  hooks,
});
```

The index hook runs after public projection, receives the projected entries and default index body,
and returns the replacement body. The document hook runs last for each page and returns the complete
document; its context includes the page kind, destination-relative `baseHref`, theme ID, language,
body, and default document. A built-in section hook replaces that section's content while retaining
its heading. A `custom:<id>` hook adds a titled section in registration order immediately before
Related (or after the ordered sections when Related is omitted). Empty section output omits that
section. Built-in keys are canonicalized before duplicate checks, so aliases such as `usage` and
`remarks:usage` cannot both be registered. Custom IDs use letters, digits, dots, underscores, and
hyphens.

Hook contexts expose detached, deeply frozen public projections, the page kind and destination
context, plus `escapeHtml` and `isSafeUrl` helpers. Internal records and private content are removed
before callbacks unless the existing visibility options explicitly include them. Hooks are trusted
build-time code: returned HTML is not sanitized, so consumers own its safety and accessibility.
Invalid hook configuration and callback failures throw; callback errors are wrapped in
`HtmlRenderHookError` with the hook name and page. Builds render all pages before writing, so a hook
failure leaves the output directory untouched. Filesystem failures can still leave partial output.

#### Publishing and security

The default document embeds its stylesheet and favicon and requires no client-side JavaScript.
Authored links and images may still refer to external resources. The inline stylesheet requires a
Content Security Policy that permits it; policies that forbid inline styles need an appropriate
hash or another permitted deployment strategy.

Themes and hooks are trusted programmatic inputs, not executable settings loaded from untrusted
JSON configuration. The default renderer sanitizes authored Markdown and checks prose URLs; it
doesn't sanitize HTML returned by hooks. The default shell and maintained examples target WCAG 2.2
AA, but automated checks alone don't establish conformance. Consumers are responsible for the
accessibility and safety of their authored content, themes, and hook output.

### Other outputs

| Task                                 | Next step                                            |
| ------------------------------------ | ---------------------------------------------------- |
| Standalone browser pages             | [HTML API](/api/packages/@cssdoc/html/)              |
| Model JSON or schema                 | [JSON API](/api/packages/@cssdoc/json/)              |
| A compact LLM digest                 | [llms API](/api/packages/@cssdoc/llms/)              |
| CSS pages in TypeDoc                 | [TypeDoc guide](/guide/publish/publish-with-typedoc) |
| Web component, token, or editor data | [Generator guide](/guide/publish/generators)         |

See [output reference](/reference/project/outputs) for input modes, paths, privacy, and cleanup,
or [render settings](/reference/project/config-render) for sections and example selection.
