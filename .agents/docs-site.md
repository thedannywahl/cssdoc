# Maintaining the documentation site

This package builds [cssdoc.dev](https://cssdoc.dev) with VitePress. The
[docs workflow](../.github/workflows/docs.yml) deploys the build to GitHub Pages after a release or
when run manually.

Paths in the layout and commands below are relative to `docs/` unless stated otherwise.

## Layout

- `stable/` contains the editable stable documentation and workspace API output. `next/` exists
  only during preview authoring, seeded from `stable/` with `vp run docs:preview:start`.
  The built site includes `next/` only while a published preview is active and never serves `stable/`.
  - `guide/` groups task-oriented pages under `write/`, `publish/`, and `setup/`.
  - `reference/` groups authoring, project behavior, and specification references.
  - `api/` contains the package directory, an old highlighting-route redirect, and generated `packages/` API. TypeDoc
    writes `packages/` into the active authoring tree, and Git ignores it.
  - `playground.md` hosts the workspace playground.
- `current/` contains the frozen latest stable docs. `archive/<line>/` contains older stable lines.
  Each frozen tree keeps its release-owned navigation and data in `snapshot/`, including
  `sidebar.json` and `nav.json`.
  API navigation keeps the package catalog shallow and loads the active version's TypeDoc sidebar
  after hydration. Only the active package expands, with collapsible symbol categories. Frozen
  versions use their own generated TypeDoc data without rewriting the snapshot.
  The site's `transformPageData` hook sets `outline: 2` on generated TypeDoc pages, including
  archived references, so their on-page table of contents lists only H2 headings. Authored pages
  keep their own outline settings and the site's deep-outline default.
- `releases/<version>/` holds exact-release schemas. Only the current stable line also has a
  `playground/dist/` bundle; archiving a line retires its playground.
- `public/` contains static assets. Schema publication also writes ignored generated files here.
- `.vitepress/config.ts` assembles the site. `.vitepress/config/`, `.vitepress/plugins/`, and
  `.vitepress/theme/` hold site configuration, plugins, and presentation.
  `.vitepress/versions/versions.jsonc` tracks the latest and optional preview keys and each
  version's release and label.
- `.vitepress/data/` holds VitePress data loaders that pages import. Release snapshots freeze their
  output.
- `.vitepress/generated/` holds committed generated source, such as the regex capture-name map that
  `vp run sync:regex` writes. Don't edit it by hand.
- `scripts/` builds and freezes documentation assets. `tests/` mirrors the modules it covers, and
  `tests/content/` checks authored content, such as CSS examples, playground markup, and
  suppression highlighting.
- Top-level config files: `vite.config.ts` defines the package tasks, `eslint.config.mjs` and
  `.markdownlint-cli2.jsonc` configure Markdown linting, `typedoc.json` and `tsconfig.typedoc.json`
  configure the API build, and `env.d.ts` declares module types for the theme.

Contributor-only engineering notes live in [`.agents/`](../.agents/). The docs Markdown lint task
also checks them with markdownlint.

## Commands

Run these from the repository root:

```sh
vp run docs:dev
vp run docs:preview:start
vp run docs:build
vp run docs:preview
vp run @cssdoc/docs#docs:api
vp run @cssdoc/docs#test:search
vp run @cssdoc/docs#lint:markdown
vp run docs:lint
```

You don't need `cd docs &&` first. Put dev-server flags right after the task name, as in
`vp run docs:dev --host 127.0.0.1 --port 4173`. Don't add `--` before them: `vp run` passes a
literal `--` through, and VitePress then ignores the flags without an error.
Every build publishes schemas: `scripts/copy-schema.mts` writes schema aliases to `public/`.
Production builds regenerate TypeDoc only for a registered preview. Dev and `docs:api` generate
into the active authoring tree's `api/packages/`, without recreating a retired `next/` tree.
`scripts/gen-og.mts` regenerates committed social images when branding changes.
VitePress writes its ignored build output to `.vitepress/dist/`.
After building, `test:search` checks each version's results and loaded index in Chromium. The docs
workflow runs it before deploying. Install
the browser once with `cd docs && vp exec playwright install chromium`.
The docs type check includes the version-layout test because the version plugin ships TypeScript
source that requires bundler-style module resolution.

## Editing and releasing

Add pages under `stable/` (or `next/` during preview authoring) and add their links to `.vitepress/config/sidebar.ts` and, when needed,
`.vitepress/config/theme.ts`. Put whole example projects in [`examples/`](../examples/) and include
them with VitePress snippets. Release snapshots inline those snippets and freeze data loaders.
The build checks local links.

Releases freeze the active authoring tree into `current/` and move superseded lines to `archive/`.
A stable release also promotes reusable `next/` sources into `stable/` and removes the consumed preview tree. Don't hand-edit
the release-owned trees or registry. For live-doc fixes and release steps, see
[RELEASING.md](../RELEASING.md).

The client bundle check enforces raw and compressed limits, with separate caps for large search,
reference, and vendor payloads. If a build exceeds a cap, inspect the named chunk and reduce or
split it rather than raising the cap without measuring the result.
The full site has a 200 MB uncompressed limit. The build lists every HTML page over 60 KB, largest
first, as guidance, but doesn't reject them. If the site approaches its limit, review the oldest archive before removing a line.

## Content ownership and checks

Keep Guides task-oriented, Reference complete, and API symbol pages generated from source TSDoc.
Substantive CSS, markup, config, and script examples live in `examples/documentation/` (or existing
shared `examples/` projects) and are included with VitePress `<<<`. Prefer whole files for copyable
instructions and named regions for excerpts. Commands, output, and small syntax forms can stay inline.
JavaScript/TypeScript templates use .mjs.txt/.ts.txt/.tsx.txt so they stay source assets rather than
repository application modules. Imports display the intended filename and language. Content tests
parse their syntax, validate JSONC configs, resolve displayed CSS imports, and copy complete scripts
unchanged to executable filenames before running first-use workflows.

Rule data has a separate owner: import catalog facts from `@cssdoc/rules` and descriptions/fixtures
from `@cssdoc/rules/docs` through build-time data loaders. Render consumer/config context with each
fixture, and improve explanations in the rules package rather than copying them into Markdown.
Release tooling freezes both snippets and data, so historical pages don't read current inputs.

Public TSDoc documents accepted inputs, defaults, returned outcomes, effects/errors, and useful
examples. Private comments can be shorter: explain consequential assumptions, source units,
ownership, ordering, and lifecycle rather than restating local types. Keep internals out of API
navigation. TypeDoc validates named declarations; `api-comments.test.mjs` checks public class/interface
members separately from inferred catalog data cells, whose explanations belong to the rule data.
Generated Webref declarations get their comments from `scripts/generation/sync-webref.mts`.

The 1.0 rewrite covers 16 task guides and focused authoring/project/specification references. The
27-package API directory and public subpaths are generated at build time. Imported-example tests
exercise configuration schemas, first-run parsing, single-source/project Markdown builds, and
HTML/JSON/digest/generator output. Preserve old page anchors when splitting topics.

Run `vpr docs:dev` (or `vp run docs:dev`) to preview `stable/` sources under the current version's
normal URLs, without a synthetic preview version. Preview detection requires `next/index.md`;
empty directories and leftover generated API files don't activate a preview. Restart the dev server
after changing the active authoring tree. To begin the next preview, run
`vp run docs:preview:start`, then restart the dev server and open `/next/`. The command copies
editable stable sources, not frozen published pages or generated API output, and refuses to replace
an existing preview. An unpublished preview uses `Next (local)` in the switcher; a registered
preview keeps its published metadata. Other versions keep their frozen published content.

This dev-only overlay does not edit `versions.jsonc`, freeze a release, or publish packages/schemas.
The ordinary site build intentionally omits `next/` until release tooling registers a preview. Do
not manually promote the registry or rewrite historical snapshots to author content. Registry
availability of beta install commands remains a publication-time check; local tests use built
workspace packages.

Documentation-only updates don't require a package release. Edit and preview `stable/`, then refresh
the published snapshot on `release/<line>` with `vp run docs:snapshot`, or use
`vp run docs:snapshot --allow-topic` on a topic branch matching the exact current stable package
version. Review and commit `current/` with the authored changes. After merge, successful exact-source
CI dispatches the docs deployment even when the merge also changes tooling or packages without
bumping the version. Stable source edits alone aren't published. Follow the docs-only workflow in
[`RELEASING.md`](../RELEASING.md) to commit, integrate, and deploy that snapshot.

The local-search build adapter splits large serialized indexes into separate data chunks and
reconstructs the exact original string before MiniSearch loads it. It preserves every indexed page,
locale isolation, and the existing chunk budgets. No search fields or examples are dropped to fit
a limit. Tests verify reconstruction, Unicode boundaries, unchanged small/SSR inputs, and budgets.
