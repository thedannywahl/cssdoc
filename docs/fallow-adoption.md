# Fallow adoption

Fallow complements the existing lint, generated-file, type, test, and packed-package checks.
It doesn't replace them. The rollout introduces each required analysis only after discovery,
cleanup, and intentional-failure probes pass.

## Tool and discovery baseline

- Source snapshot: `eb546e1a`, with a clean worktree before installation.
- Exact CLI and bundled configuration schema: Fallow **3.50.0**.
- The official launcher verifies the signed native packages on macOS arm64 and Linux arm64.
  The local Linux probe runs in a read-only, network-disabled container.
- The corrected inventories contain the same **173 entry points** on both platforms.
- Discovery finds **28 workspaces**, including **26 externally consumed packages**.
  The root package is additional tooling, not a workspace member.
- The Rust-only Zed extension isn't a Node workspace. Its exact directory is excluded from
  Node workspace discovery; this isn't evidence of Rust analysis coverage.
- Public package exports, including core's main, `/lite`, `/prose`, and `/schema` entries,
  remain graph roots. Internal entry exports remain eligible for unused-export analysis.
- The extension's spawned server and VitePress data loaders are explicit runtime roots.
  Schema, regex, release, syntax, asset, and packaging scripts are support roots.
- Generated capture maps and runtime model schemas remain in the graph.
  Only the two incidental declaration-emission outputs and nested worktrees are excluded.

### Unfiltered default reports

These reports precede discovery corrections and aren't actionable budgets.
Raw JSON is retained with the rollout's session artifacts.

| Analysis             | Default result                               | Report schema | Analysis time |
| -------------------- | -------------------------------------------- | ------------- | ------------- |
| Full dead code       | 75 findings                                  | 11            | 224 ms        |
| Production dead code | 64 findings                                  | 11            | 340 ms        |
| Duplication          | 34 groups, 8.4105%                           | 10            | 43 ms         |
| Health               | C, 58.1; 154 functions above thresholds      | 13            | 19 ms         |
| Architecture         | 0 measured cycles; boundaries not configured | 2             | 269 ms        |

The native-reported analysis times exclude launcher and task startup. Boundary and policy counts
aren't coverage evidence when those detectors aren't configured.

## Current operating mode

`vp run fallow:report` writes an uncached, advisory full-workspace JSON report to
`.fallow-reports/full.json`. Task-runner logs stay outside the JSON file.
CI records native verification, workspace and entry inventories, full analysis, and the separate
production scan. Reports are uploaded even when advisory findings produce a nonzero exit.
Existing build, check, test, and publish checks remain required.

Full and production dead-code/dependency gates and the architecture gate now run through
`vp run check:fallow` as part of the existing check and readiness paths.
Duplication and health gates aren't required yet.
The remaining rollout stages must resolve findings and demonstrate regression failures before
the corresponding gate joins release readiness.

## Dependency cleanup

The three generators consume `CssDocIndex`, not core directly. The CLI consumes config, index,
and lint-core, not core or regex directly. Their redundant dependency declarations are removed.
The ESLint adapter doesn't consume the Stylelint adapter.

Root CodeMirror state/view declarations aren't used by root tooling. Each consumer retains its
own dependencies. The docs' Mermaid component is hand-written; the unused upstream plugin and
its catalog entry are removed. The obsolete VS Code type catalog entry and markdown-it entry
are also removed; the extension retains its explicit type version.

The unused nested regex definitions barrel is removed. The public regex package entry and the
source registry used by generators retain their existing paths.

This batch removes nine redundant dependency declarations and 63 installed packages.
All 28 build tasks, 39 check tasks, 27 test tasks, 52 packed-publication checks, and the docs build
pass after installation. No unused catalog entries remain.

The extension owns its direct css-tree import and its JSX example's clsx import.
The bundler routes css-tree imports through the existing checked CommonJS shim, then resolves
the shim's import to the real dependency. The invented `css-tree-bundle` module name is removed.

