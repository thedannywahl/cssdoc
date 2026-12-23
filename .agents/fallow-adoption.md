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
`vp run check:fallow` as part of the existing check and readiness paths. The duplication and
strict health gates are required there too. Stage 7's health and production-source Oxlint budgets
are active; moderate-or-higher complexity and CRAP findings block the health gate. Without runtime
coverage, Fallow's CRAP scores are estimates based on static test reachability.

The duplication gate includes test and mock files as well as production code. Fallow's generated
output exclusions remain explicit in the config. The whole-workspace gate fails when adjusted
duplication exceeds 2.5%; it doesn't require every clone group to be eliminated. There is no
new-only baseline. Continue remediating clones and retain exceptions only for reviewed fingerprints.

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

The initial scan used mild normalization, 50 tokens, five lines, two occurrences, local clones,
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
exclusions. Re-review them when the fingerprint or count changes. The Stage 3 pre-exception JSON
report retained all 15 groups and their source fragments. Stage 4 retired the canonical-note
parser, obsolete editor legend fallback, and repeated playground state/slot fragments. At that
checkpoint, the pre-exception report contained exactly the 12 groups in this table; later
fingerprint changes are recorded in the Stage 7 final verification below.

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
| `dup:8a19d451:2` | `emitters/markdown/src/prose.ts`, `packages/core/src/markdown-links.ts` | Emitters / core | Similar AST edit application serves different policies: Vue-safe prose escaping versus unsafe URL removal.                                                |
| `dup:a26e6385:2` | Same two prose files                                                    | Emitters / core | Re-reviewed after extracting the URL visitor: Vue-safe escaping and unsafe URL removal retain separate transformation policies.                           |
| `dup:a6e47571:2` | `emitters/html/src/index.ts`, `emitters/markdown/src/build.ts`          | Emitters        | Short filtering/sorting assembly remains format-owned; parsing and projection are shared.                                                                 |
| `dup:67c3ea30:2` | `packages/embedded/src/index.ts`                                        | Embedded        | Parsing and linting share projection preparation but retain different result and option types.                                                            |
| `dup:7f05e679:2` | `emitters/markdown/src/prose.ts`, `packages/core/src/markdown-links.ts` | Emitters / core | Distinct Markdown walks apply Vue escaping and URL sanitization without parsing either tree twice.                                                        |
| `dup:dcf53727:2` | `plugins/eslint/src/index.ts`, `plugins/stylelint/src/index.ts`         | Lint adapters   | Each adapter owns an independent config-cache lifetime. An eight-line loader doesn't justify a new public cache abstraction.                              |
| `dup:cbf306bc:2` | `packages/providers/src/aspects.ts`                                     | Providers       | Separate diagnostic aspects share five lookup guards but apply different rules.                                                                           |

## Stage 4: complexity pilot

Stage 4 started by piloting classic complexity at 20, nesting depth at four, and
function length at 80 nonblank, noncomment lines. The initial warning-only workspace
run reported 125 warnings and no errors.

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
That slice left other workspace hotspots; the workspace-wide pass below closes Stage 4.

### Workspace phases and final gate

The remaining refactors separate lexical scanning and recovery, index construction and reference
resolution, diagnostic/hover/highlighting aspects, renderer assembly, configuration loading,
embedded projection, editor lookup, semantic-token emission, and syntax highlighting.
Shared lexical boundaries preserve escape handling, bracket depth, inclusive/exclusive cursors,
and malformed-input recovery. Index numeric normalization shares arithmetic without merging
different unit-uncertainty policies. No new public helper or full-only `/lite` dependency is needed.

The editor now reads `ParsedDoc.annotations` directly: the parser guarantees a Map, so the legacy
fallback parser was unreachable. The playground separates entry, member, and property presentation
from editor state and diagnostics. Prose rendering stays consumer-owned, and each component retains
scoped styling. All three presets render parts, states, slots, properties, examples, and diagrams.
A browser edit assigning `--tabs-gap: 2rem` updates the resolved-property marker without page errors.

The complete graph-only report improves from **A 89.2 to A 93.2**. Structural violations fall from
**76 to zero** across 3,770 analyzed functions. All 117 remaining complexity findings are estimated
CRAP advisories. The report has kind `health`, schema 13, and no complexity score penalty.
The native policy-detector diagnostic remains visible: rule packs haven't been configured, so
policy violations haven't been measured. That isn't evidence of a clean security/policy analysis.

The following comparisons use the same complete before/after reports. Mean MI is the arithmetic
mean of native per-file maintainability indices for each owner, not a reconstructed package grade.
The last column is a separate current native `health --workspace <name>` score. Native scope
selection recalibrates score penalties; it doesn't simply repeat the whole-project grade.

| Scope                   | Mean MI, before / after | Total cognitive, before / after | Current scoped grade/score |
| ----------------------- | ----------------------- | ------------------------------- | -------------------------- |
| Core                    | 87.6 / 87.6             | 1,644 / 1,523                   | A 87.5                     |
| Index                   | 87.3 / 87.6             | 677 / 513                       | B 80.0                     |
| Providers               | 89.9 / 90.2             | 775 / 584                       | A 90.0                     |
| Config                  | 89.2 / 89.2             | 281 / 251                       | B 80.0                     |
| Embedded                | 86.0 / 86.1             | 188 / 164                       | A 85.9                     |
| Markdown                | 86.8 / 86.9             | 394 / 356                       | A 85.3                     |
| HTML                    | 87.6 / 87.6             | 98 / 98                         | B 82.9                     |
| LLM digest              | 88.7 / 88.5             | 45 / 39                         | B 80.0                     |
| TypeDoc                 | 91.4 / 91.4             | 26 / 26                         | B 80.0                     |
| Language server         | 87.4 / 87.6             | 684 / 528                       | A 85.2                     |
| VS Code                 | 95.2 / 95.2             | 126 / 114                       | A 90.0                     |
| CSS CodeMirror          | 88.2 / 88.2             | 98 / 64                         | A 90.0                     |
| Grammarkdown CodeMirror | 90.7 / 90.7             | 69 / 38                         | A 90.0                     |
| Docs                    | 92.8 / 91.8             | 300 / 241                       | A 90.0                     |

