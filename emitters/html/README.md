# @cssdoc/html

Renders the [`@cssdoc/core`](https://www.npmjs.com/package/@cssdoc/core) model as standalone,
self-contained HTML pages and an index, using shared project resolution and public projection.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/1.0/guide/publish/emitters) | [API Reference](https://cssdoc.dev/1.0/api/packages/@cssdoc/html/)

## Themes

`renderPage`, `renderIndex`, and `buildHtml` accept the same optional `theme` and `language`
settings. The default language remains `en`. `language` must be a valid BCP 47 tag and is escaped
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