A declarative Fallow plugin models Vite+ task binaries and string-configured Oxlint plugins,
VS Code activation and bundler exports, VitePress data-loader exports, maintained editor examples,
and filesystem-read test fixtures. Each exported fixture contract lists its actual names.
Example and fixture entry points use the default support role, so they don't make runtime code
live in the separate production scan.

Two exact workspace exceptions retain dependencies Fallow 3.50.0 doesn't credit:
the two plugins named in `docs/typedoc.json`, and the two custom syntaxes passed by name in
`plugins/stylelint/tests/stylelint.test.ts`. Activating declarative tooling plugins didn't
remove these four findings. The TypeDoc build and Stylelint integration tests verify the
consumers; no other workspace or dependency inherits their exceptions.

The root CodeMirror language dependency is development-only; its remaining consumers are tests.

The full scan now has zero unused runtime or development dependencies, undeclared imports,
or test-only runtime dependencies. Private-export cleanup is still in progress.
All 21 editor tests pass with the new resolver, including actual bundled-server startup,
diagnostics, workspace discovery, and configuration reloads. Workspace checks are warning-free.

Private helper types and schema constants no longer advertise unused source-only exports.
Their structural public types remain available through the same package entry points.
The plain grammar implementation is named `parsePlainDocComment`; `/lite` still exports it
as `parseDocComment`, while the main entry retains its Markdown-aware implementation.
The two TextMate grammars intentionally keep named and default Shiki registrations, with
one precise duplicate-alias exception per binding in the root configuration.

The CLI's program factory and host runtime live in a production module imported by its thin
argument runner. Tests use that same module rather than keeping test-only exports on the
executable entry. The editor's edit test derives its input type from the production formatter.
Root scripts and the two docs build-only plugins stay in the full graph but are excluded from
production discovery; they don't ship as runtime modules.

Both strict dead-code reports now have **zero findings**. A reachable scratch module demonstrated
that an unused private export, unused development dependency, and undeclared import all produce
their expected findings and exit 1. A separate unused runtime dependency made the production
gate exit 1. The probes are restored, and both clean scans pass again.

## Architecture

The first-match zone matrix separates `/lite`, full-only core, public shared core modules,
private shared core modules, and the VS Code client/server bundles before broader package zones.
Every production source file has an owner. Tests and executable bridges are explicitly outside
the production ownership requirement.

| Layer                               | Allowed direction                                                         |
| ----------------------------------- | ------------------------------------------------------------------------- |
| Regex and spec                      | No workspace dependencies                                                 |
| Shared and internal core            | Each other, regex, and spec; never full-only core                         |
| Full core                           | Plain core plus Markdown/parsing/schema implementations                   |
| Index and providers                 | Model and lower-level providers, not host integrations                    |
| Config                              | Core plus its Node configuration loader                                   |
| Emitters and generators             | Model/index; emitter build paths may use dialects and embedded extraction |
| Linter adapters and language server | Shared providers plus their required config and host services             |
| CodeMirror and TextMate             | Browser services and vocabulary, never Node host integrations             |
| VS Code client/server               | Regex formatting helpers / language-server entry, respectively            |
| Docs and tooling                    | Public source entry points and explicitly modeled generation outputs      |

Public-file checks cover package entries and published subpaths, including provider highlighting.
The source generator now loads regex's public source entry, so it still works before a package
build. Docs data loaders also retain live source metadata through public source entries.
The capture map, config schema source, and bundled css-tree shim are intentional authoring/build
surfaces; the rest of their private package files remain protected.

The initial matrix found 36 invalid or unmodeled edges and one uncovered declaration.
After correcting ownership, existing dependency directions, and private imports, the architecture
report has zero cycles, boundary violations, or coverage findings. Existing browser bundle tests
remain responsible for transitive external-package leakage that Fallow's workspace zones don't see.

A restored scratch probe demonstrated all four required failures: an invalid reverse edge,
a real module cycle, a private deep import, and an unzoned production source file.
The native architecture command returned exit 1 and reported each category.
