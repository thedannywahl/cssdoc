# @cssdoc/language-server

An editor-agnostic [LSP](https://microsoft.github.io/language-server-protocol/) server for the
documented CSS surface, over [`@cssdoc/providers`](../../packages/providers). It offers tag, class, modifier, and custom-property completions; documentation hover; definitions;
diagnostics and deprecation quick fixes; semantic tokens for doc comments; and custom-property inlay
hints. Client capabilities and settings determine which features are displayed.

## Use it

Start `cssdoc-language-server --stdio` and provide workspace folders through LSP. Each
`cssdoc.json` or `cssdoc.jsonc` defines its project through `sources`, or discovers CSS files in
its directory by default. Without a governing config, an open file has its own incomplete scope.

When a client supports `workspace/configuration`, the server reads its `cssdoc` settings separately
for each workspace folder and reloads them after configuration changes. Other clients can push
settings under `cssdoc` with `workspace/didChangeConfiguration`. Client settings override
initialization options.

When the client supports watched-file registration, changes to workspace stylesheets and config files
refresh the index. The server also refreshes on document saves and uses unsaved text from open indexed
files. Clients without file watching need a save or server restart to pick up external changes.

The [language server reference](https://cssdoc.dev/guide/language-server-reference) lists all
settings and capabilities. For editor-specific setup, including Neovim and Helix, see the
[editor guide](https://cssdoc.dev/guide/editor). The server requires Node.js 26 or newer.
Hovers use portable Markdown by default; clients supporting VS Code's icons and theme HTML can set
the `hoverPresentation` initialization option to `"vscode"`.

```jsonc
{
  "command": "cssdoc-language-server",
  "args": ["--stdio"],
}
```

Or embed the pure service (no LSP runtime):

```ts
import { createIndex } from "@cssdoc/index";
import { CssDocLanguageService } from "@cssdoc/language-server";

const service = new CssDocLanguageService(createIndex(css, { file: "components.css" }));
service.completions(documentText, { line, character });
service.diagnostics(documentText);
```

## License

MIT