The core's mean MI doesn't deteriorate. The small LLM MI decline and docs decline are retained in
the comparison, not hidden by the project average; the docs scored-file set grows from 19 to 23.
Every scope has zero structural violations. The B scores retain native unit-size and hotspot
penalties: the gate requires whole-project A, not package-wide A or suppression of size/churn evidence.

Classic complexity at 20 and depth at four are now errors, including in tests. The final TextMate
test shares capture-object setup rather than accumulating repeated optional-chain branches.
Real `vp check --no-fmt` probes verify passing exact boundaries and failing excess complexity/depth
under the workspace config. Native Fallow probes independently reject nested branching at grade A.

Function length remains advisory at 80, excluding blank lines and comments. Its remaining findings
include fixture payloads, ordered grammar tables, local capture-discovery closures, and the outer
language-server registration function counting its nested handlers. Splitting these solely to meet
a physical-line cap would obscure ownership or ordering. No threshold was raised, no test directory
was exempted, and no structural disable was added. Stage 4 initially finished with zero errors
and 22 warnings; the follow-up cleanup below addresses those findings.

Three new scanner clone groups and a numeric-normalization clone were consolidated rather than
ignored. The separate Markdown visitor exception was re-reviewed under its new fingerprint.
All 12 remaining exceptions match the current pre-exception report: 0.76% raw duplication and
zero unreviewed groups, with the frozen 1% adjusted cap unchanged.

`vp run ready` passes all 156 tasks, including builds, generated contracts, full/production
dead code, architecture, duplication, strict health, lint, types, tests, publication, and docs.
The core's 298 tests retain packed full/lite contracts; an uncached regex run passes 1,815 tests,
including generator drift and actual Oxlint integration. The bundled VS Code smoke tests pass.
Stages 5 and 6 remain pending; no hosted Linux run is claimed.

### Warning cleanup

The warning cleanup keeps the existing lint thresholds. Grammar factories assemble ordered rule
groups, and local capture discovery owns its parser/import/assertion state in one internal collector.
The language server owns connection state in an internal instance, with bounded registration and
scope-building methods. Definition caches still belong to each rebuilt scope; refresh timers,
configuration generations, watcher generations, and document-close cleanup retain their behavior.

Tests separate independent contracts, reusable fixtures, and process/setup phases without dropping
assertions. Explicit undefined returns preserve optional grammar results; redundant void returns
and a shadowed fixture parameter are removed. Coverage configuration uses explicit null/undefined
checks. The coverage-input guard retains one narrowly documented environment-access exception:
rejecting ambient overrides requires reading the environment. Complexity and length rules aren't
disabled or relaxed.

The complete health report now earns A 95.2 with zero structural violations. The workspace
passes `vp check --deny-warnings` with no warnings, lint errors, or type errors.

Readiness also exposed stale Vitest on-disk module caches after workspace bundles were rebuilt:
unchanged tests failed collection with "failed to find the current suite." The shared config
disables `fsModuleCache` rather than relying on repeated cache deletion. Vite task caching is
unchanged.

Two consecutive native index test runs pass after rebuilding core, and the complete
`vp run ready` workflow passes all 156 tasks, including freshly bundled server smoke tests.

### Health and coverage policy

The initial health policy requires A at 85 or higher and rejects every cyclomatic/cognitive
threshold violation. Those rules stay at `error`; `complexity-crap` stays visible at `warn`
until the Stage 6 measured-coverage pilot proves source mapping and workload completeness.
No estimated CRAP finding alone fails the structural gate.

Use `vp run fallow:health:report` for the complete advisory report and
`vp run check:fallow:health` to exercise the strict policy. Both tasks are uncached.
The strict command explicitly selects `--complexity` alongside `--min-score 85` and
`--min-severity moderate`. On the pin, `--min-score` alone selects score-only analysis:
adding a severity flag without selecting complexity can falsely pass. Moderate severity
includes every structural violation, not just the highest-severity subset.
`check:fallow` now invokes the strict task after its graph and duplication gates.
The existing `check` and release-readiness paths inherit it once, before type-checking.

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

#### File length

The shared Fallow policy sets physical-line limits of 800 for source files and 1,500 for tests.
Generated files are exempt. Oxlint derives the same limits and severity from that policy.
The source limit reflects the closest comparable projects' 99th percentile; tests have a higher
limit because they grow by adding cases.

No per-file exceptions are currently needed. An exception requires a documented split attempt
showing that the remaining file is an indivisible data unit, state machine, or data-driven test,
or that splitting it would create a cycle or widen the internal API. The guard requires one
tracked file, a reason, a ceiling rounded to 50 lines, and a reduction when the file shrinks;
source files over 1,200 lines can't receive an exception. File-level suppression is banned so
exceptions remain visible and subject to the same ratchet.

