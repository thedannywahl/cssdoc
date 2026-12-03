# Documentation site

This package builds [cssdoc.dev](https://cssdoc.dev) with VitePress. The
[docs workflow](../.github/workflows/docs.yml) deploys the build to GitHub Pages after a release or
when run manually.

## Layout

- `next/` contains the authored documentation and workspace API output. It appears on the site only
  while a preview is active.
  - `guide/` groups task-oriented pages under `write/`, `publish/`, and `setup/`.
  - `reference/` groups authoring, project behavior, and specification references.
  - `api/` contains the package catalog, syntax guide, and generated `packages/` API.
  - `playground.md` hosts the preview playground.
- `current/` contains the frozen latest stable docs. `archive/<line>/` contains older stable lines.
- `releases/<version>/` holds exact-release schemas and, for stable releases, a playground bundle.
- `public/` contains static assets. Schema publication also writes ignored generated files here.
- `.vitepress/config/`, `.vitepress/plugins/`, and `.vitepress/theme/` hold site configuration,
  plugins, and presentation. `.vitepress/versions/versions.jsonc` tracks the latest and optional
  preview keys and each version's release and label.
- `scripts/` builds and freezes documentation assets; `tests/` covers the site and its scripts.

Contributor-only engineering notes live in [`.agents/`](../.agents/).

## Commands

Run these from the repository root:

```sh
vp run docs:dev
vp run docs:build
vp run docs:preview
vp run @cssdoc/docs#docs:api
vp run @cssdoc/docs#test:search
vp run @cssdoc/docs#lint:markdown
vp run docs:lint
```

For dev-server flags, run `cd docs && vp run docs:dev --host 127.0.0.1 --port 4173`.
The build publishes schemas and generates the preview API only when a preview is active. TypeDoc
writes generated API pages to `next/api/packages/`; `scripts/copy-schema.mts` writes schema aliases
to `public/`. `scripts/gen-og.mts` regenerates committed social images when branding changes.
VitePress writes its ignored build output to `.vitepress/dist/`.
After building, `test:search` checks each version's results and loaded index in Chromium. Install
the browser once with `cd docs && vp exec playwright install chromium`.
The docs type check includes the version-layout test because the version plugin ships TypeScript
source that requires bundler-style module resolution.

## Editing and releasing

Add pages under `next/` and add their links to `.vitepress/config/sidebar.ts` and, when needed,
`.vitepress/config/theme.ts`. Put whole example projects in [`examples/`](../examples/) and include
them with VitePress snippets. Release snapshots inline those snippets and freeze data loaders.
The build checks local links.

Releases freeze `next/` into `current/` and move superseded lines to `archive/`. Don't hand-edit
the release-owned trees or registry. For live-doc fixes and release steps, see
[RELEASING.md](../RELEASING.md).

The client bundle check enforces raw and compressed limits, with separate caps for large search,
reference, and vendor payloads. If a build exceeds a cap, inspect the named chunk and reduce or
split it rather than raising the cap without measuring the result.
The full site has a 200 MB uncompressed limit. HTML pages over 60 KB are reported as guidance,
not rejected. If the site approaches its limit, review the oldest archive before removing a line.
