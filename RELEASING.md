# Releasing

Changesets now records release impact during development; see
[contributor instructions](CONTRIBUTING.md#recording-release-impact). Its fixed group contains public
npm packages only. Private packages don't receive Changesets versions or tags, and the VS Code
extension retains its Marketplace allocation. Changesets setup doesn't bump beta.2 or publish.
Don't cut a release during this migration:
publication now requires verified release-branch CI artifacts, and the permission-separated workflow
is still being wired. None of this work authorizes publishing rc.1.

The Changesets fixed pattern explicitly excludes `@cssdoc/docs`: merely ignoring a private package
doesn't exclude its version from prerelease counter calculations. The preparation adapter keeps
Changesets' base version and release notes, but starts a newly entered rc channel at `.1`. Subsequent
rc versions use the native counter. Isolated tests cover beta.2 -> rc.1 -> rc.2 -> 1.0.0, preserving
published beta notes and private package versions. This doesn't enter prerelease mode in the checkout
or authorize a release.

cssdoc uses **Conventional Commits** for commits and **Changesets** for versions and changelogs.
Public npm packages share a fixed version; private tooling and Marketplace versions remain separate.
Prepared versions must pass CI before publication.

## Day to day

Write [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`,
`refactor:`, `chore:`, `feat!:` / `BREAKING CHANGE:` for majors). CI lints every PR's commits and runs
the full gate (`build`, `check`, `test`, `publint`, and Are the Types Wrong?).
The type-package check uses pnpm-packed tarballs and ATTW's ESM-only profile, matching the published
packages' module format.
Packages with declaration maps include their source files; the declaration-map test checks that
packed maps and their source references resolve inside each tarball.

Webref data is pinned and updated deliberately, not as part of grouped dependency updates. Bump
`@webref/css` and `@webref/elements` in their own commit, run `vp install` and `vp run sync:webref`,
and describe changed accepted values or diagnostics in the changelog. Updates that only accept more
values or add warnings can ship in a patch; new error diagnostics wait for a minor release.

CI packs every public workspace once with `vp run artifacts:npm`, validates those tarballs with
`vp run check:publish` (strict publint and one ATTW JSON invocation per archive), and runs
`vp run smoke:consumer:prepacked` to install the same tarballs outside the checkout.
Installed resolution must stay inside that installation and use the same candidates for transitive
cssdoc imports. The check loads every public export, exercises the language-server binary and CLI,
and covers runtime and lite parsing, declarations, clean and dirty lint output, and a required-file
removal control. Reports include archive checksums and per-surface results; CI uploads them even when
a check fails.

For the same candidate checks locally, run:

```sh
vp run build
vp run artifacts:npm
vp run check:publish
vp run smoke:consumer:prepacked
```

Packing writes fresh immutable directories under `.release-artifacts/npm/` and replaces the
candidate pointer only after every archive passes inspection. Reuse verifies the source commit,
dirty-worktree state, complete public package set, sizes, checksums, safe paths, and packed manifests.
The prepacked smoke doesn't build or pack again. Local dirty candidates support validation only;
candidate metadata isn't proof of successful CI and doesn't authorize publication.
CI retains the checked archives as `npm-candidates-<run-attempt>`. Standalone `vp run smoke:consumer`
still builds and packs for development; it doesn't require an existing candidate set.

Publication no longer repacks. Every publication or tag-only retry verifies the successful
release/1.0 CI run, exact source SHA, workflow, run attempt, and `ci-gate` through GitHub's API. It
downloads that attempt's npm artifact, checks the Actions ZIP digest and exact member inventory,
and revalidates package bytes and clean source provenance before any registry mutation.
Existing npm versions are reused only when their SHA-512 integrity matches the verified tarballs.
Publication verifies registry integrity afterward and repairs channel/next tags independently,
without moving either backwards. Local dry runs can inspect existing candidates but can't authorize
registry writes. The release workflow remains migration work.

Validate the packaged preview extension with `vp run ext:package:preview` followed by
`vp run ext:test:vsix` (use `ext:package` for a stable package). The check installs an immutable copy
through VS Code's URI-based installation API in a temporary profile, verifies the installed
extension and server versions, and requires CSSDoc hover from the bundled server. It never uses
your normal extension directory or user profile. It tests the minimum supported VS Code version,
retains the downloaded editor under `.release-artifacts/vscode-test/`, and writes hash-bound
validation evidence under `.release-artifacts/` only after the host checks succeed.

Read-only CI packages and installs the VSIX, builds the docs, checks versioned search, and retains
the verified outputs under run-attempt-specific artifact names. A separate required job tests and
packages the Zed archive. Branch-based Zed candidates don't require a release tag; tag builds still
reject a mismatched version. Publication and deployment consumption of these outputs remains
migration work.

After both producers succeed, branch CI seals their exact bytes into `release-assets-<attempt>`.
The flat inventory binds the source commit, CI run and attempt, public and editor versions,
toolchain/platform, completed gates, sizes, and SHA-256 hashes. It includes the original npm
archives, installed-host-bound VSIX, WASI2 Zed archive, a tar of search-verified docs, and the
exact version's authored root release notes. The collector checks Actions' ZIP digests, rejects
unexpected members, verifies every payload, and never rebuilds or repacks packages or extensions.
PR CI retains producer outputs but doesn't seal publishable assets; the aggregate gate requires
sealing for branch runs. The sealed record isn't publication authorization: consumers must still
revalidate successful exact-source release-branch CI on every attempt.

Local Zed packaging needs Rustup's `wasm32-wasip2` target and `llvm-tools` component. Use the Rustup
compiler rather than a host-only Homebrew compiler; CI installs both components explicitly.

## Preparing a release

```sh
vp run release rc
# Or, when promoting the stable contract:
vp run release stable
```

Preparation requires a clean, complete checkout of `release/1.0` or the generated
`changeset-release/release-1.0` branch. It uses Changesets' native prerelease/version commands,
formats authored release notes with the official GitHub changelog plugin, and synchronizes schemas,
Zed, VS Code, the docs registry and snapshots, README links, rule URLs, and the lockfile.
Root notes summarize each authored public change once, grouped by its highest requested bump;
package changelogs retain native fixed-group dependency entries. Historical release sections stay intact.
GitHub-linked committed notes require `GITHUB_TOKEN` with repository read permissions.
Preparation doesn't run the full validation suite, commit, tag, push, or publish.
Snapshot helpers can build the assets they need.

Run `vp run ready` on the prepared source to validate it. That gate includes the docs build and a
fresh coverage run with measured Fallow health reports.
That coverage run executes the test suite; `ready` doesn't run an ordinary suite first as well.
CI validates PRs, main, and release/1.0 through the stable `ci-gate` status. Vite task-output caches
avoid repeated unchanged builds, but never replace exact-commit validation evidence.
The structural Fallow gate intentionally runs without coverage. Its summary includes static CRAP
estimates, not measured coverage failures; `vp run fallow:health:report` shows their details. The
later coverage run writes full and production
reports to `.coverage-reports/fallow-measured.json` and
`.coverage-reports/fallow-measured-production.json`, and displays the production findings. Some
functions may still use estimated coverage where the report can't match them. CRAP remains
advisory; coverage thresholds and the structural health gate remain enforced.

Preparation records ignored recovery metadata in `.release-artifacts/preparation.json`.
A completed run can repeat only when its base commit, mode, and generated output still match.
A failed or modified run refuses to overwrite files. Preserve its output for diagnosis and retry
from a fresh clean checkout of the recorded base commit; don't discard unrelated work.

## Documentation versions and schemas

The release hook updates `docs/.vitepress/versions/versions.jsonc`; don't rotate versions by hand.
Its leading comment marks it as release-managed and is retained on every update:

- **Source layout:** edit `docs/next/`. The published current release lives in `docs/current/`;
  superseded current releases move to `docs/archive/<version>/`. The authoring tree remains in
  `docs/next/` after promotion, but it isn't published as a preview until the registry has `next`.
  While active, the preview is served at `/next/`. After promotion, missing `/next/` URLs show a
  404 page linking to the current docs.
  TypeDoc generates the workspace API into `docs/next/api/packages/`.
- **Stable major or minor:** the new line becomes current, and the previous current stays available
  as an archive. Stable switcher keys and routes use the major/minor line, such as `1.0`.
  Existing archives keep their frozen content and navigation snapshots; archived playgrounds aren't
  published. Promotion removes the previous current version's playground page and links when it
  becomes an archive.
- **Stable patch:** update the current line without adding another switcher entry. A newer preview
  and its npm `next` tag remain unchanged. When a newer preview exists, the release skips the docs
  deployment to avoid replacing preview pages with the release branch's older sources. After
  integrating the patched current snapshot into `main`, run the Deploy docs workflow from `main`.
- **Prerelease:** advance `next`, leaving current and archives unchanged. The npm tag defaults to the
  first prerelease identifier: `1.0.0-alpha.1` publishes to `alpha`, `1.0.0-beta.1` to `beta`, and
  `1.0.0-rc.1` to `rc`. CI also moves npm's `next` tag to that release on every public package.
  A numeric first identifier uses `next` directly. Prereleases can't publish to `latest`.
- **Promotion:** a stable version on next's major/minor line replaces its preview entry, becomes
  current, and removes `next` from the registry and npm. A patch preview can coexist with its
  current stable line.

`release-channel.json` records the exact npm channel and any newer preview from Git tags, so CI
doesn't infer them again or accidentally publish a
prerelease to `latest`. Native rc preparation uses `rc`; stable releases require `latest`.
Releases must move forward from current. A stable patch on the current line may precede a newer
preview; other releases must also move forward from next. Cut stable patches from the current
release branch with its matching code and `docs/next/` authoring sources, and carry the newer
registry entry forward without merging its preview sources into the release branch.
VS Code preview versions use the major/minor of the latest stable tag that sorts below the preview
and existed before it, with a patch starting at 1000. The patch counts every earlier preview tag on
that base line, whatever its own release line, so `0.20.2-rc.1` and `1.0.0-beta.1` can't both take
`0.20.1000`. A tagged preview's allocation is computed from the tags created before it, so tagging a
later stable minor doesn't change it or break the `check` gate. An untagged prepared preview only
needs a reserved patch on an earlier stable line that no tagged preview uses; the release hook
reallocates it from the complete tag set. The bundled language-server version remains the package
release version.
Fetch all tags before preparing a release. The release hook stops in a shallow clone, without
tags, or when `origin` has a release tag that the local repository lacks, rather than deriving
the npm `next` channel or a Marketplace version from partial history. Run
`git fetch --unshallow --tags origin` and retry.
Staging directories from an interrupted run (`docs/.snapshot-*`, `docs/.promotion-*`, and
`docs/releases/.staging-*`) are ignored and aren't part of the generated version commit. A failed promotion
that can't restore the archived playground keeps its backup in `docs/.promotion-*` and names it in
the error.
If publication succeeds but tag synchronization fails, rerun
`node scripts/publish-release.mts --sync-tags` in the release workflow environment. It checks for
newer `next` versions before making changes and verifies each package afterward.

`docs/releases/<release>/snapshot/` retains every exact release schema, including prereleases.
Stable releases retain a self-contained playground under `docs/releases/<release>/`; their guides,
generated API, and navigation are staged directly into `docs/current/`. The playground bundles the
candidate before publication, so archiving doesn't
depend on installing an npm alias that doesn't exist yet. Vue and VitePress stay shared with the host.
Examples are inlined into the guides and bundled into the playground rather than copied separately.
The generated version PR includes these snapshots; lint and format their sources instead.
Release versions can't be reused. To verify an already prepared release, run
`node scripts/sync-docs-version.mts --resume` at its tagged commit; it checks the saved schemas
without changing the registry or release artifacts.
Package versions can sit at an untagged prerelease, a prepared preview, before the registry has a
`next` entry. The `check` gate accepts that state when the version is a valid next release and its
tag doesn't exist. Changesets preparation advances the version according to its release plan and
captures the resulting schemas.
An untagged preview already listed in the registry can be cut at that same version: the release
hook verifies that neither the local repository nor `origin` has its tag, then refreshes its schema
snapshot without allocating another Marketplace version. If `origin` can't be checked, it stops.
Promotion moves the staged release docs into `docs/current/` and archives the previous current tree.
Stable patches replace `docs/current/` without adding another archive entry. The current and archive
trees are release-owned snapshots; formatting, linting, and type checks target their authored sources.
For a docs-only fix, edit `docs/next/` or `examples/` on `release/<line>`, run
`vp run docs:snapshot`, and commit the refreshed `docs/current/` as `docs(snapshot): <description>`.
Cherry-pick that commit to `main` and port the source fix to `main`'s `docs/next/` when it still
applies. The command refuses to overwrite uncommitted current-doc changes.
Promotion and `docs:snapshot` write `docs/current/snapshot/provenance.json` with the source commit
and a SHA-256 hash of every other file in `docs/current/`. The `check` and `ready` gates reject
uncommitted current-doc changes and recompute that hash from the committed tree, so a hand edit
fails whatever its commit subject, while squash merges, reverts, and cherry-picks of real snapshots
pass. A `docs/current/` tree without provenance passes only when it's unchanged since a reachable
base. When a fix can't come from a release branch's sources, for example because the current tree was
frozen before snapshots carried provenance, edit `docs/current/` directly, review the diff, run
`vp run docs:snapshot:accept` to record the new hash, and commit both as
`docs(snapshot): <description>`. Promotion also refuses an `examples/` folder in the current or staged tree, so one is never
frozen into an archive.

The site publishes `/schemas/<release>/{cssdoc,model}.schema.json`, including releases that no longer
have a switcher entry. While `next` exists, `/schemas/next/` exposes the working-tree schemas; promotion
removes those preview aliases. The `/schemas/` and root schema URLs remain latest-stable aliases.
Pin an exact-release URL for reproducible validation. Historical npm packages retain the IDs they
shipped with. The release hook pins the packaged `cssdoc.schema.json` `$id` (and its source in
`packages/config/src/schema.ts`) to `https://cssdoc.dev/schemas/<line>/cssdoc.schema.json` for a
stable release and to `/schemas/next/` for a prerelease, before capturing the release snapshot.
`node scripts/sync-schema.mts --check` requires the `$id` to match the root package version. The
repository examples keep `/schemas/next/`; snapshots rewrite them. Schema format versions don't change just because the package version changes.
Before preparing or publishing a stable release, promote the model schema version from its preview
revision to the stable contract version. The release hook and release workflow reject stable
releases that still carry a preview model version.

Pushing the `v*` tag triggers `.github/workflows/release.yml`, which re-runs the gate and, in parallel:

- publishes all public npm packages with the prepared npm tag and provenance, and creates a GitHub
  Release marked as a prerelease when appropriate;
- builds and attaches the VS Code extension. Stable releases publish to the **VS Code Marketplace**
  (`vsce`) and **Open VSX** (`ovsx`); previews publish to the Marketplace with `--pre-release` and
  remain an attached VSIX for Open VSX. Marketplace preview versions use the major/minor of the
  latest stable tag preceding the preview, with an incrementing patch starting at 1000, recorded in
  the docs registry alongside the bundled language-server version. Stable extensions use the npm version;
- builds the Zed extension for `wasm32-wasip2` and attaches a versioned archive to the GitHub Release,
  with registry update PRs temporarily disabled.

## One-time setup

- **npm trusted publishing (OIDC)** — configure each `@cssdoc/*` package as a trusted publisher on npm:
  its page → Settings → Trusted Publisher → GitHub Actions, org `thedannywahl`, repo `cssdoc`, workflow
  `release.yml` (leave environment blank), and enable **Allow npm dist-tag**. CI then publishes and
  updates tags over OIDC with provenance and no stored token. A package must already exist before it can be configured, so `0.1.0` was published once with a
  temporary `NPM_TOKEN` (an npm automation token, since the registry can't prompt for a 2FA OTP in CI);
  that token and secret were removed once the trusted publishers were in place.
- **First `@cssdoc/regex` release** — bootstrap the package on npm and configure its trusted publisher
  before a tag-driven release that depends on it. The publish dry run doesn't perform this setup.
- **VS Code extension trusted publishing** — configure GitHub Actions trusted publishers for
  `thedannywahl/cssdoc`, workflow `release.yml`, with no environment on both
  [VS Code Marketplace](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace)
  and [Open VSX](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing). Open VSX
  requires the extension to have an active version before registration, and the extension's
  `publisher` must match the namespace's exact case. CI requires OIDC and doesn't use marketplace
  PATs. Verify both exchanges on an authorized stable release, then remove the obsolete `VSCE_PAT`
  and `OVSX_PAT` repository secrets.
- **VS Code types** — `servers/vscode/package.json` pins `@types/vscode` explicitly because `vsce`
  can't parse `catalog:` or accept types newer than `engines.vscode`. Keep that pin aligned with the
  engine. `vscode-types-latest` is an additional type-check against newer API declarations.
- **Zed registry updates** — merge the initial submission in `zed-industries/extensions` first. Add
  a `ZED_REGISTRY_TOKEN` repo secret for a GitHub account that can push to `thedannywahl/extensions`
  and open and edit pull requests against `zed-industries/extensions` (a classic PAT with
  `public_repo` scope works for these public repositories). The release commit must be reachable
  from `main`. Set the repository variable `ZED_REGISTRY_UPDATE_ENABLED` to `true` to enable update
  PRs. Review and follow up on the registry PR; opening it doesn't publish the extension.
- **Branch protection** — require the CI `verify` and `commitlint` checks on `main`.
- **GitHub Pages** — Settings → Pages → Source: GitHub Actions (for the docs deploy).
- **Local commit hook** — `vp install` configures the commit-msg hook to enforce commitlint locally.
  Run `vp config --hooks --no-agent` to reinstall the dispatcher if needed.

## Notes

- The private `cssdoc-vscode` extension is skipped by npm publishing; it goes to
  the VS Code Marketplace + Open VSX via the `publish-extension` job. The job packages the `.vsix` once,
  attaches it to the GitHub Release, then publishes to each marketplace independently — the Marketplace
  (`vsce`) is best-effort, so a failure doesn't skip Open VSX; the job emits a warning and summary.
  The attached VSIX can also be downloaded and uploaded by hand or sideloaded. Build it locally
  with `vp run ext:package`, or use `vp run ext:package:preview` for a preview VSIX.
- `vp run publish:dry` does a full dry-run publish without touching the registry.
- `vp run zed:package` builds the Zed archive locally with Rust and the `wasm32-wasip2` target.
  Extract it to a permanent directory and use **zed: install dev extension** to select that directory.
  This overrides the registry extension. The prebuilt archive doesn't include Rust source; the
  extension still needs Node.js 26 or newer and network access to install the pinned language server.