## Stage 5: PR and index orchestration

`vp run fallow:audit --base <sha>` runs the native new-only audit against an explicit target.
CI passes the pull request's base SHA through a quoted environment variable, fetches full
history, and uploads reports even after a failure. Analysis permissions remain read-only.
Release readiness also fetches history; publishing behavior hasn't changed. The existing
`check` and `ready` paths retain exactly one full Fallow gate.

The PR pilot uses `--advisory`: native quality exit 1 remains visible in its JSON report but
doesn't block the PR audit step. Missing bases, process failures, and other tool exits still
fail. This isn't a substitute for the required full-workspace checks. Native audit JSON
uses kind `audit`, schema 14. Styling is excluded with `--no-css` until its independent pilot
supports a blocking policy.

`vp run fallow:staged` reads the index after `vp staged` applies fixes. Enable it locally
with `CSSDOC_FALLOW_STAGED=1`; it remains opt-in. The hook preserves failures from both commands.
An empty index reports that it checked nothing, not evidence of a clean full workspace.
Both tasks run the graph-only coverage-input guard and disable analysis caching.

Cold/warm native audit time on the ten-file dirty implementation tree was 1,107/1,191 ms;
an empty-index control took 106/176 ms. These are native analysis times, not total hook
or hosted-CI times. No caching or default hook activation is justified by the empty control.
The populated nine-file index took 1,353/1,114 ms and returned advisory warnings; it adds
over a second of analysis before task startup, so the regular commit hook stays opt-in.

Nine isolated Git-fixture tests cover clean and docs-only target comparisons, last-import
deletion in an untouched file, staged versus unstaged/untracked source, required health,
architecture and clone failures, missing-base errors even in advisory mode, and preserving
a new-error report in advisory mode. Together with the existing health/lint probes, 22 tests
pass. Fixtures never stage or commit in the contributor's working tree.

The exact `fallow-similar-code` dev dependency is loaded by Fallow's native launcher rather than
imported by repository code. The pinned detector doesn't recognize that edge; its one-name
`ignoreDependencies` entry records this tooling dependency, not a broader dependency exemption.

## Stage 6: independent advisory pilots

These pilots don't tighten Stage 4's required gates. The manual **Fallow advisory pilots**
workflow selects type-aware, styling, security, or one of two bounded mutation scopes.
It uses a separate checkout, read-only permissions, full history, and always uploads reports.
Similarity and runtime captures stay local and on demand. No hosted Linux run is claimed here.
Generated `.fallow-reports` output is excluded from author-source JSON linting, including
empty report files a native tool can leave on failure.

### Type-aware analysis

Fallow and both semantic companions are pinned to 3.50.0 in the root dev-tool catalog.
`vp run fallow:type-aware` selects core/full/lite, regex, index, providers, language server,
the linter/TypeDoc adapters, and both docs tsconfigs explicitly. It retains the native
best-effort default; add `--type-aware-require complete` to probe completeness.
This doesn't replace workspace TypeScript or Oxlint.

The syntactic control reports zero issues. The semantic run reports 50 private-type-leak
candidates, but its API-surface query is partial: nine blocking-diagnostic omissions, three
unknown entry points, and 1,952 evidence-limit omissions. The complete-required probe exits 1.
Protocol 10's bundled TypeScript-Go 7.0.2 rejects the workspace's ES2026 lib setting; all ten
selected configs pass with workspace TypeScript 7.1 beta. Don't downgrade the workspace to
make the companion green.

A generated type-only import through an isolated cross-package re-export yields complete,
high-confidence symbol impact with one consumer. A TypeDoc-scoped `parseCssDocs` query has
four direct consumers and complete evidence; `CssDocEntry` has 14 but partial evidence.
Zero consumers for `parseDocComment` in that project doesn't invalidate the public `/lite`
entry. Keep broad semantic findings advisory and don't delete public APIs from partial queries.
Dead-code report schema is 11; semantic schema is 3; companion status schema is 8.

### Similar functions

`vp run fallow:similar` is an offline, opt-in discovery command, not an equivalence gate.
Setup downloaded the model only after explicit approval. The pinned Apache-2.0 model is
`jinaai/jina-embeddings-v2-base-code`, revision
`516f4baf13dec4ddddda8631e019b5737c8bc250`; integrity verification passes.
Status/discovery schema is 1, protocol 2, with 768-dimensional embeddings.

The twelve-path pilot embeds 909 functions from 248 files and compares 200,460 pairs.
Extraction is partial because some function forms exceed its limits. Raw discovery,
six inspections, reviewer verdicts, and the joined review remain separate local evidence.

| Pair                              | Similarity | Disposition                                                                    |
| --------------------------------- | ---------: | ------------------------------------------------------------------------------ |
| Required-capture helpers          |       .961 | Different error contracts; keep separate.                                      |
| Custom-property completion facade |       .923 | Equivalent delegation, but public/bundle boundaries make consolidation unsafe. |
| Markdown syntax/code ranges       |       .915 | Different output contracts.                                                    |
| Private/general prose handling    |       .901 | Different privacy, ownership, and structure behavior.                          |
| Header start/end trimming         |       .899 | Opposite source bounds.                                                        |
| Hover-list helpers                |       .897 | Different sections.                                                            |

No pair is refactor-safe. The regex AST fixtures, focused parser/Markdown/provider tests,
and full/lite boundaries pass. Standalone regexes still belong to the existing AST checks,
not a function-embedding model.

