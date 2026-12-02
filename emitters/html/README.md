# @cssdoc/html

Render the [`@cssdoc/core`](../../packages/core) model to standalone, self-contained HTML — one page per
record plus an index, each with inline styles and no build step. The TypeDoc default-theme analog.

## Usage

```ts
import { readFileSync } from "node:fs";

import { buildHtml } from "@cssdoc/html";

buildHtml({
  css: readFileSync("src/components.css", "utf8"),
  sourceKey: "src/components.css",
  outDir: "docs/api/html",
  title: "CSS API reference",
});
```

The single-source input requires a portable `sourceKey`. `renderPage(entry)` and
`renderIndex(entries)` return HTML strings if you'd rather place the output
yourself. All prose is HTML-escaped; each page is a complete document (dark-mode aware).

For a multi-source project, pass the resolved project instead of `css`:

```ts
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { buildHtml } from "@cssdoc/html";

const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
buildHtml({ project, outDir: "docs/api/html" });
```

The build reports project loading errors rather than writing incomplete output. You can also pass a
prebuilt authoring index as `index`.

Remarks and examples with recorded plain prose modes retain Markdown punctuation as literal text.
Resolved inline references in record summaries, matching remarks, prose examples, and uniquely
matched member descriptions link to record pages using the build's destinations and provider
prefixes. Member references link to the owning record's page.
GitHub-flavored Markdown output passes through `hast-util-sanitize`; authored HTML remains escaped text.

## License

MIT
