# Releasing

Changesets now records release impact during development; see
[contributor instructions](CONTRIBUTING.md#recording-release-impact). Its fixed group contains the
public npm packages and private `@cssdoc/*` workspaces, including the docs. Private workspaces aren't
published or tagged, and the VS Code extension retains its separate Marketplace allocation.
Use the protected release-preparation workflow to create version candidates. Candidate preparation
doesn't publish; publication requires verified release-branch CI artifacts, protected deployment
environments, and separate authorization.

All fixed-group workspace versions must match before preparation so private packages can't distort
prerelease counters. The preparation adapter keeps Changesets' base version and release notes, but
starts a newly entered beta or rc channel at `.1`. Subsequent prereleases on that channel use the
native counter. Isolated tests cover beta.1 startup and beta.2 -> rc.1 -> rc.2 -> 1.0.0 while
preserving published beta notes and the extension's separate version.
Preparation doesn't publish or authorize a release.

cssdoc uses **Conventional Commits** for commits and **Changesets** for versions and changelogs.
Scoped workspace packages share a fixed version; the Marketplace version remains separate.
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
release-line CI run, exact source SHA, workflow, run attempt, and `ci-gate` through GitHub's API. It
downloads that attempt's complete sealed artifact, checks the Actions ZIP digest and exact member inventory,
and revalidates package bytes and clean source provenance before any registry mutation.
Existing npm versions are reused only when their SHA-512 integrity matches the verified tarballs.
Publication verifies registry integrity afterward and repairs channel/next tags independently,
without moving either backwards. Local dry runs can inspect existing candidates but can't authorize
registry writes.
Publication submits all missing archives before waiting for npm's
[publish-time scanning](https://blog.github.com/changelog/2026-07-28-npm-publish-time-malware-scanning-and-dual-use-metadata/).
Availability typically takes five minutes and can take 15 minutes or longer. The whole batch shares
a 20-minute verification window, polling every ten seconds; it doesn't wait separately for each
package. A retry that encounters npm's exact "previously staged version" 409 waits for public metadata
instead of uploading again. A staged response isn't publication success: every version must become
public with the verified candidate's SHA-512 before channel/next synchronization or downstream release
steps can proceed. A visible integrity mismatch, registry read error, or unrelated publish failure
still fails immediately.

Tag writes retain a separate five-minute propagation limit. Verification never republishes an
archive, repeats a tag mutation, or approves an npm stage. If a batch remains pending after the
deadline, inspect npm's scanning/review status and any maintainer notifications; resolve any required
review before retrying the same verified release. Don't reject/recreate stages, bypass review, or
advance the prepared version to work around a pending upload.

Retrying an old workflow run retains its original publisher code. If an untagged partial release
needs a tooling-only repair, merge that repair into its release line without changing package
contents or preparing another version. Wait for successful CI on the new merge SHA, then dispatch
Release on that exact head with its new CI run ID and attempt. Already published versions must still
match the new verified candidates byte-for-byte; never bypass a mismatch. Include the repair PR in
`hotfix-prs` so reconciliation also carries the tooling fix to `main`.

Validate the packaged preview extension with `vp run ext:package:preview` followed by
`vp run ext:test:vsix` (use `ext:package` for a stable package). The check installs an immutable copy
through VS Code's URI-based installation API in a temporary profile, verifies the installed
extension and server versions, and requires CSSDoc hover from the bundled server. It never uses
your normal extension directory or user profile. It tests the minimum supported VS Code version,
retains the downloaded editor under `.release-artifacts/vscode-test/`, and writes hash-bound
validation evidence under `.release-artifacts/` only after the host checks succeed.

Read-only CI packages and installs the Linux x64 VSIX, builds the docs, checks versioned search, and
retains the verified outputs under run-attempt-specific artifact names. Required native jobs package
and test Linux arm64, macOS x64/arm64, and Windows x64 VSIX targets. A separate required job tests
and packages the Zed archive. Branch-based Zed candidates don't require a release tag; tag builds
still reject a mismatched version. Publication and deployment consume those exact checked bytes.

After every required producer succeeds, branch CI seals the exact bytes into `release-assets-<attempt>`.
The flat inventory binds the source commit, CI run and attempt, public and editor versions,
toolchain/platform, completed gates, sizes, and SHA-256 hashes. It includes the original npm
archives, all five installed-host-bound VSIX targets, WASI2 Zed archive, a tar of search-verified docs, and the
exact version's authored root release notes. The collector checks Actions' ZIP digests, rejects
unexpected members, verifies every payload, and never rebuilds or repacks packages or extensions.
PR CI retains producer outputs but doesn't seal publishable assets; the aggregate gate requires
sealing for branch runs. The sealed record isn't publication authorization: consumers must still
revalidate successful exact-source release-branch CI on every attempt.

Local Zed packaging needs Rustup's `wasm32-wasip2` target and `llvm-tools` component. Use the Rustup
compiler rather than a host-only Homebrew compiler; CI installs both components explicitly.

## Consuming verified CI

The Release workflow accepts `source-sha`, `run-id`, `run-attempt`, and `ci-event` (`push` or
`workflow_dispatch`). Dispatch it on `release/<major>.<minor>` at that exact source commit, not a feature branch
or tag. A branch that has advanced requires new exact-source CI. The read-only job validates the
complete sealed set and rejects a version tag pointing to another commit before publishing jobs
receive write/OIDC permissions. Publishing jobs reauthorize the current branch and CI before
consuming assets; dependency installs disable lifecycle scripts.

npm publication, GitHub Release attachments, marketplaces, and Pages reuse original verified files.
They don't build, test, or repack. Both marketplace publishers run independently, and a final error
reports any failure instead of hiding it. npm and docs aren't blocked by marketplace failures.
Retries must retain the same exact CI identity; verified extension retries skip versions already
published to either marketplace. Published npm versions must match the original tarball integrity.
Missing, expired, or superseded evidence requires fresh unprivileged CI, not a privileged build
fallback.

Deploy docs accepts the same identity plus `branch` (`main` or `release/<major>.<minor>`). It authorizes CI from
the trusted workflow checkout before executing candidate checkout code, validates the sealed docs,
then gives a separate job Pages/OIDC permissions. A final branch-head check rejects superseded
documentation immediately before deployment. Package-driven deployment runs only after npm
publication, and respects the newer-preview safeguard below.

## Protected-branch automation

`release/<major>.<minor>` names a stabilization line, not a release channel. For example, rc.1
uses `release/1.0`; a later 1.1 release uses `release/1.1` without changing the automation.
The `rc` and `stable` preparation modes select the release channel independently. Shared validation
rejects malformed branch names and versions belonging to another line. Generated PR names and
authoritative CI/artifact proof bind the exact line, run, and attempt; another release branch isn't
interchangeable even when its commit SHA matches.

Feature PRs target `main`. Promote selected source and its reviewed Changesets through an explicit
PR into the selected `release/<major>.<minor>` branch; don't push directly to protected branches. Dispatch Prepare release
on the release line and choose `rc` or `stable`. It refuses to advance a version whose current
GitHub Release/tag hasn't completed required publication. This protects partial-release recovery
from a newer version merge superseding its source.

For an ordinary PR integrating already-published source, the Changeset gate also accepts an unchanged
workspace version when all consumer-facing package inputs match that version's published release.
It verifies both the GitHub Release and the tag's exact commit. Newly added top-level Changesets
use the ordinary gate; archived notes don't count as new release notes. New consumer-facing changes
still require Changesets. This check doesn't authorize publication or replace PR review.

Preparation runs without GitHub write credentials. It retains a digest-bound patch and tree;
a separate trusted writer checks the configured actor and protected branch, consumes that exact
artifact, opens a generated version PR, and requests ordinary squash auto-merge. It doesn't use
an admin bypass. The Changeset exemption rechecks authoritative preparation identity and output.
After the squash merge, fresh branch CI validates the actual integration SHA. The read-only
dispatcher rechecks CI, branch head, merged PR identity, and its original prepared tree before
dispatching Release. When the package version hasn't changed, merges touching documentation inputs
use the independent docs path, even alongside package or tooling changes. That path deploys only the
exact CI-built and search-verified site; it doesn't publish packages or regenerate current snapshots.
Commits without documentation inputs don't trigger deployment. Version changes still follow the
release-publication path rather than triggering a second docs deployment from `main`.

After npm and the GitHub Release succeed, Release dispatches **Reconcile release** on `main`.
That separate run waits for the publication attempt to finish, verifies its successful `publish`
job, opens a reconciliation PR, and requests squash auto-merge. The Release run reports whether it
dispatched reconciliation; check the separate reconciliation run for preparation and writer errors.
Required reviews and checks still apply; failure to request auto-merge fails the reconciliation writer.
Reconciliation preserves unconsumed development Changesets, newer preview versions/registry entries,
and newer authored preview docs. When neither main nor the release base has preview sources, it
carries the first released `docs/next/` into main. Stable promotion reconciles the reusable `docs/stable/` sources
and removes consumed `docs/next/` sources only when main has no newer or edited preview.
By default it carries release bookkeeping, not arbitrary release-line
source changes. It authenticates the original generated version merge even when publication runs
from a later release-line tooling fix. For hotfixes, supply reviewed, merged release-line PR numbers through Release's
optional `hotfix-prs` input. A verified Release retry can add that selection after publication.
The reconciler checks those PRs and applies their source changes without replacing unrelated main
work; conflicts require manual integration. Its generated PR receives the same authenticated-output
policy rather than a title-based Changeset exemption.

If publication succeeds but reconciliation fails, dispatch **Reconcile release** on `main` after
the repair has passed checks and merged there. Set `source-sha` to the exact published commit,
`branch` to its release line, and `publication-run-id`/`publication-run-attempt` to a completed
Release attempt containing a successful `publish` job. The overall Release attempt may have failed
on a downstream job. Supply the reviewed `hotfix-prs` selection again. Recovery verifies that
publication independently, retains the original generated version proof, and opens an ordinary
protected PR. It doesn't republish packages, redeploy docs, publish extensions, or move tags.
Both `main` and the release branch must still match their authenticated source commits.

If published source hasn't reached `main`, recovery's explicit `integrate-source` option also
applies the release source preceding the proven version merge, relative to its unique common
ancestor with the exact main base. This includes source, tooling, workflows, manifests, and authored
docs. Review the generated PR's complete diff. Three-way conflicts stop preparation; they aren't
resolved by replacing newer main work. Changesets and the version registry remain separately
reconciled. This option is available only for completed-publication recovery and doesn't publish.

Explicit hotfix selections may carry package source/tests, release scripts and their tests,
`RELEASING.md`, and the exact `.github/actions/pull-request-target.json` policy file. They can't
carry workflow files or arbitrary manifests. Conflicts stop preparation instead of overwriting
newer work on `main`.

Before enabling this flow, securely create repository secret `RELEASE_TOKEN` with a fine-grained
GitHub token restricted to this repository, granting Contents and Pull requests write access.
Set repository variable `RELEASE_ACTOR` to that token's GitHub login. Don't paste the token into
chat, source, workflow inputs, or logs. Keep the token out of validation and installation steps;
npm and marketplaces retain OIDC instead. Enable normal repository auto-merge and activate the
reviewed branch rules only after nonpublishing candidate checks pass. Configure the restricted
deployment environments and registry trust below before dispatching preparation: an authenticated
version PR can auto-merge and trigger publication once this flow is active.

## Preparing a release

```sh
vp run release beta
vp run release rc
# Or, when promoting the stable contract:
vp run release stable
```

Preparation requires a clean, complete checkout of `release/<major>.<minor>` or its generated
`changeset-release/release-<major>.<minor>` branch (including run/attempt-suffixed PR branches).
The source must descend from the most recently published release tag. The previous-release guard
checks this before preparing, independently of the workspace version; an unpublished prepared
version can be abandoned without publishing it first. If a release line was cut earlier, reconcile
the published ancestry through a reviewed merge before preparing. Don't bypass the guard.
It uses Changesets' native prerelease/version commands,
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
CI validates PRs, main, and canonical release lines through the stable `ci-gate` status. Vite task-output caches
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
It formats the generated registry before committing it to the prepared output, so the authenticated
version PR passes the same formatting gate as authored files.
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
release branch with its matching code and `docs/stable/` authoring sources, and carry the newer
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
`node scripts/release/publish-release.mts --sync-tags` in the release workflow environment. It checks for
newer `next` versions before making changes and verifies each package afterward.

`docs/releases/<release>/snapshot/` retains every exact release schema, including prereleases.
Stable releases retain a self-contained playground under `docs/releases/<release>/`; their guides,
generated API, and navigation are staged directly into `docs/current/`. The playground bundles the
candidate before publication, so archiving doesn't
depend on installing an npm alias that doesn't exist yet. Vue and VitePress stay shared with the host.
Examples are inlined into the guides and bundled into the playground rather than copied separately.
The generated version PR includes these snapshots; lint and format their sources instead.
Release versions can't be reused. To verify an already prepared release, run
`node scripts/docs/sync-docs-version.mts --resume` at its tagged commit; it checks the saved schemas
without changing the registry or release artifacts.
Package versions can sit at an untagged prerelease, a prepared preview, before the registry has a
`next` entry. The `check` gate accepts that state when the version is a valid next release and its
tag doesn't exist. Changesets preparation advances the version according to its release plan and
captures the resulting schemas.
An untagged preview already listed in the registry can be cut at that same version: the release
hook verifies that neither the local repository nor `origin` has its tag, then refreshes its schema
snapshot without allocating another Marketplace version. If `origin` can't be checked, it stops.
Promotion moves the staged release docs into `docs/current/` and archives the previous current tree.
It also promotes reusable `docs/next/` authoring sources into `docs/stable/` and retires the preview
tree. Between previews, edit `docs/stable/`; `vp run docs:dev` previews those sources without
inventing a local release. Start a fresh preview with `vp run docs:preview:start`, which copies
stable sources without generated API output and refuses to replace existing preview work.
Preview release preparation also initializes the source tree when needed.
Stable patches replace `docs/current/` without adding another archive entry. The current and archive
trees are release-owned snapshots; formatting, linting, and type checks target their authored sources.
For a docs-only fix, edit `docs/stable/` or `examples/` and preview with `vp run docs:dev`.
On `release/<line>`, refresh the published tree with `vp run docs:snapshot`. On a topic branch whose
workspace version exactly matches the current stable release, use
`vp run docs:snapshot --allow-topic` instead. The opt-in doesn't authorize `main`, detached checkouts,
or a different release branch, and it refuses newer or prerelease workspace versions.
Review and commit the refreshed `docs/current/` with the source fix as
`docs(snapshot): <description>`, then merge the PR into `main`. Fresh post-merge CI automatically
dispatches Deploy docs using its verified site artifact; no package release is required.
Carry release-branch fixes to `main` and port them to an active preview when they still apply.
The command refuses to overwrite uncommitted current-doc changes. Stable authoring edits alone
don't change the published site; include the reviewed snapshot in the PR.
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
`node scripts/generation/sync-schema.mts --check` requires the `$id` to match the root package version. The
repository examples keep `/schemas/next/`; snapshots rewrite them. Schema format versions don't change just because the package version changes.
Before preparing or publishing a stable release, promote the model schema version from its preview
revision to the stable contract version. The release hook and release workflow reject stable
releases that still carry a preview model version.

The verified-source Release dispatch:

- publishes all public npm packages with the prepared npm tag and provenance, and creates a GitHub
  Release marked as a prerelease when appropriate;
- attaches and publishes the five installed-host-verified VS Code extension targets to the
  **VS Code Marketplace** (`vsce`) and **Open VSX** (`ovsx`). Both receive the same preview-marked
  target packages for prereleases.
  Marketplace preview versions use the major/minor of the
  latest stable tag preceding the preview, with an incrementing patch starting at 1000, recorded in
  the docs registry alongside the bundled language-server version. Stable extensions use the npm version;
- attaches the verified `wasm32-wasip2` Zed archive. Registry PRs remain opt-in and stable-only;
  their immutable release tag must resolve to the verified release-line source.

## One-time setup

- **npm trusted publishing (OIDC)** — configure each `@cssdoc/*` package as a trusted publisher on npm:
  its page → Settings → Trusted Publisher → GitHub Actions, org `thedannywahl`, repo `cssdoc`, workflow
  `release.yml`, environment **`release`**, and enable direct **npm publish** and **npm dist-tag**
  permissions. Don't leave the environment blank: environment binding is required to prevent
  another workflow ref from obtaining publication authority without deployment restrictions.
  Configure the `release` GitHub environment to allow `release/*`, with no protection bypass.
  The workflow additionally requires canonical `release/<major>.<minor>` names and matching versions.
  npm doesn't validate this configuration when it's saved; verify it during an authorized release.
  CI then publishes and
  updates tags over OIDC with provenance and no stored token. A package must already exist before it can be configured, so `0.1.0` was published once with a
  temporary `NPM_TOKEN` (an npm automation token, since the registry can't prompt for a 2FA OTP in CI).
  Remove obsolete registry tokens after verifying trusted publishing; consumers don't receive them.
- **First `@cssdoc/regex` release** — bootstrap the package on npm and configure its trusted publisher
  before a release that depends on it. The publish dry run doesn't perform this setup.
- **VS Code extension trusted publishing** — configure GitHub Actions trusted publishers for
  `thedannywahl/cssdoc`, workflow `release.yml`, environment `release`, on both
  [VS Code Marketplace](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace)
  and [Open VSX](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing). Open VSX
  requires the extension to have an active version before registration, and the extension's
  `publisher` must match the namespace's exact case. CI requires OIDC and doesn't use marketplace
  PATs. Verify both exchanges on an authorized release, then remove the obsolete `VSCE_PAT`
  and `OVSX_PAT` repository secrets.
- **VS Code types** — `servers/vscode/package.json` pins `@types/vscode` explicitly because `vsce`
  can't parse `catalog:` or accept types newer than `engines.vscode`. Keep that pin aligned with the
  engine. `vscode-types-latest` is an additional type-check against newer API declarations.
- **Zed registry updates** — merge the initial submission in `zed-industries/extensions` first. Add
  a `ZED_REGISTRY_TOKEN` repo secret for a GitHub account that can push to `thedannywahl/extensions`
  and open and edit pull requests against `zed-industries/extensions` (a classic PAT with
  `public_repo` scope works for these public repositories). The verified tagged release commit
  must be reachable from the version's `release/<major>.<minor>` branch; legacy tag-only calls still require `main` ancestry.
  Set the repository variable `ZED_REGISTRY_UPDATE_ENABLED` to `true` to enable update
  PRs. Review and follow up on the registry PR; opening it doesn't publish the extension.
- **Branch protection** — require PRs and the `ci-gate` and `changeset-gate` checks on `main` and
  `release/*`, with zero mandatory approvals and no bypass. Activate protection only after the
  nonpublishing candidate checks pass and authenticated version automation is configured.
  [Release branch policy](.github/rulesets/release-branches.json) binds both checks to the verified
  GitHub Actions integration, rejects stale PR bases, and blocks deletion and force pushes.
  [Release tag policy](.github/rulesets/release-tags.json) blocks updates and deletion without
  bypass; creation remains available to repository writers and the verified publication workflow.
  These files describe the desired active policies; committing them doesn't activate any rules.
  Create the selected release line from reviewed trunk (`release/1.0` for rc.1). Import the policies through
  Settings → Rules → Rulesets after validating the required checks, and enable repository auto-merge.
- **GitHub Pages** — Settings → Pages → Source: GitHub Actions. Restrict the `github-pages`
  environment to `main` and `release/*`.
- **Local commit hook** — `vp install` configures the commit-msg hook to enforce commitlint locally.
  Run `vp config --hooks --no-agent` to reinstall the dispatcher if needed.

## Notes

- The private `cssdoc-vscode` extension is skipped by npm publishing; it goes to
  the VS Code Marketplace + Open VSX via the `publish-extension` job. CI packages and verifies one
  VSIX per supported desktop target; publication attaches and publishes the same bytes to each
  marketplace independently. A failure doesn't skip the other publisher; the job emits an explicit
  error and summary. Each attached VSIX can also be downloaded and sideloaded. Build the current
  host's stable package with `vp run ext:package`, or its preview package with
  `vp run ext:package:preview`.
- If an extension marketplace fails after the npm/GitHub publication succeeds, dispatch `Release`
  on the same release branch with the original source SHA, CI run ID/attempt, and CI event; set
  `retry-extension` and provide the original Release run ID/attempt. The retry verifies the
  published prerelease proof and republishes only the exact VSIX files from that CI run.
- `vp run publish:dry` does a full dry-run publish without touching the registry.
- `vp run zed:package` builds the Zed archive locally with Rust and the `wasm32-wasip2` target.
  Extract it to a permanent directory and use **zed: install dev extension** to select that directory.
  This overrides the registry extension. The prebuilt archive doesn't include Rust source; the
  extension still needs Node.js 26.15.1 or newer and network access to install the pinned language server.