### Styling

Run `vp run fallow:css` from the repository root, not from `docs`: inherited boundary and
workspace paths are root-relative. The corrected schema-13 report covers 12 CSS files,
109 rules, and 297 declarations, with zero unreferenced classes or broken class references.
Styling is 100/A; the separate docs overall-health score is 78/B.

Eighteen styling advisories remain: three raw values, twelve selector-complexity findings,
two important-density findings, and one specificity finding. The earlier eighteen dead-class
candidates were an incorrect-cwd artifact. Built HTML, authored Markdown, Pantoken output,
and dynamic fixtures confirm their consumers. Keep Stylelint and CSSDoc authoring rules;
don't turn this pilot or the docs health grade into the whole-project health gate.

### Local runtime and measured CRAP

Build first, then run `vp run fallow:runtime`. It captures built full/lite parsing, Markdown
rendering, index/provider calls, the built CLI's lint action, and the existing bundled-server
LSP smoke scenario. Assertions verify actual outputs. Each local report directory contains
raw V8 dumps, a native health report, and the commit/dirty-state plus SHA-256 identity of
the loaded bundles and source-map chunks. Identity must remain unchanged during capture.
Missing artifacts fail explicitly. The server smoke exits gracefully so Node flushes coverage.

The extension build supports opt-in `--sourcemap`; normal builds remain unchanged. Runtime
capture and its selected smoke test use that option. Wrapper entry modules can have no map
of their own, so identity includes the generated chunks and their maps too.

Core test coverage maps 397 functions across all 25 input files into a 3,831-function report.
The representative V8 run maps 1,313 of 3,842 functions across 67 input files. Native schema 13
reports `coverage_source_consistency: mixed`; mapping isn't proof that a function ran.
Test and runtime CRAP remain advisory, outside the required graph-only coverage policy.
Cold paths and public APIs are not deletion candidates from these small workloads.
Electron/client and browser behavior are unobserved; Node server coverage is a smoke scenario,
not production traffic.

The runtime add-on has its own version: `@fallow-cli/fallow-cov` 0.5.2, protocol 0.9.0, rather
than the CLI's 3.50.0 version. It's dev-only. Its postinstall is deliberately disabled: native
package-store discovery works without replacing global files under `~/.fallow/bin`.
The exact dependency exemption records that native-loaded edge, like `fallow-similar-code`.

Despite advertising free single captures, this CLI/add-on combination rejects both a V8
directory and one selected API/CLI process file with exit 3: no license material. Don't bypass
that check or start a trial automatically. `fallow:runtime` therefore explicitly uses the
supported free `health --coverage` path for source-mapped CRAP, not temporal runtime verdicts.
`vp run fallow:runtime:classify <v8-file-or-directory>` preserves the native license failure.
Hot/cold classification, continuous/multi-capture monitoring, and cloud integration remain
blocked/deferred pending a separately approved compatible license/tool evaluation.

### Mutation

Use a clean isolated checkout with the pinned dependencies. Core and regex declare aligned
Vite+/Vitest dev dependencies because the native runner can't use a private framework copy
with different peer resolution. Vite+'s Vitest 5.1.1 is supported (`>=4.1.0 <6.0.0`).
The native root-level control run nevertheless fails with exit 2 (`bad-request`: invalid JSON).
The tasks dispatch to package-local runners and dedicated public-entry mutation configs;
they don't inherit root-relative architecture/workspace settings from the wrong cwd.
The required full-workspace configuration and gates remain unchanged.
The regex runner selects the 1,792 literal fixtures, not generator/CLI subprocess tests.
Its dynamically loaded config is a support entry with only its default export exempted;
normal regex testing still includes the generator, capture-type, and Oxlint integration suites.

`vp run fallow:mutation:plan` runs no code; `vp run fallow:mutation` limits execution to five
covered mutants, one runner, and 90 seconds. Both select the core package config explicitly.
Use `vp run @cssdoc/regex#fallow:mutation:plan` / `fallow:mutation` for the regex fixture scope.
The native pin rejects `--workspace` for mutation and rejects mixing a file path with `--base`.
For a changed core function, pass the base and `--function-scope`; the package root narrows
the changed-code scope. The manual workflow validates the base safely. The regex task fixes
the primitive file, `--operators regex-literal`, and the regex package config.
Output paths are relative to the package cwd. Side-effect pruning stays enabled.
Release, publishing, and network suites stay outside both runner roots.
An empty changed-code plan checked no mutants; it isn't evidence of test strength.

An initial isolated core pilot against `6d3b79ff` plans 21 mutants in `supportedBlockTag`.
It runs five: three killed, two survived, one additional no-coverage mutant, and fifteen
pending; score 60%, completion partial (`mutant-limit`). There are no baseline/runtime errors
or changed tracked paths. The two survivors remove defensive guards whose scan/configuration
invariants retain the same public behavior; don't silently mark them killed or equivalent.
The no-coverage capture-error branch is also retained. No observable assertion gap was verified.
The package-local core run repeats the same five executed outcomes with caching disabled,
no errors, and no changed paths. It also prunes four framework-config candidates, for 25 total.
The regex-literal plan selects 17 primitive-pattern mutants, but execution fails the
native Vitest control self-check with exit 2 (`bad-request`: invalid JSON). Root-level,
package-local, and literal-only runner configurations reproduce that failure; the literal-only
control suite itself passes all 1,792 tests. No regex mutants ran, so there's no regex score,
kill, survivor, or completion claim. The manual job retains its error log and fails explicitly.
Further native-runner investigation is deferred rather than patching the dependency or
silently treating an unavailable run as clean. These remain pilots, not score/completion gates.

