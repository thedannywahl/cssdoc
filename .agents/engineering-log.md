# Engineering log

Hard-won fixes and gotchas from cssdoc work, including those found in downstream documentation sites.
Each entry is symptom → root cause → the durable rule. Version and PR numbers are left out; the lesson
is timeless.

## ArkType model schema precompilation

The model's recursive scope and draft-07 export fallbacks can't currently be precompiled as
standalone validators by `@ark/aot`. Its analyzer rejects the generated fallback callbacks and
the fail-closed predicate fallback, so there is no equivalent AOT bundle to benchmark. Keep the
dynamic model and public `ArkErrors` behavior unless precompilation can preserve both validation
and schema export. Per-type `jsonSchema` metadata replaces the generated schema rather than merging
constraints into it; using it for uniqueness would duplicate the array schema and risk drift.

The explicit finite-number predicate also protects model validation when an application enables
ArkType's global `numberAllowsInfinity` option. Don't remove it based on the default alone.

## Bundling the VS Code language server as ESM

The forked server runs as ESM even though the extension client remains CommonJS. Bundled CommonJS
dependencies still need a `createRequire(import.meta.url)` banner. Bundle css-tree from its
self-contained `dist/csstree.esm.js`: its `lib/` entry resolves data files relative to itself, which
fails after bundling. Set the server's esbuild `mainFields` to `["module", "main"]` so jsonc-parser
and similar packages resolve their ESM builds instead of UMD factories with runtime relative requires.

## Declaration bundle diffs after module splits

Splitting source modules can reorder bundled declarations, change generated chunk names and aliases,
and remove private class members from declaration output even when public signatures stay the same.
Byte-for-byte declaration diffs therefore need review; don't treat a changed bundle as proof of a
public API change, or a passing package-resolution check as proof of compatibility. Compare exported
names, kinds, and signatures, including referenced types, and check type assignability against an
identical-build control to distinguish cross-build private type identities from new differences.

## Keep release-pinned documentation inputs visible to analysis

The 0.20 playground imports npm aliases such as `@cssdoc/core-020`. Fallow resolves those imports
to the canonical package name and can report the alias itself as unused. Keep the narrowly named
alias exceptions in the docs workspace settings while those imports exist; don't remove the pinned
runtimes or lower the dependency and health gates to silence that resolver limitation.

The 0.19 registry release didn't publish every package. The migration test fixture bundles the
parser, index, embedded scanner, and providers from the `v0.19.0` source tag; don't substitute
another release's providers. Its API reference, schemas, grammar, and examples also come from that
tag.

The initial 0.20 current tree lacked its generated API reference, so local search and API links
couldn't reach it. Its restored reference comes from `v0.20.1`, and its frozen sidebar uses that
reference rather than the workspace API. Future promotions must retain the generated reference.

Migration validation orchestrates the index and providers, whereas config loading doesn't. Keep
the migration files in their own boundary rather than allowing every config file to import
providers. The native architecture regression checks both the allowed migration and forbidden
loader paths.

## Banner presentation and release policy have different owners

The docs use `vitepress-plugin-banner` for rendering, positioning, locale-aware
rules, and theme colors. Keep release detection, current-version links, and
llms.txt link visibility in this site's theme adapter.

The docs catalog uses the published package. After updating it, restart the docs dev
server if VitePress continues serving an optimized copy of the previous version.

Register `banner()` from the package root in the docs Vite configuration. It keeps the package in
VitePress's SSR pipeline; otherwise Node tries to load the default theme's CSS
directly while rendering pages. The theme uses `banner.Layout`, which loads its
styles automatically; don't import package subpaths.

## Regex flag rewrites break source consumers

**Symptom** — After converting regex factories to native literals, an ignore-case autofix removed
lowercase branches from shared patterns. Modifier extraction and syntax highlighting stopped
recognizing lowercase names.

**Root cause** — The rewrite preserved direct matching by adding `i`, but consumers of `.source`
didn't inherit that flag. TextMate grammars also store pattern text rather than native regex objects.

