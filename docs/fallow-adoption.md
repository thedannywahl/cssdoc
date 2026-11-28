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
The duplication gate is also required. The health gate isn't required yet.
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

## Stage 3: duplication and capture consistency

The frozen scan uses mild normalization, 50 tokens, five lines, two occurrences, local clones,
and near-miss detection. Its positive adjusted percentage cap is 1%. The native `--fail-on-issues`
gate separately rejects every unreviewed group, including a changed exception fingerprint or count.

The original exact report contained 34 groups at 8.40685%. Enabling near-miss detection added nine
groups and raised that baseline to 8.79317%. After refactoring, the pre-exception report contains
15 groups at **0.97%**, below the cap even before the reviewed exceptions.

Changes share the generated entry/model schema definitions, config rule schemas, source-to-model
input resolution, snapshot privacy projection, typed structure references, member lookup machinery,
regex AST capture collection, pseudo-name scanning, inline-tag masking, structure node construction,
ESLint source callbacks, and the docs background styling. Generated schemas remain in the graph.
Private targets remain available to source lookups, incomplete lookups still fail, regex literals
remain lint-visible, and pseudo scanners retain fresh global cursors. JSON output keeps its separate,
incomplete model-only lookup policy.

### Reviewed clone exceptions

Each key includes its exact occurrence count. These are local similarities, not package-wide
exclusions. Re-review them when the fingerprint or count changes. The pre-exception JSON report
retains all 15 Stage 3 groups and their source fragments. Stage 4 retires the canonical-note
parser exception after consolidating that behavior; the current table contains 14 exceptions.

A restored scratch copy of the typed pseudo-name scanner produced two unreviewed groups and
native exit 1 while remaining below the 1% cap. This verifies the group gate independently of
the percentage budget. Focused tests cover source joining and entry precedence, embedded dialects,
private-target snapshot projection, and incomplete-lookup rejection.
All 28 builds, 43 checks, 27 test tasks, 52 publication checks, and the docs build passed.

