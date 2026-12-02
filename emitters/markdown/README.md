# @cssdoc/markdown

An emitter for [`@cssdoc/core`](../../packages/core): render the model to markdown reference pages and a
sidebar, in the shape `typedoc-plugin-markdown` / `typedoc-vitepress-theme` expect — so CSS docs theme
identically to a TypeDoc site.

## Install

```sh
npm i -D @cssdoc/markdown @cssdoc/core
```

## Usage

```ts
import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("src/components.css", "utf8"),
  sourceKey: "src/components.css",
  outDir: "docs/api/css",
  baseHref: "/api/css/",
});
```

The single-source input requires a portable `sourceKey`. Writes one page per record, an `index.md`,
and a `css-sidebar.json`. For string output without the
filesystem, use `renderEntry(entry)` and `renderIndex(entries)`.

To build the same multi-source project used by linting, pass a resolved project instead of `css`:

```ts
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { buildCssApi } from "@cssdoc/markdown";

const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
buildCssApi({ project, outDir: "docs/api/css" });
```

The build reports project loading errors rather than writing incomplete output. You can also pass a
prebuilt authoring index as `index`.

Use `parseSidebar(JSON.parse(json))` to validate an existing sidebar before merging it. It checks
nested nodes and optional fields, preserves extra theme metadata, and throws `TypeError` for malformed
data.

The renderer escapes Vue-sensitive prose and removes unsafe Markdown destinations. Links accept
relative, HTTP(S), and `mailto:` destinations; images accept relative and HTTP(S) destinations.
Resolved inline references in record summaries, untargeted remarks, prose examples, and uniquely
matched member descriptions link to record pages using the build's destinations and provider
prefixes. Member references link to the owning record's page.
For 1.0 examples, remarks, and usage, the recorded prose mode controls whether Markdown is interpreted.
Examples with an explicit prose divider aren't automatically fenced.
Unclosed Markdown fences in standalone prose blocks are closed before subsequent generated sections.
Blockquote markers remain intact, including around fenced code.
Inline and indented code containing Vue interpolation uses `v-pre` to keep its contents literal.
Generated code fences expand as needed to contain backticks in their content.

## The `resolveToken` hook

`@cssdoc/markdown` never hard-codes any project's tokens. To show a Type/Value for each consumed custom
property (the "Tokens consumed" table), pass `resolveToken` — e.g. resolve `--mycss-*` against a design
token IR:

```ts
buildCssApi({
  css,
  sourceKey: "src/components.css",
  outDir,
  resolveToken: (name) => {
    const token = tokenByName.get(name);
    return token ? { syntax: token.syntax, value: resolveValue(token.value) } : undefined;
  },
});
```

Without it, consumed tokens are listed by name only. An authored `@token --x — <desc>` adds a
Description column for tokens found via `var()`; an authored name absent from the CSS is diagnosed and
doesn't add a token to the emitted list.

## Other `renderEntry` / `buildCssApi` options

- **`resolveSource(entry)`** — return `{ href, label? }` to render a `**Source:**` link. The parser
  records `entry.source` (line/column, plus `file` when you pass `fileName` to the parse).
- **`importSnippet(entry)`** — return a snippet rendered as a fenced block in the "Usage" section,
  alongside any authored `@usage` prose (e.g. the `@import` line and class-prefix convention).
- **`baseHref`** — the link prefix for `@related` cross-links (defaults to `./`; set `""` for names only).
- **`sectionOrder`** — reorder or drop the `##` sections (see `DEFAULT_SECTION_ORDER` / `SectionKey`),
  so you don't need a post-processor.

## License

MIT