**Fix / rule** — Author canonical patterns as native literals, derive registry metadata from those
declarations, and keep `use-ignore-case` off for shared source fragments. Clone native patterns when
independent flags or global state are needed. Use `RegExp.escape` for literal runtime input, not for
configured regex syntax. Don't apply regex autofixes in bulk before checking capture shapes, flags,
source consumers, and adversarial input.

Allow explicit hyphen escapes in the native `no-useless-escape` rule. They prevent accidental ranges
and avoid conflicting with regex-plugin fixes that serialize character classes with `\-`.
Generator-owned model declarations must stay outside lint autofixes as well as formatting.

Hoist stateless regex literals out of repeated parser and provider calls, and reuse identical
declarations within a module. Keep global and sticky matchers scoped to their owners: their
`lastIndex` is mutable, so sharing them needs a separate state-lifetime review.

Put longer overlapping alternatives before their prefixes (`jsx` before `js`, and `revert-layer`
before `revert`) so direct matches capture the complete token. Keep Unicode identifier characters
and ASCII separator whitespace in disjoint selector branches. Remove captures only after checking
their consumers, including named-group objects passed to helpers; update positional consumers when
removing an earlier group.

Unanchored scans can retry an otherwise linear matcher at every character. Guard numeric,
identifier, and terminal-compound starts with their continuation boundaries; don't split a token
and retry its suffix. Anchor the private function-parameter scan, whose caller only consumes the
captured body. Bracket scans must exclude unquoted, unescaped nested openers, not just consecutive
`[[` runs. Reuse the canonical attribute matcher in modifier extraction and preserve quoted and
escaped brackets. Fence indentation excludes its newline delimiter so blank lines can't be
rescanned. Regression tests use 100,000 repetitions with a one-second budget and check captures and
editor diagnostic offsets.

When a whitespace prefix overlaps a prose capture, capture the separator once and trim at the
consumer. For free-form description separators, don't retry a whitespace run at every character.
Keep greedy identifier boundaries explicit when the following capture accepts the same characters.
The attribute scanners retain empty unquoted class values, but modifier attributes reject
whitespace-only values.

## Documentation bundle warnings hide different kinds of payloads

**Symptom** — Documentation builds reported a redundant CodeMirror import and oversized JavaScript
chunks.

**Root cause** — The editor imported CodeMirror state dynamically after dependencies had already
loaded it statically. Mermaid loaded with the site theme, and the playground bundled several
dependencies together. Generated reference/search data and prebundled vendor grammars/layout engines
also exceeded the ordinary code threshold; module splitting can't divide those individual modules.

**Fix / rule** — Import CodeMirror state consistently, load Mermaid only when rendering a mounted
diagram, and split client dependencies by package. Leave the SSR graph alone: package grouping can
introduce initialization cycles there. Preserve execution order in the client graph.

The documentation build enforces raw and gzip limits rather than merely suppressing warnings:

| Payload            | Raw bytes | Gzip bytes |
| ------------------ | --------: | ---------: |
| Ordinary code      |   500,000 |    200,000 |
| ELK layout engine  | 1,600,000 |    500,000 |
| Mermaid grammar    |   700,000 |    150,000 |
| Local search index | 1,350,000 |    270,000 |
| Pattern reference  |   750,000 |     45,000 |

The exceptions cover measured, indivisible payloads with limited headroom. Every module in an
exception chunk must belong to that payload; adding ordinary application code restores the ordinary
limit. Keep the full search index, reference examples, and Mermaid diagram/layout features.

## Playground HTML editor crashes, or preset changes leave stale text

**Symptom** — The HTML editor stayed blank with a Lezer `TreeNode.nextChild` error. A preset selected
while an editor loaded could leave its text out of sync with the resolved model.

**Root cause** — Different copies of `@lezer/common` broke the HTML parser's tree identity checks.
Separately, the editor captured its initial document before awaiting the language extension; prop
changes during that wait couldn't update an editor that didn't exist yet.