| Key              | Paths                                                                   | Owner           | Reason                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dup:97972171:3` | `docs/examples/tabs{,.bare,.rscss}.css`                                 | Docs            | Complete standalone examples demonstrate three selector conventions with the same CSS behavior.                                                           |
| `dup:871d6c16:3` | Same three tab examples                                                 | Docs            | Each example must independently declare its properties and base rule.                                                                                     |
| `dup:cc7741d4:2` | `docs/examples/tabs.bare.css`, `tabs.rscss.css`                         | Docs            | Overlapping subset of the same standalone fixture family.                                                                                                 |
| `dup:814da8ae:2` | `packages/index/src/reference.ts`                                       | Index           | Thin media/container dispatch wrappers select different key parsers and conservative uncertainty policies. The shared lookup implementation is extracted. |
| `dup:0688d6f5:2` | `packages/index/src/reference.ts`                                       | Index           | Prelude and selector lookups share short status guards but require different occurrence-completeness evidence.                                            |
| `dup:1d2cb5b7:2` | `packages/index/src/index.ts`                                           | Index           | Separate typed property/function getters retain distinct public result shapes.                                                                            |
| `dup:d26861bf:2` | `packages/core/src/parse.ts`, `servers/language-server/src/service.ts`  | Core / editor   | Model legend parsing and editor fallback hover retain different comment framing and tag-boundary handling.                                                |
| `dup:8a19d451:2` | `emitters/markdown/src/prose.ts`, `packages/core/src/markdown-links.ts` | Emitters / core | Similar AST edit application serves different policies: Vue-safe prose escaping versus unsafe URL removal.                                                |
| `dup:814be31c:2` | Same two prose files                                                    | Emitters / core | The matching visitor setup belongs to those separate transformations, not a shared sanitizer policy.                                                      |
| `dup:a6e47571:2` | `emitters/html/src/index.ts`, `emitters/markdown/src/build.ts`          | Emitters        | Short filtering/sorting assembly remains format-owned; parsing and projection are shared.                                                                 |
| `dup:470d0f55:2` | `packages/embedded/src/index.ts`                                        | Embedded        | Parsing and linting are thin adapters over the same projection, with different results and options.                                                       |
| `dup:dcf53727:2` | `plugins/eslint/src/index.ts`, `plugins/stylelint/src/index.ts`         | Lint adapters   | Each adapter owns an independent config-cache lifetime. An eight-line loader doesn't justify a new public cache abstraction.                              |
| `dup:11b9ca2f:2` | `docs/.vitepress/theme/CssdocPlayground.vue`                            | Docs            | Small state/slot display fragments stay explicit in the component template.                                                                               |
| `dup:cbf306bc:2` | `packages/providers/src/aspects.ts`                                     | Providers       | Separate diagnostic aspects share five lookup guards but apply different rules.                                                                           |

## Stage 4: complexity pilot

The shared Oxlint config now pilots classic complexity at 20, nesting depth at four, and
function length at 80 nonblank, noncomment lines. These remain warnings while the findings
are reviewed; the initial workspace run reports 125 warnings and no errors.

The canonical grammar dispatcher previously measured 110 cyclomatic and 129 cognitive
complexity. It now dispatches through typed, own-property-checked handlers. Membership
aliases share their handler, parts and wrappers share selector-description parsing, and
named-reference storage separates attachment from annotation precedence and privacy.
Unknown registered tags still accumulate in custom blocks, including names inherited
from `Object.prototype`. No tag vocabulary, source-span, or public-entry-point change is intended.

The core package passes 296 tests, including packed full/lite dependency and bundle checks.
Generated capture checks and the full dead-code, production dead-code, architecture, and
zero-unreviewed-clone gates pass. No new clone exception is needed.

The next refactor separates block validation, record privacy, example spans, prose-field
ownership, and implicit membership. The main grammar parser moves from 58/109 cyclomatic/cognitive
complexity to 12/13. Structure traversal now owns an explicit exclusive cursor for adjacent
variants and separates at-rule and selector construction. Existing tests retain CRLF and
UTF-16 spans, malformed-header privacy, inline and empty examples, and full/lite agreement.
The grammar's total cognitive complexity falls from 408 to 275, while its maintainability
index stays at 84.1. Its remaining four findings are estimated-coverage CRAP findings,
not structural threshold violations. The warning pilot now reports 120 workspace warnings.
Other structural hotspots still need review before health or these lint rules join the
required workspace gate.

### AST-to-model builder phases

`buildEntry` moves from 125/189 cyclomatic/cognitive complexity to 3/2. It now orchestrates
base-class inference, AST collection, authored-description merges, and model assembly.
The extracted helpers remain below the structural thresholds. Contiguous header and prose
field groups preserve serialized property order; status merges retain AST replacements,
and wrapper lookup keeps direct-name precedence, first-alias selection, and recursive traversal.
Function-description merging still requires a constructor that supplies parameters.

Typed named readers in these paths expose the grammar and compiler's equivalent canonical-note
parsers. The compiler now uses the existing grammar helper internally, without adding a public
export or full-only dependency to `/lite`. The `dup:8da40c98:2` exception is retired.
Parser-file total cognitive complexity falls from 576 to 488, and its maintainability index
improves from 81.9 to 82.5. The core build, all 43 workspace checks, and all 28 test tasks pass,
including packed full/lite tests. The collector and element-profile resolver remain structural
hotspots; strict health is not activated yet.

### AST collector and record ownership

The next parser slice separates comment handling, at-rule facts, selector facts, and recursion.
Traversal context carries scope eligibility and the current `&`/`:scope` base without mutating
the parent context. Pending descriptions and replacement notes belong to one traversal level;
only a rule consumes them. Nested at-rules don't borrow pending parent prose, and nested rules
retain the same root only when every selector branch preserves it.

The collector moves from 79/250 cyclomatic/cognitive complexity to 7/6. Element-profile
term application separates inclusion, exclusion, and group expansion; the resolver moves
from 17/44 to 6/7. Record-comment construction retains opener checks, custom boundary callbacks,
and source locations while the public parser moves from 15/20 to 8/11. Touched selector,
function, legend, and token readers use typed named captures with fresh global cursors.

No function in the parser file exceeds the structural thresholds. Its total cognitive
complexity falls from 488 to 304, and its maintainability index improves from 82.5 to 83.1.
The workspace warning pilot falls to 99 warnings with zero errors, and the parser file has
no Oxlint diagnostics. The core build, all 43 checks, all 28 test tasks, all 52 publication
checks, and the docs build pass, including the packed full/lite contracts.
Other workspace hotspots remain; Stage 4 and strict health activation are still in progress.

### Health and coverage policy

The initial health policy requires A at 85 or higher and rejects every cyclomatic/cognitive
threshold violation. Those rules stay at `error`; `complexity-crap` stays visible at `warn`
until the Stage 6 measured-coverage pilot proves source mapping and workload completeness.
No estimated CRAP finding alone fails the structural gate.

Use `vp run fallow:health:report` for the complete advisory report and
`vp run check:fallow:health` to exercise the prepared strict policy. Both tasks are uncached.
The strict command explicitly selects `--complexity` alongside `--min-score 85` and
`--min-severity moderate`. On the pin, `--min-score` alone selects score-only analysis:
adding a severity flag without selecting complexity can falsely pass. Moderate severity
includes every structural violation, not just the highest-severity subset.
The strict task remains separate from `check:fallow` while the remaining structural
refactors are in progress; it isn't expected to pass yet.

These tasks and `fallow:report` first reject `FALLOW_COVERAGE`, `FALLOW_COVERAGE_ROOT`,
`health.coverage`, `health.coverageRoot`, and either automatic coverage location:
`coverage/coverage-final.json` or `.nyc_output/coverage-final.json`. They fail explicitly
rather than silently adopting leftover data. Preserve coverage reports outside those
locations. For the measured-coverage pilot, invoke the native CLI with an explicit
`--coverage` path and record the workload, source identity, and mapping gaps separately.

The old docs-only map, which matched three functions, was preserved outside the workspace
with its SHA-256 unchanged. Previous auto-detected scores remain advisory historical
observations, not reproducible gate evidence. Focused tests prove that coverage input
rejection preserves the files, CRAP warnings don't block, nested structural complexity
fails while the grade stays A, and the score threshold fails independently.
