# Generate documentation

Turn the button from [Document a component](/guide/write/authoring) into Markdown pages.
Use Node.js 26 or later and run these commands beside button.css.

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
review older untracked output yourself after upgrading.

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
See the [HTML API](/api/packages/@cssdoc/html/) and
[package documentation](https://www.npmjs.com/package/@cssdoc/html) for the theme tokens, stable
anchors, hook ordering, and browser support policy.

| Task                                 | Next step                                            |
| ------------------------------------ | ---------------------------------------------------- |
| Standalone browser pages             | [HTML API](/api/packages/@cssdoc/html/)              |
| Model JSON or schema                 | [JSON API](/api/packages/@cssdoc/json/)              |
| A compact LLM digest                 | [llms API](/api/packages/@cssdoc/llms/)              |
| CSS pages in TypeDoc                 | [TypeDoc guide](/guide/publish/publish-with-typedoc) |
| Web component, token, or editor data | [Generator guide](/guide/publish/generators)         |

See [output reference](/reference/project/outputs) for input modes, paths, privacy, and cleanup,
or [render settings](/reference/project/config-render) for sections and example selection.