**Fix / rule** — Keep Lezer's shared tree runtime on one version through the workspace override.
Finish loading editor extensions before reading the current props, and skip editor creation if the
component unmounted while loading.

## A new `@cssdoc/markdown` render option silently no-ops in TypeDoc output

**Symptom** — A render option (e.g. `classNames` for status-marker pills) worked when calling the
renderer directly but had no effect through the `@cssdoc/typedoc` path that consumers use. No error —
it just didn't apply.

**Root cause** — `@cssdoc/typedoc`'s `emitCssApi` **cherry-picks** options into its internal
`buildCssApi` call. Its options type _extends_ the renderer's `RenderEntryOptions`, so a new option
compiles fine, but the cherry-pick doesn't forward it, so it's dropped at runtime.

**Fix / rule** — When you add a render option to `@cssdoc/markdown`, forward it through the
`@cssdoc/typedoc` emit path in the same change, and add a forwarding test that asserts the option
reaches the render call. Don't rely on the type check — the extends relationship hides the gap.

## Status-marker spans must wrap only the marker word

**Symptom** — Deprecation and release-stage pills rendered as a giant highlighted block: the whole
sentence (`Deprecated — use .x` and the reason prose) sat inside the styled span.

**Root cause** — The `classNames` wrapping originally spanned the entire marker sentence, including the
trailing reason prose, so the pill styling ballooned to cover it.

**Fix / rule** — Wrap **only the marker word** (`Deprecated`, `experimental`) in the span and leave the
reason prose outside it (``<span>Deprecated</span> — use `.x`.``). Drop the code-span backticks around
a stage word so it styles as a bare pill. The pure-Markdown fallback (no `classNames`) stays plain text.

## Emitted Markdown must be VitePress/Vue-safe

**Symptom** — A page failed to compile with a fatal "Element is missing end tag" when a `@summary`
contained raw markup like `native <dialog>`.

**Root cause** — Consumers render emitted Markdown through VitePress, which compiles it with Vue's SFC
parser. Raw `<tag>` and `{{` in prose are interpreted as Vue syntax.

**Fix / rule** — The emitter escapes raw `<tag>`/`{{` in prose it renders (an `escProse()` does this;
backticked code spans are exempt, since VitePress marks them `v-pre`). Keep that escaping when adding
prose-bearing output.

## `@structure` is shape-only, and the lint rule doesn't resolve siblings

**Symptom** — `structure-unknown-selector` flagged a valid `@structure` node, or a modifier-laden node
selector leaked variant styling into the structure tree.

**Root cause** — `@structure` describes DOM **shape**. Node selectors that carry modifier/state/icon
suffixes conflate shape with variants, and the `structure-unknown-selector` check doesn't resolve
sibling records — it only knows the record's own base class and documented members.

**Fix / rule** — Keep `@structure` node selectors bare (`.tab.-selected` → `.tab`); put variants in the
Modifiers/States tables. A bare `.x` in `@structure` must be a real record's base class or a documented
member of the current record.

## `toMermaid` `classDef` is a contract with the consumer's mermaid theme

**Context, not a bug.** `@cssdoc/core`'s `toMermaid` renders `@structure` as a classified flowchart and
emits `classDef cssdoc-root` / `cssdoc-part` / `cssdoc-slot` / `cssdoc-component`. Mermaid compiles a
`classDef` into inline `!important`, which a consumer can't override — so a consumer theme strips those
`classDef` lines from the graph source and repaints via `themeCSS` targeting the `.node.cssdoc-*`
classes. Those four class names couple cssdoc to any consumer's mermaid theme: **change a name here,
and every consumer's theme must change with it.**

## Not yet distilled

Two cssdoc investigations lived only in chat transcripts that don't survive the instance migration and
weren't captured in a memory file — the **language-server / VS Code extension memory leak** and the
**external symbol link warnings**. If either resurfaces, treat it as new and add an entry here.