### Security candidates

The schema-8 security report has seven low-severity `dangerous-html` candidates:
three in `PlaygroundEntry.vue` (21, 30, 36), two in `PlaygroundMembers.vue` (31, 42),
and two in `PlaygroundProperties.vue` (30, 34). Review finds no verified vulnerabilities.
The Markdown renderer disables raw HTML; unsafe Markdown URLs remain inert. Syntax markup
uses constrained types and fixed HTTPS MDN URLs with `noopener noreferrer`.

Blind spots remain explicit: no client roots or policy rule packs, and 691 unresolved call
sites (624 dynamic dispatch, 66 computed members, one unsupported assignment object).
These counts describe the initial `0039ddb0` source baseline with the companion setup.
No unresolved edge files isn't the same as complete call resolution.
`security --gate new --changed-since HEAD~1` scopes seven files and passes; an 87-file older
comparison yields seven candidates and exit 8 (review required). An invalid base exits 2
(tool failure). Keep `vp run fallow:security` and PR security signals advisory/manual.
Existing defensive emitter, config/provider, CLI, and bundled-server tests remain authoritative.

### Bindings and flag inventory

The CLI and its native reports/exit codes meet the integration needs. No measured demand
justifies adding `@fallow-cli/fallow-node`; platform-addon/schema parity remains untested,
not assumed. Eight schema-8 flag candidates are ordinary TypeDoc option reads, including
two test reads, not deployment flag lifecycles. Keep `vp run fallow:flags` advisory; use
native stdout redirection when saving its JSON, since the pin rejects `--output-file` for flags.
No bindings, flag gate, paid monitoring, automatic similarity refactor, or Stage 7 tightening
has been enabled.

### Stage 7 starting baseline

Stage 7 started from clean commit `3c7e11bd` with the pinned Fallow 3.50.0. The root
configuration is now `.fallowrc.jsonc`; Fallow auto-discovers it, and the graph-only health
guard parses it as JSONC. The migration passed `vp run check` (45/45 tasks).

The current 20/15 health limits analyze 3,848 functions across 252 files. The project remains
A (95 rounded by the CLI; the previous first-green report was 95.2), with unit size (-4.1) and
coupling (-0.7) as the score deductions. The current policy has 118 warning-only findings and
zero blocking health findings.

The proposed 15/10 health thresholds with `cyclomaticPolicy: "literal-membership"` were
measured in a temporary config, not enabled. They produce 172 findings: 112 error-level
complexity findings and 60 warning-only estimated-CRAP findings. The package counts below show
the current-policy findings and the proposed-policy error/warning split; packages not listed
have no findings under either policy.

| Workspace package               | Current 20/15 | Proposed total |  Errors | Warnings |
| ------------------------------- | ------------: | -------------: | ------: | -------: |
| @cssdoc/docs                    |             7 |             12 |       5 |        7 |
| @cssdoc/core                    |            29 |             52 |      44 |        8 |
| (root)                          |             5 |              7 |       4 |        3 |
| cssdoc-vscode                   |             5 |              5 |       1 |        4 |
| @cssdoc/providers               |            10 |             12 |       6 |        6 |
| @cssdoc/eslint-plugin           |             5 |              6 |       5 |        1 |
| @cssdoc/language-server         |            21 |             24 |       8 |       16 |
| @cssdoc/cli                     |             0 |              2 |       2 |        0 |
| @cssdoc/config                  |             1 |              1 |       1 |        0 |
| @cssdoc/index                   |            14 |             17 |      13 |        4 |
| @cssdoc/markdown                |            11 |             16 |      11 |        5 |
| @cssdoc/embedded                |             2 |              2 |       2 |        0 |
| @cssdoc/grammarkdown-tmlanguage |             0 |              1 |       1 |        0 |
| @cssdoc/html                    |             1 |              4 |       3 |        1 |
| @cssdoc/spec                    |             0 |              1 |       1 |        0 |
| @cssdoc/tmlanguage              |             2 |              3 |       1 |        2 |
| @cssdoc/typedoc                 |             2 |              2 |       0 |        2 |
| @cssdoc/codemirror              |             1 |              1 |       1 |        0 |
| @cssdoc/dtcg                    |             0 |              1 |       1 |        0 |
| @cssdoc/grammarkdown-codemirror |             1 |              1 |       1 |        0 |
| @cssdoc/llms                    |             0 |              1 |       1 |        0 |
| @cssdoc/stylelint-plugin        |             1 |              1 |       0 |        1 |
| **Total**                       |       **118** |        **172** | **112** |   **60** |

### Stage 7 refactoring progress (intermediate checkpoint)

