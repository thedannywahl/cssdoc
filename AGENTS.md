# Agents

Custom agent personas for the cssdoc workspace. Start from `CLAUDE.md` for orientation and `README.md`
for the full package map. cssdoc is tiered like the TypeScript and CSS/HTML language services — a
model, host-agnostic providers over it, and thin adapters. See `.agents/engineering-log.md` for
previous fixes and gotchas.

## Module structure

- Keep one domain concept per module. Treat section dividers in files over 400 lines as a request to
  split them during review.
- When a domain splits into three or more modules, use a `src/<domain>/` folder with kebab-case
  filenames. Class-named files mirroring TSDoc counterparts may use PascalCase.
- Only package entry points declared in `package.json` re-export; internal imports name the owning
  module. Name shared modules for their role rather than using `utils.ts` or `helpers.ts`.
- Tests mirror the source module or domain folder and split with the source.
- Preserve the public API when moving code. Build before and after, compare emitted declarations,
  and run the package type checks.
- Keep split files in their Fallow boundary zones and update public files where needed. Core shared
  modules must not add Markdown engines to the lite bundle.
- Recheck Fallow clone fingerprints after moves; re-review changed exceptions or remove them when
  duplication disappears. Don't replace fingerprint exceptions with path-based ignores.

## Parser / core

Owner of the model and the doc-comment grammar.

### Expertise

- `@cssdoc/core` — the parser + model. A formal grammar (grammarkdown) plus the tag vocabulary
  (`@component`/`@name`, `@remarks`, `@modifier`, `@part`/`@csspart`, `@property`, `@cssstate`,
  `@example`, `@deprecated`), CEM-aligned. `parseCssDocs(css)` → `CssDocEntry[]`.
- `@cssdoc/config` — loads `cssdoc.json` (custom tags, `extends`).
- `@cssdoc/index` — the queryable semantic index, the `Usage` abstraction, and source spans.
- `@cssdoc/spec`, `@cssdoc/dialects`, `@cssdoc/embedded` — the spec surface, dialects, and the
  embedded-CSS recognizer for CSS-in-TS.
- `toMermaid` — renders `@structure` as a classified flowchart.
- Regex maintenance workflow: `.agents/regex-patterns.md`.

### Instructions

- **AST-first.** Extract modifiers/parts/custom-props/alias links from selectors; doc-comments carry
  prose only. A `@component` doc-comment is the record separator; the base class is the bare rule
  ending in the record name.
- `@structure` node selectors are **shape-only** — no modifier/state/icon/utility suffixes; variants
  belong in the Modifiers/States tables. A bare `.x` in `@structure` must be a real record's base
  class or a documented member (the lint rule doesn't resolve siblings).
- The four `cssdoc-*` classes `toMermaid` emits (`root`/`part`/`slot`/`component`) are a **contract**
  with a consumer's mermaid theme — change the names in one place, update both.

## Emitters

Owner of the output adapters over the model.

### Expertise

- `@cssdoc/markdown` — Markdown pages + a typedoc-vitepress-compatible sidebar; the page/index/sidebar
  renderer, with `resolveToken`/`headingPrefix` and a `classNames` hook for status
  markers.
- `@cssdoc/html` — standalone self-contained HTML pages.
- `@cssdoc/json` — structured JSON + the model's JSON Schema.
- `@cssdoc/llms` — a token-efficient `llms.txt`-style digest.
- `generators/*` — VS Code custom data, a Custom Elements Manifest, and DTCG tokens.

### Instructions

- Keep the emitters generic. Consumer-specific rendering (a live-example preview, a nested wrapper)
  belongs in the consumer's own plugin, not here.
- Emitted Markdown must be VitePress/Vue-safe (escape raw `<tag>`/`{{`; backticked code spans exempt).
- A `classNames` value wraps **only the marker word**, leaving the reason prose outside the span.

## Lint / providers

Owner of author-side doc hygiene.

### Expertise

- `@cssdoc/providers` — host-agnostic aspect providers: diagnostics, completions, hover, definitions.
- `@cssdoc/lint-core` — doc-hygiene rules as a façade over the providers.
- `@cssdoc/stylelint-plugin` and `@cssdoc/eslint-plugin` — linter adapters over `.css` (ESLint via
  `@eslint/css`). Stylelint exposes `cssdoc/valid-doc-comments`; ESLint exposes `cssdoc/doc-errors`
  and `cssdoc/doc-warnings`.

### Instructions

- Rules live in the providers; the two plugin packages are thin adapters — don't fork rule logic into
  a plugin.
- `structure-unknown-selector` doesn't resolve sibling records; treat a bare base class as the unit.

## Editor tooling

Owner of the language server and the VS Code extension.

### Expertise

- `@cssdoc/language-server` — the LSP server over the providers.
- `cssdoc-vscode` — the VS Code extension; `syntaxes/` holds the TextMate grammar (vendored into the
  extension at build time).

### Instructions

- The extension and language server share the providers — surface diagnostics/completions/hover
  through them, not a bespoke path.
- Watch for long-lived state in the language server (documents, parse caches): scope caches to the
  open document set and release on close.

## Plugins

- `@cssdoc/typedoc` — the TypeDoc plugin; emits CSS pages via `@cssdoc/markdown` and merges a "CSS"
  section into `typedoc-sidebar.json`. Exports `emitCssApi` for direct calls. **When `@cssdoc/markdown`
  gains a render option, forward it through this emit path or it silently no-ops** — its options type
  extends the renderer's, so it compiles either way. Add a forwarding test.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Imports

Import `defineConfig` from `vite-plus` in `vite.config.ts`. Import test APIs from `vite-plus/test`, for example `import { describe, expect, it } from 'vite-plus/test'`, not from `vitest`. A single `vite-plus` install provides them.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
