<script setup>
import { VPBadge, VPButton } from "vitepress/theme";
</script>

# Set up your editor

<div class="editor-download-cta">
  <p>Download the cssdoc extension for your editor.</p>
  <div class="editor-download-cta__buttons">
    <VPButton
      class="pantoken-vscode -icon-vscode"
      text="VS Code"
      href="https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode"
    />
    <VPButton
      class="pantoken-vscodium"
      text="VSCodium"
      href="https://open-vsx.org/extension/cssdoc/cssdoc-vscode"
    />
    <span class="editor-download-cta__button">
      <VPButton
        class="pantoken-zed -icon-zedindustries"
        theme="alt"
        aria-describedby="zed-coming-soon"
        disabled
      >
        Zed
      </VPButton>
      <VPBadge id="zed-coming-soon" text="Coming soon" type="info" class="top-right" />
    </span>
  </div>
</div>

Open a project with documented CSS to get tag completions, hover information, and diagnostics while
you work.

## VS Code and compatible editors

Select **Switch to Pre-Release Version** on the VS Code Marketplace extension page. A pre-release
version is also available on Open VSX. VS Code previews use the current stable major/minor with
increasing patch numbers starting at 1000, so the extension version differs from the npm package
version. The extension bundles its matching server; you don't need a separate npm server installation
for it.

Open `button.css` from
[Getting started](/guide/getting-started) and type `@` on a new line inside its doc comment.
The completion menu should list cssdoc tags.
The extension also serves open untitled and virtual documents. Features that depend on a filesystem
project use the available project context.

The extension uses the sources in the nearest cssdoc config. To include Vue styles and limit the
project to `src`, add this to `cssdoc.json`:

```json [vs-code-and-compatible-editors.json]
{
  "configVersion": 1,
  "sources": ["src/**/*.{css,vue}"]
}
```

The server uses the nearest [cssdoc config](/guide/setup/config) for each stylesheet. For extension
settings such as hover display, see the [language server reference](/reference/project/language-server).

## Other LSP editors

Install the language server in your project and make its executable available to your editor. For
example, with Vite+:

```sh
vp add -D @cssdoc/language-server@next
export PATH="$PWD/node_modules/.bin:$PATH"
```

Start your editor from the project directory in that shell. On Windows, add the project's
`node_modules/.bin` directory to `PATH` using your shell's syntax. The server needs Node.js 26 or
newer.

The server uses the nearest [cssdoc config](/guide/setup/config) and its `sources`, or discovers CSS in
that config's directory when `sources` is omitted. Add embedded files to `sources` explicitly.
Completion, hover, definitions, diagnostics, quick fixes, semantic tokens, and inlay hints
depend on your client's capabilities and settings. See the
[language server reference](/reference/project/language-server) for settings, initialization options,
and refresh behavior.

### Neovim

For Neovim 0.11 or later, add this to your Lua configuration:

```lua [neovim.lua]
vim.lsp.config("cssdoc", {
  cmd = { "cssdoc-language-server", "--stdio" },
  root_markers = { { "cssdoc.json", "cssdoc.jsonc", "package.json", ".git" } },
  filetypes = {
    "css", "scss", "less", "html", "vue", "svelte", "astro", "markdown",
    "javascript", "javascriptreact", "typescript", "typescriptreact",
  },
})
vim.lsp.enable("cssdoc")
```

Open a supported file under a project root, then use `:checkhealth vim.lsp` to check the client.
Configure `sources` in `cssdoc.jsonc` to include embedded stylesheets.

### Helix

Add this to `.helix/languages.toml` to attach cssdoc alongside Helix's default CSS language server:

```toml [helix.toml]
[language-server.cssdoc]
command = "cssdoc-language-server"
args = ["--stdio"]

[[language]]
name = "css"
language-servers = ["vscode-css-language-server", "cssdoc"]
```

The `language-servers` list replaces the configured list for that language. Add cssdoc to other
languages in the same way, keeping the existing servers you use. Start Helix from the project root.

### Zed

The cssdoc Zed extension is in development and isn't published yet. To try it locally, install Rust
with rustup, run **zed: install dev extension**, and select the `servers/zed` directory from the
cssdoc repository. Open a trusted project containing documented CSS.

The extension uses a configured executable or one on the worktree's `PATH` before attempting to
install its pinned language server. Automatic installation needs network access and Node.js 26 or
newer, and the pinned version must be published. To select a locally built server, set its absolute
path and arguments in `.zed/settings.json`:

```json [zed.json]
{
  "lsp": {
    "cssdoc-language-server": {
      "binary": {
        "path": "/absolute/path/to/cssdoc-language-server",
        "arguments": ["--stdio"]
      }
    }
  }
}
```

Zed reads `initialization_options` and `settings` from the same entry. Settings use a nested
`cssdoc` object; initialization options use the flat names in the language server reference.
If startup fails, check **zed: open log**, the project trust prompt, Node.js, and the executable.
Zed disables semantic tokens by default; set `"semantic_tokens": "combined"` for the language to
request them alongside Tree-sitter highlighting. Zed's CSS configuration doesn't continue comment
lines with `*` automatically.

### Troubleshooting

- Check that `cssdoc-language-server` is on the editor's `PATH` and that the client sends the intended
  project directory as a workspace folder.
- Make sure the stylesheet is included in the server's index and that its nearest cssdoc config is
  valid. The server shows an error when a config is invalid and continues with partial settings,
  so editor results may differ from command-line checks until you fix it. Check the language
  server log for discovery and provider errors.
- If your client doesn't support watched-file registration, save an open document or restart the
  server after changing files outside the editor.