Using the same temporary 15/10 candidate config, an intermediate report had 73 findings: zero
error-level complexity blockers and 73 advisory findings, all estimated-coverage CRAP findings.
That retires all 112 blockers from the starting candidate. Refactoring has covered the core block and Markdown boundary scanners,
Markdown-link sanitization and prose URL validation, index selector and prelude normalization,
and core reference, inline-tag, prose configuration, Markdown-mode, doc-comment grammar, entry
assembly, structure at-rule detection/scanning, comment framing, modifier analysis/dispatch,
Markdown grouping, structure composition and subcomponent traversal, modifier-status rendering,
Mermaid classification/rendering; Markdown structure-view, usage, and token-section rendering;
ESLint adapter context validation, class-usage diagnostics, and rule visitors; provider selector
matching, private-member diagnostics, hover composition, and part diagnostics; local regex capture
assertion discovery; Markdown component/member lookup composition; HTML page composition and
sanitization; embedded JavaScript scanning and comment masking; index span collection for authored
tags, at-rules, and record builds; and core element profiles, selector states, scoped parts,
part-description merges, and record segmentation; and language-server sibling resolution, usage
hover composition, attribute usage collection, and semantic-token generation; and regex dimension
fragment validation; JSON parsing and schema validation for configuration files; and private-link
visibility projection; Markdown prose code escaping; and provider inline-tag highlighting. The
At this checkpoint, the 20/15 health gate remained active and passed at 96 (A); the stricter
budgets had not yet been promoted. Language-server workspace
settings and configuration/style-sheet discovery are also split into validation and traversal
helpers; LLM modifier metadata uses focused formatting helpers; CLI pretty output separates
per-file rendering and severity counts, and interactive CLI presentation separates files from
violations; CSSDoc CodeMirror highlighting maps structure,
Markdown, and inline roles through focused helpers. The Grammarkdown CodeMirror tokenizer
delegates constraint delimiter transitions, and the CommonMark boundary fixture walks all node
children uniformly. The grammar-spec pattern-association test delegates per-pattern validation;
both TextMate grammar tests now use iterative include-graph traversal. The VitePress pattern
reference splits code-group rendering, group selection, and row construction. Playground entry
facets, preset selection, editor configuration, and CSS/HTML results now render through focused
components. DTCG mapping now
separates record grouping from individual token construction. The packed-lite audit separates
packing, source-map traversal, and external-import checks. Language-server rebuild now separates
workspace, discovered-config, and stylesheet scope registration. The VS Code server smoke test
delegates initialization and diagnostics message handling. Playground member rows and declared properties also render through focused child components.
Documentation type-checking and the direct VitePress build pass; the combined docs task remains
blocked by the unrelated TypeDoc warning in the concurrent provider change.

At this checkpoint, core, index, Markdown, and the language server accounted for most candidate
errors. The stricter health limits remained advisory pending refactoring and pass/fail fixtures;
the production Oxlint targets (complexity 12/modified, depth 3, and function length 60) had not
yet been enabled. Stage 7's final verification below records the completed promotion.

At this intermediate checkpoint, all 12 configured `ignoredClones` fingerprints matched.
The final verified exception set and sensitivity results are recorded below.

The health and duplication reports took 2-4 ms and 71-87 ms respectively in Fallow's native
timers; these exclude task-runner startup. Cold/warm end-to-end CI timing remains to be recorded.
At this point in the rollout, no health, duplication, or Oxlint budget had yet been tightened.

### Stage 7 final verification and deferred work

Stage 7 is complete. The 15/10 health thresholds with `cyclomaticPolicy: "literal-membership"`
and production-source Oxlint limits (complexity 12/modified, depth 3, and function length 60)
are active. Their intentional pass/fail fixtures pass, and the required health gate has no
structural violations.

`vp run ready` passes all 156 tasks, including full and production dead-code, architecture,
duplication, strict health, generated contracts, lint/types, package tests, packed full/lite
checks, publication checks, bundled-server tests, and the built docs. `vp check --deny-warnings`
reports zero warnings or errors across 260 files. Fallow health scores **97/A** across 4,229
functions; its graph-only CRAP findings are advisories, not structural blockers.

The measured-coverage run passes 51 test files and 2,910 tests. Overall coverage is 83.01% for
lines and 71.85% for branches, and every configured package floor passes. The measured Fallow
report scores **97.1/A** across 4,241 analyzed functions and retains 57 CRAP advisories
(5 critical, 18 high, 34 moderate). Coverage matches all 103 files but only 1,827 of 4,229
health functions, so the CRAP results are mixed rather than fully measured; they remain
advisory. The coverage workload is not evidence that every function ran.

At the Stage 7 checkpoint, the `ignoredClones` configuration contained nine active fingerprints. A no-exceptions
report confirms all nine fingerprints and occurrence counts match; three fingerprints from
the earlier 12-entry set are stale and have been removed. At the frozen 50-token / 5-line
floor, the raw report has nine groups and 20 instances (0.583%); the reviewed exceptions leave
0% adjusted duplication, and the required duplication gate passes.

A sensitivity run at 40 tokens / 4 lines found 27 groups and 71 instances (1.952% raw).
The same nine exact exceptions left 18 groups and 51 instances (1.399% adjusted), above the
1% cap. The production dead-code scan also reported Fallow's `*.config.*` limitation:
it excluded imported `eslint.config.mjs` and `vite.config.base.ts` from production analysis.
The follow-up below addresses both.

The temporary mutation checkout was removed after preserving its reports locally. The PR audit
and opt-in staged hook are implemented; all seven additional analyses have evidence and a scoped
decision. Semantic completeness, regex mutation execution, and licensed runtime classification
remain explicit limitations, not clean results. Hosted Linux CI wasn't run from this session.
Pushing, releasing, and paid/cloud monitoring remain outside this work.

## Follow-up: smaller clones, measured scope, and config discovery

