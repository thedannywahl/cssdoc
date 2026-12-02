# @cssdoc/llms

Render the [`@cssdoc/core`](../../packages/core) model to an [`llms.txt`](https://llmstxt.org/)-style
digest — a flat, deterministic, token-efficient Markdown summary of every component's surface, sized for
an LLM's context window. One compact block per record; empty facets are omitted.

## Usage

```ts
import { readFileSync } from "node:fs";

import { writeLlms } from "@cssdoc/llms";

writeLlms({
  css: readFileSync("dist/components.css", "utf8"),
  outFile: "llms.txt",
  title: "My CSS",
  intro: "Class-based component styles.",
});
```

`renderLlms(entries, opts)` returns the string. The digest removes unsafe Markdown link destinations
and escapes authored HTML and Vue interpolation outside code spans. Example block:

```md
## button — `.button`

The primary action control.

- Modifiers: `-color-secondary` (A lower-emphasis action.), `-variant-old` (deprecated → `-color-secondary`)
- Parts: `.icon` (A leading glyph.)
- States: `loading`
```

For multi-source output, pass a resolved project to `renderLlms(project)` or
`writeLlms({ project, outFile })`. The project supplies the original lookup and configuration for
privacy projection. Incomplete projects report their loading errors rather than writing partial output.
Resolved references in record summaries and uniquely matched member descriptions link to Markdown
record pages. Set `baseHref` and
`destinations` to match those pages; provider links use the project's provider prefixes.

## License

MIT