The required duplication scan now uses 40 tokens and four lines with the existing 1% cap and
zero-unreviewed-group gate. Shared Vite tasks replace 16 identical package configurations and
two CodeMirror configurations. Shared grammar, query-condition, and Mermaid helpers remove
four other groups. A four-line fixture passes at the old five-line floor and fails the new gate.
The no-exception report has 21 groups and 44 instances at 1.007% raw duplication. All 21 exact
fingerprints and counts match the reviewed configuration; adjusted duplication is 0%.
The original nine reviewed groups are documented above. The twelve additional groups are:

| Key              | Paths                                   | Owner      | Reason                                                                                               |
| ---------------- | --------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| `dup:5ad131e3:2` | CLI, Stylelint adapter                  | CLI / lint | Separate config caches have different host lifetimes.                                                |
| `dup:446b8ba8:2` | core modifier matcher                   | Core       | State and element scanners use different typed regexes and sets; their selection helper is shared.   |
| `dup:f19bd55a:2` | HTML and JSON emitters                  | Emitters   | A short sort-and-create-directory fragment precedes different output formats.                        |
| `dup:2407f8e1:2` | Markdown build                          | Markdown   | Component and member lookup maps have different value types and sources.                             |
| `dup:8d53edf7:2` | LLM and Markdown emitters               | Emitters   | Independent renderers pass the same public projection options to the shared projection.              |
| `dup:1e4e61d9:2` | Benchmark and coverage metadata scripts | Tooling    | Two short local version reads don't justify a separate shared module.                                |
| `dup:dafd8a44:2` | Markdown renderer                       | Markdown   | Two section coordinators preserve different output ordering.                                         |
| `dup:a82e6145:2` | Index                                   | Index      | Deprecation and alias methods have distinct public meanings and documentation.                       |
| `dup:22fe5590:2` | Provider highlighting                   | Providers  | The same parameter shape feeds different Markdown and inline highlighting.                           |
| `dup:44be2490:2` | Index                                   | Index      | Overlapping subset of the deprecation and alias signature group.                                     |
| `dup:02fc4f24:2` | Language service                        | Editor     | Hover and definition independently project embedded CSS before different resolution paths.           |
| `dup:de51eb4c:2` | Language server                         | Editor     | Document change and close handlers share a short refresh guard but perform different lifecycle work. |

### QOL gate repair review

The QOL follow-up keeps the same 1% cap, four-line floor, near-miss detection, and
zero-unreviewed-group gate. Shared historical UI, preset assembly, protected-prose traversal,
descriptor extraction, style-rule detection, source positions, and occurrence lookup remove
duplicated implementation rather than suppressing it. Smaller helpers also bring the parser,
index, providers, migration, CLI, benchmark, and renderer functions within the existing complexity
limits.

The current configuration retires stale fingerprints and retains the still-matching reviewed
groups above. The following exact keys record new or changed findings. Every key includes its
occurrence count; none is a path exclusion.

| Key              | Paths                                             | Reason                                                                                                                                             |
| ---------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dup:ab597dd4:3` | Current, 0.18, and 0.20 `tabs.rscss.css` examples | Archived examples must retain their release-specific authored input and standalone CSS.                                                            |
| `dup:51c13c6d:3` | Current, 0.18, and 0.20 `tabs.bare.css` examples  | Same immutable snapshot policy, with a different selector convention.                                                                              |
| `dup:df25a929:3` | Current, 0.18, and 0.20 `tabs.css` examples       | Same immutable snapshot policy for the default convention.                                                                                         |
| `dup:bbcc9401:3` | Current, 0.18, and 0.20 `x-banner.css` examples   | Standalone banner snapshots preserve the CSS shipped with their grammar.                                                                           |
| `dup:cb23876a:2` | HTML and Markdown build orchestration             | Each format projects and sorts its entries before invoking shared filesystem preflight with its own reserved paths.                                |
| `dup:1a63f9b0:2` | ESLint and Stylelint adapters                     | Independent config-cache lifetimes; replaces the stale cache-loader fingerprint.                                                                   |
| `dup:9f2c8631:2` | Same adapter loaders                              | Overlapping fragment of the independent host caches.                                                                                               |
| `dup:529310ca:2` | Benchmark and coverage metadata scripts           | Re-reviewed local tool-version reads; no shared runtime module is needed for seven lines.                                                          |
| `dup:df389f37:2` | Markdown section coordinators                     | Similar signatures dispatch different introductory and trailing sections in the required order.                                                    |
| `dup:9b6e1067:2` | Config and provider public rule-option types      | Keep serializable loader contracts independent of the provider runtime. Null-reset authoring types and effective defaults remain separately owned. |
| `dup:dcdf9f14:2` | Config migration and provider directive aliases   | The migration's frozen legacy vocabulary must survive future removal of runtime compatibility aliases.                                             |
| `dup:e7e45b66:2` | Selector metadata and reference-list scanners     | Both skip CSS lexical content, but their delimiter handling and outputs differ.                                                                    |
| `dup:d1a14019:2` | Named and selector surface adapters               | Shared lookup machinery is extracted; the remaining typed adapters carry different occurrence shapes.                                              |
| `dup:790d7fa7:2` | Same surface adapters                             | Named-member and selector-member completeness flags aren't interchangeable.                                                                        |
| `dup:24ebc3b3:2` | Membership diagnostic constructors                | Both use the shared warning builder but report different rules, authored tags, and explanations.                                                   |
| `dup:a741ac50:2` | Core fence scanners                               | Full protected ranges and the surviving unclosed opener maintain different state and results.                                                      |
| `dup:2e30a6e8:2` | HTML modifier status rendering                    | Alias and deprecation guidance filter different remark kinds and produce different status text.                                                    |
| `dup:6ba416a6:2` | Benchmark report traversal                        | Four-line object guards check different collection levels and retain specific error labels.                                                        |

### Feedback follow-up: reviewed clone changes

The shared nullable-settings merger, migration report writer, and JSON/llms input resolver removed
three clone groups. The following exact keys cover the remaining reviewed similarities. The first
three replace earlier fingerprints for the same distinct policies.

| Key              | Reason                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `dup:ca1cdb54:2` | Media and container reference wrappers select different key and uncertainty policies.           |
| `dup:c1f330d2:2` | Markdown section coordinators retain different output ordering.                                 |
| `dup:92ad088d:2` | Config and provider rule-option contracts remain independent.                                   |
| `dup:4baad364:4` | HTML and Markdown accept different inputs and report different errors.                          |
| `dup:60b1bd39:2` | Migration comment scans inspect different source stages and handle syntax errors independently. |
| `dup:7084f16f:2` | Property and function completions use different member types and detail formats.                |
| `dup:ad9f8aec:2` | Nested rule option families have different fields and typed reset policies.                     |
| `dup:ef328c25:2` | HTML and Markdown pass format-specific literal rendering into the shared projection.            |
| `dup:fcee6629:2` | HTML and Markdown validate distinct input contracts before selecting project or index entries.  |
| `dup:d3005ee2:2` | ESLint and Stylelint use different source and cache lifetimes.                                  |
| `dup:b5e52147:2` | HTML and hover filter and render remarks with different visibility rules.                       |
| `dup:7cfbbaea:2` | Config migration rewrites tag settings; host migration reports removed scopes.                  |

### Earlier measured-coverage evidence

`vp run fallow:health:measured` writes both `fallow-measured.json` and
`fallow-measured-production.json` from the same fresh coverage run. The latter uses Fallow's
production mode, excluding tests and many tooling files while retaining the docs site; it isn't a pure
published-package scope. Fallow reports global mapping totals even when a path or workspace
filters findings, so those filters can't locate every unmatched function.

The follow-up run passed 51 test files and 2,914 tests; coverage was 83.90% lines and 72.67%
branches, with all configured floors met. The full report matched 1,829 of 4,237 functions and
has 53 CRAP advisories: 37 Istanbul and 16 estimated. The production report matched 1,805 of
1,869 functions and 101 of 103 Istanbul files; it has 38 advisories, including three estimates
in Vue components. Source-level tests now exercise plaintext hover, source-mapped fenced ranges,
and runtime schema generation. Those remove four formerly critical advisories. The remaining
critical advisory is the docs `transformHead` callback, which the coverage workload doesn't
exercise. Browser, subprocess, and uninstrumented Vue execution remain gaps, so CRAP isn't a
blocking gate. A matching Istanbul entry, including zero coverage, is not proof of runtime absence.

An exploratory production report with `--max-crap 0.01` exposes all 64 estimated functions:
36 in Vue components; 19 in instrumented TypeScript source (13 provider aspects, three ESLint
adapter methods, two index callbacks, and one core constructor); and nine in docs plugin JS,
VS Code tooling/examples, and shared Vite tooling. For the 19 TypeScript functions, Istanbul has
nearby entries with suffixed names or different start columns; those discrepancies are a likely
matching limitation, not evidence that the functions lack tests. The two coverage files outside
production discovery are the intentionally excluded docs build plugins `bundle-budget.ts` and
`pantoken-theme.ts`. A broader gate needs verified mapping for these forms and an instrumented
browser/subprocess workload, not just a lower estimated-function count.

The shared Vite and ESLint definitions now live in `vite.shared.ts` and `eslint.shared.mjs`,
outside Fallow's built-in `*.config.*` production exclusion. Actual configuration entry files
retain their normal names. The full and production dead-code scans pass without the former
excluded-import warning, and the shared files are explicitly owned by the tools boundary.

### Reviewed test-shape exceptions

These exact fingerprints retain independent assertions rather than merging unrelated scenarios.
Re-review each group if its fingerprint or occurrence count changes.

| Key               | Reason                                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `dup:c5f5b865:4`  | Parser cases cover part selector kinds, descendant aliases, modifier selector kinds, and modifier aliases.                          |
| `dup:7b999f71:10` | HTML and Markdown tests render different features and assert format-specific output; their parse/render/assert shape is incidental. |
| `dup:ee81ea1a:8`  | HTML, Markdown, and theme cases independently check member names, private examples, variants, and format-specific presentation.     |
| `dup:445c8774:3`  | Variance, regex execution, and Boolean narrowing use shared setup but exercise different lint and compiler contracts.               |
| `dup:60bd795d:4`  | Comment grammar cases independently cover structure dividers, CSS at-rules, unfinished fences, and nested indented code.            |

### Fallow 3.59 migration

The v4 migrator converted the reviewed keys to longer fingerprints and preserved the v3 rule
severities and detection scope. The active keys and reasons live in `.fallowrc.jsonc`; the tables
above describe historical checkpoints. Regex-aware hashing no longer reports the modifier scanner
clone, so its obsolete exception was removed. The migrated `exact` mode preserves the previous
`mild` scan: both reported 642 groups at 4.7534% in the same worktree.

Clone reports classify groups as `source`, `test`, or `mixed`. This is a review aid, not a separate
test threshold: the same four-line, 40-token gate applies to all locations. The 1% cap and the
zero-unreviewed-group gate remain unchanged.
