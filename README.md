# @cssdoc

![cssdoc: A documentation toolchain for plain CSS — TSDoc, for CSS.](https://cssdoc.dev/og.png)

A framework-agnostic documentation toolchain for plain CSS — TSDoc, for CSS. Parse a doc-comment
grammar plus the CSS AST into a serializable model, then emit whatever you like on top — the way the
`@microsoft/tsdoc` family and TypeDoc split a parser, a config loader, and a set of emitters/plugins.

## Packages

Three tiers — a model, host-agnostic providers over it, and thin adapters — mirroring how TypeScript
and the CSS/HTML language services share one core.

### Model & config

| Package                                   | Path                 | What it is                                                                                                                             |
| ----------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [`@cssdoc/core`](packages/core)           | `packages/core`      | The parser + model. A formal grammar (grammarkdown) and an expansive tag vocabulary that documents the modern CSSOM surface AST-first. |
| [`@cssdoc/regex`](packages/regex)         | `packages/regex`     | Shared CSS and cssdoc regex patterns and character primitives.                                                                         |
| [`@cssdoc/config`](packages/config)       | `packages/config`    | Loads a `cssdoc.json` config file (custom tags, `extends`). Like `@microsoft/tsdoc-config`.                                            |
| [`@cssdoc/index`](packages/index)         | `packages/index`     | A queryable semantic index over the model, plus the `Usage` abstraction and source spans.                                              |
| [`@cssdoc/providers`](packages/providers) | `packages/providers` | Host-agnostic aspect providers: diagnostics, completions, hover, and definitions.                                                      |
| [`@cssdoc/lint-core`](packages/lint-core) | `packages/lint-core` | Author-side doc-hygiene rules, as a façade over the providers.                                                                         |

### Emitters

| Package                                 | Path                | What it is                                                   |
| --------------------------------------- | ------------------- | ------------------------------------------------------------ |
| [`@cssdoc/markdown`](emitters/markdown) | `emitters/markdown` | Markdown pages + a sidebar (typedoc-vitepress-compatible).   |
| [`@cssdoc/html`](emitters/html)         | `emitters/html`     | Standalone, self-contained HTML pages + an index.            |
| [`@cssdoc/json`](emitters/json)         | `emitters/json`     | Structured JSON output + the model's JSON Schema.            |
| [`@cssdoc/llms`](emitters/llms)         | `emitters/llms`     | An `llms.txt`-style, token-efficient digest for LLM context. |

### Generators (standard interchange)

| Package                                                       | Path                            | What it is                                                             |
| ------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| [`@cssdoc/vscode-custom-data`](generators/vscode-custom-data) | `generators/vscode-custom-data` | VS Code `css`/`html` custom data for built-in editor completions.      |
| [`@cssdoc/cem`](generators/cem)                               | `generators/cem`                | A Custom Elements Manifest (`cssProperties`, `cssParts`, `cssStates`). |
| [`@cssdoc/dtcg`](generators/dtcg)                             | `generators/dtcg`               | Custom properties as W3C Design Tokens (DTCG).                         |

### Integrations

| Package                                              | Path                      | What it is                                                                                                                                                           |
| ---------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@cssdoc/typedoc`](plugins/typedoc)                 | `plugins/typedoc`         | TypeDoc plugin: emits CSS reference pages alongside a TS API-docs build.                                                                                             |
| [`@cssdoc/stylelint-plugin`](plugins/stylelint)      | `plugins/stylelint`       | Stylelint rules for doc-comment hygiene. The supported path for oxc-based toolchains (oxlint has no CSS language — see [Linting](https://cssdoc.dev/guide/linting)). |
| [`@cssdoc/eslint-plugin`](plugins/eslint)            | `plugins/eslint`          | ESLint rules: doc-comment hygiene (`@eslint/css`, ESLint-only) and consumer-side class-usage (JSX + HTML; the JSX half also runs under oxlint's `jsPlugins`).        |
| [`@cssdoc/cli`](packages/cli)                        | `packages/cli`            | A host-agnostic `cssdoc lint` command — no ESLint or Stylelint required.                                                                                             |
| [`@cssdoc/language-server`](servers/language-server) | `servers/language-server` | An editor-agnostic LSP: completion, hover, definition, and deprecation quick-fixes.                                                                                  |
| [`cssdoc-vscode`](servers/vscode)                    | `servers/vscode`          | A thin VS Code extension that runs the language server.                                                                                                              |
| [`cssdoc for Zed`](servers/zed)                      | `servers/zed`             | A Zed language-server extension in development.                                                                                                                      |

## Develop

```sh
vp install        # install dependencies
vp run -r build   # build every package
vp run check      # generated contracts + Fallow + format + lint + types + schemas
vp run lint:json  # JSON/JSONC syntax and data-interchange checks
vp run docs:lint  # authored docs Markdown syntax and link-text checks
vp run type-check # run tsc across every workspace project
vp run test       # health/lint/audit policy probes + every package's tests
vp run check:publish # check each package with publint and ATTW
vp run smoke:consumer # build, pack, and test an isolated consumer installation
```

The [example projects](examples/) each contain a stylesheet and a `cssdoc.json` or `cssdoc.jsonc`
with its source list. The docs playground uses the same files, and stable releases snapshot them.

The [basic consumer fixture](fixtures/consumers/basic) exercises the installed umbrella parser,
`@cssdoc/core/lite`, public TypeScript declarations, CLI, and Stylelint adapter. `smoke:consumer`
rebuilds its package dependency closure without task caching, packs with `vp pm pack`, and installs
the candidate tarballs outside the checkout. It checks clean and dirty diagnostics and proves that
removing a required file from a tarball breaks the consumer. It needs registry access for third-party
dependencies, never publishes, and removes its temporary installations on success or failure.
Tarballs, checksums, logs, and a versioned result remain under `.consumer-smoke-reports/run-*/`.
CI uploads that directory on success or failure. This doesn't test packaged VS Code activation.

### Coverage and benchmarks

```sh
vp run test:coverage          # run the CI test inventory with V8 coverage
vp run coverage:staged        # check coverage on staged changes when you choose
vp run fallow:health:measured # fresh coverage run plus measured Fallow health report
vp run bench                  # serial Vitest 5 workloads on the current machine
vp run bench:docker           # same workloads in a pinned Linux runner image
vp run bench:docker:dirty     # allow uncommitted changes in the Linux runner
```

Coverage includes authored TypeScript, JavaScript, and Vue under workspace source directories,
executable entry points, documentation tooling, root scripts and configuration, and benchmark
helpers. Generated files, tests, declarations, fixtures, examples, vendored inputs, caches, and
build output are excluded. Reports and per-package summaries go to the ignored
`.coverage-reports/` directory. CI uploads HTML, Istanbul JSON, and both full-workspace and
production-mode measured Fallow reports. Production mode excludes tests and many tooling files, but still
includes the docs site; neither report is a complete measurement of subprocess or browser execution.
V8 coverage doesn't measure Rust or shell scripts.
The branch and line floors for core and emitter packages are advisory while the baseline settles;
`vp run coverage:ratchet` reports them, and the checker has an enforcement mode for a later ratchet.
`vp run test:coverage` and CI use Vitest's native thresholds to enforce 85% for every applicable
metric in each file, plus workspace floors of 90% for statements, functions, and lines, and 85%
for branches. The package summarizer checks that there is measurable coverage and that the file
counts reconcile with the workspace totals.

PR CI also requires 85% coverage on added or modified executable lines in Vitest's coverage
scope. It compares the PR against its target and reuses the existing Vitest LCOV report.
Run `vp run coverage:staged` for the same check against the staged changes. Stage or stash
remaining changes first so the tests and the diff measure the same snapshot. The local task skips
the build and tests when there are no staged additions in scope. Otherwise it builds the workspace
and runs coverage once. It is an on-demand task outside the commit hook.

Each benchmark run writes `vitest.json`, `bencher.json`, and a completed-run manifest to a new
directory under the ignored `.bench-reports/` directory. Vitest times built package artifacts.
The manifest records the measured commit, dirty state, runtime, CPU, OS, tool versions, harness
fingerprint, and sampling settings. The local Bencher report stores latency in nanoseconds and throughput in
operations per second. Query metrics are normalized per lookup from batches of 256.

The benchmark corpus contains
two CSS files, 1,270 bytes, and four records, with one expected `undocumented-surface` diagnostic.
Corpus workloads measure parsing, parsing and indexing, linting, Markdown and HTML rendering from a
prebuilt model, and parsing through Markdown pages and index. Scaling workloads parse valid and
near-miss tags with 128, 1,024, and 8,192 repeated characters. Synthetic workloads remain for
isolating costs. A separate workload loads and resolves all five shared example projects. Their
configs and CSS are included in the benchmark fingerprint.

Use `vp run bench:docker` for the shared Linux benchmark environment. It builds a local Vite+
image from the checkout with the locked dependencies, runs the suite, and copies the report back
under `.bench-reports/docker-*/run-*/`. Docker and Vite+ are the prerequisites for this task.
The task stops before starting Docker if Git reports staged, unstaged, or untracked changes.
Use `vp run bench:docker:dirty` to measure work in progress in the same image. The manifest
records the actual checkout state so only clean runs can serve as commit baselines.
Use the same host and architecture for comparisons where possible. The image pins the software
environment, and timings still vary across CPUs and runners. Record each environment under its
own Bencher testbed. For a local comparison of repeated runs, pass at least two run directories per
side to `node scripts/compare-benchmarks.mts` using repeated `--base <directory>` and
`--head <directory>` arguments.

#### Local Bencher dashboard

Start the self-hosted API and dashboard with Docker Compose. The dashboard listens on
`http://127.0.0.1:3000` and keeps history in a Docker volume. Container images and report files
stay outside Git. [Bencher Self-Hosted quickstart](https://bencher.dev/docs/tutorial/self-hosted/)

```sh
docker compose -f benchmarks/docker/compose.yml up -d
vp run bench:docker
```

To record a run in the local dashboard, use the directory printed by the task and the SHA recorded
in its manifest. Use a clean checkout for commit history. Vitest 5 emits modern JSON, so the existing
converter supplies Bencher Metric Format to the JSON adapter. The CLI must be on your shell's
`PATH`.

```sh
report_dir=.bench-reports/docker-ABC123/run-DEF456
measured_sha=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).commit' "$report_dir/metadata.json")
bencher run --host http://127.0.0.1:6610 --project cssdoc-local --branch 1.0-dev \
  --testbed linux-arm64-local --hash "$measured_sha" --adapter json --file "$report_dir/bencher.json"
```

Choose a testbed name that identifies your architecture and host. Benchmark runs are opt-in.
Timing deltas are advisory.

`vp run fallow:audit --base <sha>` compares changes with the actual target commit.
`vp run fallow:staged` reads the Git index, not unstaged or untracked files.
Both analyses are uncached and exclude the advisory styling pilot. CI collects PR audit reports
with read-only permissions; the full `check:fallow` gates still run once through `check`.
Set `CSSDOC_FALLOW_STAGED=1` to opt into an index audit after the hook's existing staged fixes.
See [the adoption record](./docs/fallow-adoption.md) for policy, timings, and pilot limitations.

Additional `fallow:type-aware`, `fallow:similar`, `fallow:css`, `fallow:security`, and
`fallow:flags` tasks are advisory and uncached. Build before `fallow:runtime`; it records
local source-mapped CRAP, not licensed temporal verdicts. Mutation pilots use
`fallow:mutation:plan`/`fallow:mutation` in a clean isolated checkout; these select the core
runner, while `vp run @cssdoc/regex#fallow:mutation` selects regex fixtures.
The manual Fallow pilot workflow doesn't add required PR gates.

Package configs merge shared lint, format, and library pack settings from `vite.shared.ts`.
Source modules use ESM. The extension's css-tree shim retains `require` because esbuild resolves it
to the dependency's CommonJS implementation for the bundled server.
Package commands use shared Vite tasks where they match and package-specific config where they differ. The remaining
`package.json` scripts bridge the install-time `prepare` and publish-time `prepublishOnly` lifecycle
hooks to those tasks.
The extension's Lit example is type-checked, not exempted from safety rules. Browser examples use
their own DOM-enabled TypeScript project; the extension's type-check task checks both that project
and the Node project without adding browser globals to the latter.

Import sorting groups Node built-ins, external packages (including `@cssdoc/*`), internal aliases and
subpath imports, relative imports, styles, and unknown imports, in that order. Imports within each
group are sorted together, including type imports. Side-effect imports retain their relative order,
but other imports can move around them. Separate a file-level comment from imports with a blank line
so sorting doesn't move it with an import. Generated files with byte-exact checks remain owned by
their generators.

Style linting follows the formatter's import order and preserves authored ordering in catalogs,
schemas, and fixtures. It permits concise single-line guards but requires braces for multiline
control flow. Combine nested guards when they have no intervening work or alternate branches, and
group adjacent collection writes when argument evaluation doesn't depend on earlier writes.
Keep separate variable declarations separate: `one-var` uses `never`, not its default compound
declaration mandate. Destructuring and multi-binding loop initializers remain valid.
Tests import `test` from Vitest explicitly, including inside `describe`, and use strict boolean assertions where intended;
fixtures may include literal template placeholders and unsafe URLs.

Restriction linting permits parser increments and bit flags, explicit `undefined`, and framework
default exports. It checks parameter reassignment and use before initialization, permits `void`
statements for intentionally unawaited work, and allows console output in tests and build scripts.
Errors and warnings can be logged elsewhere.
Explicit `undefined` arguments and returns remain valid for optional inputs, mocks, and parser
continuation paths. The native undefined-removal rule can't exempt returns independently, so it stays
off to preserve the return-consistency policy.
CLI failure paths set `process.exitCode` and skip further work instead of forcing an immediate exit,
so their output can drain.

Promise linting prefers `await` with explicit error handling over chains, including for editor
Thenables. Event-to-promise adapters use `Promise.withResolvers` to keep listener registration and
cleanup outside promise executors. Type-only imports use top-level `import type`; mixed imports
can retain inline `type` specifiers.

Severity follows the contract, not just the rule's category. String-based timers, dynamic `Function`
construction, detached CommonJS `exports` assignments, and invalid TypeScript template interpolation
are errors. Callback timers, correctly synchronized export aliases, primitives, and explicit
serialization remain valid. Template interpolation also accepts Error, URL, and URLSearchParams from
the standard libraries or Node's declarations; a user-defined type with the same name isn't exempt.
Syntax, layout, copying, and heuristic recommendations remain warnings rather than automatic
correctness failures.

Classic complexity above 20 and nesting deeper than four are errors. Function length above 80
nonblank, noncomment lines remains advisory: fixture payloads, grammar tables, and nested registration
callbacks aren't control-flow complexity. The required Fallow gate independently requires project
grade A and rejects cyclomatic complexity above 20 or cognitive complexity above 15. Estimated CRAP
remains advisory. See the [Fallow rollout](docs/fallow-adoption.md) for the measurements and policy.

Disabled rules remain deliberate, not a waiver for existing diagnostics:

| Rules                                                                                                                                   | Why they stay off                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitest hook, suite, title, and assertion-count restrictions                                                                             | Shared setup, top-level tests, descriptive titles, and data-driven assertions are valid test structures.                                                                                                                    |
| Vitest conditional test-body restriction                                                                                                | Fixture traversal needs branches; conditional tests and conditional expectations are checked separately.                                                                                                                    |
| Vitest strict-equality and truthiness preferences                                                                                       | Matchers express different contracts. Use strict Boolean matchers for Boolean assertions, and choose structural or strict equality deliberately.                                                                            |
| Vitest comparison-matcher preference                                                                                                    | Completion tests compare strings lexicographically; numeric matchers aren't equivalent.                                                                                                                                     |
| Import export-form, export-position, namespace, and Node-module restrictions                                                            | Public named APIs, framework default exports, grouped APIs, and Node entry points are intentional.                                                                                                                          |
| ESLint duplicate-import and import-order rules                                                                                          | `import/no-duplicates` and Oxfmt own these checks.                                                                                                                                                                          |
| ESLint name, comment, key, variable-order, function-form, initialization, control-flow, and size restrictions; import dependency limits | Alphabetical ordering, fixed limits, and mandatory syntax forms don't establish correctness. Preserve catalog order and choose readable parser control flow.                                                                |
| Promise callback-to-await preference                                                                                                    | A callback-shaped API doesn't necessarily offer a promise equivalent. Await is preferred where a promise or Thenable exists.                                                                                                |
| Unicorn awaited-result member and relative-URL style preferences                                                                        | Direct property access on an awaited result and explicit `./` URL prefixes are valid, useful syntax choices.                                                                                                                |
| JSDoc mandatory returns and TypeScript type tags                                                                                        | Document useful return behavior; TypeScript signatures already supply types. JavaScript's documented tags require types.                                                                                                    |
| TypeScript interface/type uniformity                                                                                                    | Interfaces support declaration merging; object aliases can provide implicit index signatures. Choose the form that fits the contract.                                                                                       |
| TypeScript `strict-void-return`                                                                                                         | TypeScript permits ignored callback results; css-tree consumes `walk.skip` from visitors typed as returning `void`.                                                                                                         |
| TypeScript `no-inferrable-types`, `explicit-function-return-type`                                                                       | Public signatures satisfy `isolatedDeclarations`; local helpers can use inference without losing the exported contract.                                                                                                     |
| TypeScript `prefer-readonly-parameter-types`                                                                                            | Parsers, builders, and framework callbacks have explicitly mutable inputs. Deep-readonly requirements would change those ownership contracts.                                                                               |
| TypeScript `no-non-null-assertion`, `no-dynamic-delete`                                                                                 | Checked parser invariants can need assertions that library types can't express; HTML sanitization removes a property selected by the node's tag.                                                                            |
| TypeScript `no-var-requires`, `ban-types`                                                                                               | The narrower require rule is deprecated and covered by `no-require-imports`; targeted function, wrapper-object, and empty-object checks replace `ban-types`.                                                                |
| Unicorn import style, nested ternaries, nested-call limits, ternary preference, and switch break placement                              | Named and namespace imports serve different APIs. Formatting and readable control flow matter more than mandatory forms or fixed nesting counts.                                                                            |
| Unicorn `no-null`, `no-array-for-each`, `no-array-sort`, `no-array-reverse`                                                             | Null belongs to JSON, LSP, and DOM contracts. Indexed callbacks and mutation of owned arrays are valid.                                                                                                                     |
| ESLint `class-methods-use-this`, Node `no-sync`                                                                                         | Instance methods can implement contracts without reading instance state. Synchronous I/O is appropriate in one-shot tools and isolated tests.                                                                               |
| Native regex invalid-pattern, empty-class, and misleading-character checks                                                              | The regexp plugin covers literals and statically resolved constructor strings. Using both would duplicate literal diagnostics.                                                                                              |
| Native regex Unicode, named-capture, and control-character mandates                                                                     | These conflict with the same deliberate UTF-16, positional-capture, and control-validation contracts permitted by the regexp plugin policy.                                                                                 |
| Regexp Unicode-mode and set-operation mandates                                                                                          | Deliberate UTF-16 matching and JSON Schema patterns can't universally require `u` or `v`.                                                                                                                                   |
| Regexp named-capture, named-replacement, result-group, and lookaround preferences                                                       | Positional captures and replacement boundaries are parser contracts, not interchangeable spelling choices.                                                                                                                  |
| Regexp execution and escape preferences                                                                                                 | Typed execution checks distinguish captures from Boolean tests; native escaping checks cover ordinary JS strings too, and regexp strictness checks constructor identities.                                                  |
| Regexp grapheme, control-character, replacement-dollar, spelling, ordering, and repetition preferences                                  | Multi-character tokens, control-character validation, and literal dollars can be intentional. Preserve authored tier grouping and pattern spelling.                                                                         |
| TSDoc per-tag mandates and `restrict-tags`                                                                                              | The 56 tag-mandate rules test presence, not applicability: parameterless functions don't need `@param`, and ordinary declarations mustn't all become `@deprecated`. TSDoc syntax and `tsdoc.json` already own allowed tags. |

The retained `no-inferrable-types` exception isn't hypothetical: removing the annotation from the
exported computed schema string produces compiler error TS9010. That rule's parameter and property
options don't exempt exported variables.

The retained global disables have also been reviewed against their installed option schemas.
Relaxed options aren't a reason to enable a rule if its remaining findings still express valid
contracts. These workspace re-probes inform the decisions:

| Rule                              | Options checked                                                                    | Why it stays off                                                                                       |
| --------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `class-methods-use-this`          | Ignore overrides, interface implementations, and function fields                   | Cohesive private instance helpers don't need forced static conversion.                                 |
| `no-duplicate-imports`            | Allow separate type imports                                                        | This removes the findings, but `import/no-duplicates` already owns the coverage.                       |
| `no-magic-numbers`                | Ignore enums, type literals, defaults, fields, and indexes                         | Grammar offsets and fixture values still don't need invented constant names.                           |
| `func-style`                      | Allow arrows and typed expressions in declaration mode                             | The remaining const-bound named generator is valid; expression mode would reject hoisted declarations. |
| `node/no-sync`                    | Allow root-level calls                                                             | Public synchronous APIs and isolated fixture helpers remain valid.                                     |
| `strict-void-return`              | Allow `any` results                                                                | Known typed callback results, including `walk.skip`, remain necessary.                                 |
| `explicit-function-return-type`   | Allow expressions, typed callbacks, higher-order functions, void arrows, and IIFEs | Local helpers can infer their results; module-boundary checks protect exported signatures.             |
| `prefer-readonly-parameter-types` | Ignore inferred inputs and parameter properties; treat methods as readonly         | Explicitly mutable parser and framework inputs aren't deep-readonly contracts.                         |
| `no-array-sort`                   | Allow spread copies and expression statements                                      | Sorting fresh or owned arrays in expressions remains valid without another allocation.                 |
| `no-array-reverse`                | Allow expression statements                                                        | Reversing owned directive diagnostics before adding them to output is valid.                           |
| `no-useless-undefined`            | Ignore arguments and arrow expression bodies                                       | Explicit returns still preserve return consistency.                                                    |
| `vitest/prefer-expect-assertions` | Require counters only for callback assertions                                      | The remaining awaited polling test already has unconditional awaited expectations.                     |
| `jsdoc/require-returns`           | Ignore getters                                                                     | Useful prose needn't repeat an obvious return contract in a mandatory tag.                             |

Other available options select a mandatory spelling, add exception lists, or change numerical caps.
None establishes a new requirement for export forms, comment casing, ordering, suite wrappers, or
parser size. Capture, Unicode, and replacement options must also preserve the existing regex
contracts; the equivalent native rules mustn't silently reintroduce bans waived in the regexp plugin.

Oxc linting checks invalid array callbacks, regexp arguments, comparisons, clamps, and discarded
errors. Const enums are errors because published declarations must work with isolated-module
consumers. Accumulating spreads and suspicious compound assignments remain warnings; recursive-only
parameters also warn rather than inviting an unsafe signature-changing fix. Twelve Oxc rules stay off:

| Rules                                                                                   | Why they stay off                                                                                                                                                                  |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-async-await`, `no-optional-chaining`, `no-rest-spread-properties`, `no-barrel-file` | Modern syntax and package entry-point barrels are intentional.                                                                                                                     |
| `no-async-endpoint-handlers`, `no-this-in-exported-function`                            | There's no Express 4 host; exported callbacks can declare a receiver and be bound by their caller.                                                                                 |
| `approx-constant`, `branches-sharing-code`, `no-map-spread`                             | A decimal needn't represent a mathematical constant. Hoisting can reorder predicate side effects, and mapping borrowed elements must preserve the input.                           |
| `number-arg-out-of-range`                                                               | The installed implementation rejects valid ES2026 precision arguments up to 100 for `toFixed`, `toExponential`, and `toPrecision`. It has no range override.                       |
| `erasing-op`, `double-comparisons`                                                      | Multiplying by zero preserves signed zero and produces NaN for non-finite values. Strict equality combined with a relational comparison isn't equivalent to coercive `<=` or `>=`. |

Numeric literal casing stays formatter-owned: Oxfmt writes lowercase hexadecimal digits, while
`unicorn/number-literal-case` demands uppercase. Vue prop-count limits and component-name casing
also stay off: component APIs need different prop counts, and registration names follow their
consumers rather than a universal casing rule.

Module filenames can use kebab-case, camelCase, or PascalCase; class and component files don't need
to be renamed to match ordinary modules. Other combinations, such as snake_case, are flagged.
The filename rule ignores multi-part extensions, so test and configuration suffixes stay valid.

Switch-case braces use the rule's `avoid` mode: keep blocks for lexical declarations, and omit
redundant blocks for statements that don't need case-local scope.

Nursery linting stays off as a category. Selected rules reject unreachable loops and dead stores
and warn about invalid named imports and redundant iterator materialization. Explicitly named
snapshots remain valid: eager consumption can matter before an early-exit iterator operation.
Node ESM scripts also reject undefined names without accepting CommonJS-only globals.
TypeScript checks undefined names separately. The remaining nursery decisions are explicit:

| Rule                                  | Why it stays off                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `import/export`                       | This implementation misreports the legal explicit-over-star export in core's full/lite barrel and misses an ambiguous-star-export fixture.                                           |
| `eslint/no-restricted-exports`        | Export-name restrictions need an actual package API policy.                                                                                                                          |
| `promise/no-return-in-finally`        | Returning a cleanup promise awaits it and propagates rejection; the return isn't unused.                                                                                             |
| `typescript/no-unnecessary-condition` | Indexed values and external APIs can be absent despite non-nullable ambient types. Don't remove runtime-safe guards.                                                                 |
| `typescript/prefer-optional-chain`    | Probes with `requireNullish` and primitive/unknown checks disabled still reported null-preserving and falsy-string returns. Keep those return values and evaluation behavior intact. |

The audit covers installed rules from the configured native plugins, including scoped Vue and JSX
checks, plus regexp, TSDoc, TSDoc-require, and Vite+'s JavaScript plugins. Native category policies
enable the non-exempt base-plugin rules. Override-only plugins need explicit rule selections; adding
a plugin to an override doesn't expand the base category policy. Every installed regexp, Vue, and
JSX-a11y rule has an explicit disposition. Root and docs-directory runs share the same Vue selections.
Recheck the installed inventory and nursery implementations
when upgrading the toolchain rather than assuming new rules fit these decisions.

The e18e plugin also has an explicit disposition for every installed rule. Its presets aren't enabled
wholesale: syntax-only fallbacks can't replace TypeScript ESLint parser services or prove that an
optimization preserves behavior. All 29 syntax-compatible rules were exercised with positive
fixtures; `no-indexof-equality` failed with the expected missing-parser-services error.

| e18e rule                         | Decision                                                                                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prefer-static-regex`             | Warn in production. Hoist reusable stateless native patterns; tests keep isolated constructors and hostile-pattern fixtures. Stateful `g`/`y` patterns aren't reported.    |
| `no-spread-in-reduce`             | Warn. Adds aliased and destructured accumulator coverage; Oxc retains loop coverage. Both can report a direct reduce spread.                                               |
| `ban-dependencies`                | Warn on supported static imports/requires using the default presets. Allow `eslint`: the public adapter needs its API. This isn't a package-manifest audit through Oxlint. |
| `prefer-array-at`                 | Off: the native `prefer-at` check owns coverage.                                                                                                                           |
| `prefer-includes`                 | Off: native includes checks own coverage.                                                                                                                                  |
| `prefer-exponentiation-operator`  | Off: the native exponentiation check owns coverage.                                                                                                                        |
| `prefer-nullish-coalescing`       | Off: the native type-aware rule owns coverage.                                                                                                                             |
| `prefer-object-has-own`           | Off: the native has-own check owns coverage.                                                                                                                               |
| `prefer-date-now`                 | Off: the native date-now check owns coverage.                                                                                                                              |
| `prefer-flatmap-over-map-flat`    | Off: the native flat-map check owns coverage.                                                                                                                              |
| `prefer-array-to-reversed`        | Off: sparse `slice` copies and generic iterable receivers aren't equivalent to `toReversed`.                                                                               |
| `prefer-array-to-sorted`          | Off: `slice().sort()` preserves holes; `toSorted()` fills them with undefined.                                                                                             |
| `prefer-array-to-spliced`         | Off: `splice()` returns removed elements, not the retained array returned by `toSpliced()`.                                                                                |
| `prefer-array-from-map`           | Off: named callbacks can read the third array argument, and mapping while consuming an iterable differs from mapping an eager snapshot.                                    |
| `prefer-array-fill`               | Off: a member expression can be a getter; repeated callback reads aren't one fill value.                                                                                   |
| `prefer-spread-syntax`            | Off: array-like inputs, concat flattening, sparse arrays, and property setters need different semantics.                                                                   |
| `prefer-array-some`               | Off: matching undefined/falsy elements and short-circuiting filter callbacks change observable results or work.                                                            |
| `prefer-timer-args`               | Off: deferred variable/getter reads mustn't become eager timer arguments.                                                                                                  |
| `prefer-url-canparse`             | Off: input coercion and errors from subsequent statements can belong to the existing catch.                                                                                |
| `prefer-regex-test`               | Off: global `match()` resets state; `test()` advances it. Native checks retain their own coverage.                                                                         |
| `prefer-throw-if-no-entry`        | Off: suggestions don't prove the receiver is Node fs or add the missing undefined-result/error handling.                                                                   |
| `prefer-inline-equality`          | Off: repeated getters and indirect NaN values aren't equivalent to one includes lookup.                                                                                    |
| `prefer-includes-over-regex-test` | Off: regex input coercion differs from string methods or strict equality.                                                                                                  |
| `prefer-string-fromcharcode`      | Off: retain the existing Unicode code-point convention.                                                                                                                    |
| `no-delete-property`              | Off: removing a key differs from assigning undefined; Mermaid requires the processed attribute to be absent.                                                               |
| `prefer-charcode-at-in-loop`      | Off: the untyped fallback only resolves literal strings and doesn't prove dynamic indexes are integers.                                                                    |
| `prefer-slice-over-split-index`   | Off: preserve missing separators and the selected field rather than returning the whole remaining tail.                                                                    |
| `prefer-get-or-insert`            | Off: the tested Node 24 runtime lacks this builtin. Nullish/falsy replacement, eager defaults, and intervening writes also differ.                                         |
| `no-indexof-equality`             | Off: requires unavailable parser services; direct indexed equality can also ignore earlier duplicates.                                                                     |
| `prefer-static-collator`          | Off: representative 1,000-name sorts were slower with a static collator on Node 24 and 26. Don't replace V8's cached localeCompare path without a measured benefit.        |

Only `ban-dependencies` has installed rule options. Its default presets and the adapter allowlist are
used; custom module bans need a concrete dependency policy. The other rules have no options to
relax the rejected cases. The inventory regression makes an added upstream rule require a new review.

JSON linting uses [@eslint/json](https://github.com/eslint/json), not an Oxlint JS plugin:
Oxlint doesn't support custom languages or parsers and skips JSON files entirely. The dedicated
`vp run lint:json` task runs ESLint only on JSON/JSONC. `vp run check` includes it, so CI and release
gates inherit it. Staged checks validate raw JSON before the formatter/Oxlint can rewrite it;
ignored JavaScript files don't produce warnings. Oxfmt still owns formatting.

| Candidate                                                               | Fit                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@eslint/json`                                                          | Selected: native JSON/JSONC ASTs, duplicate-key checks, unsafe interchange values, and six independently evaluated rules.                                                                                                                     |
| [eslint-plugin-jsonc](https://github.com/ota-meshi/eslint-plugin-jsonc) | Maintained, with more formatting and syntax-conversion rules, Vue custom-block support, and experimental interoperability with `@eslint/json`. Those features aren't needed here; its number-validity rule checks syntax, not precision loss. |
| [eslint-plugin-json](https://github.com/azeemba/eslint-plugin-json)     | Processor-based syntax and duplicate-key diagnostics without JSON AST rules or equivalent unsafe-value checks.                                                                                                                                |

[eslint.config.mjs](./eslint.config.mjs) keeps ordinary JSON strict. JSONC, TypeScript configs, nested
VS Code configs, and the workspace's cssdoc configs retain comments and trailing commas. JSON5
isn't configured because the workspace doesn't use it. Build outputs, including Zed's Rust target,
and agent worktree copies are ignored. Static fixtures and generated schema mirrors are checked
without rewriting them; schema validity remains the config loader's and schema checks' responsibility.

All six installed rules were exercised with positive fixtures. The source audit covered 95 files:
only `sort-keys` reported findings (920), and those authored orders remain unchanged.

| JSON rule              | Decision                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `no-duplicate-keys`    | Error: catches silent overrides, including Unicode-escaped equivalents, independently within each object.                              |
| `no-unsafe-values`     | Error: rejects unsafe integer literals, overflow, underflow to zero, subnormal numbers, and lone Unicode surrogates in values or keys. |
| `no-empty-keys`        | Off: empty and whitespace-only keys are legal JSON data, not universally invalid settings.                                             |
| `no-unnormalized-keys` | Off: NFC/NFD/NFKC/NFKD are spelling policies; normalization changes exact key identity and can merge distinct keys.                    |
| `sort-keys`            | Off: preserve authored catalog, schema, and fixture order.                                                                             |
| `top-level-interop`    | Off: scalar roots are valid modern JSON; config schemas already constrain their own root types.                                        |

Only normalization and sorting have options. All four normalization forms and sort direction,
case sensitivity, natural order, minimum key count, and blank-line groups were probed; none makes
those policies universal correctness checks. An inventory regression requires review of new rules.
Syntax and unsafe-data failures are errors, not autofix candidates.

`no-unsafe-values` isn't arbitrary decimal-precision validation. It flags integer literals beyond
`+/- (2**53 - 1)`, but currently accepts rounded decimal/exponent spellings such as
`9007199254740993.0` and `9.007199254740993e15`, as well as ordinary floating-point rounding.
Store precision-sensitive values as strings rather than assuming every rounded number is detected.

The docs site uses [@eslint/markdown](https://github.com/eslint/markdown) and
[markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) as docs-only dev dependencies.
Markdown is another language Oxlint can't parse; [docs/eslint.config.mjs](./docs/eslint.config.mjs)
runs its GFM/YAML-frontmatter checks through the existing ESLint runtime. The docs Vite task
`lint:markdown` runs both tools, and `vp run docs:lint` exposes it from the root. `vp run check`
includes it, so CI and release gates check authored docs. JS/Vue linting stays on Oxlint; code
fences aren't separately linted as executable programs.
Staged checks also validate raw docs Markdown before formatting; the explicit docs base path keeps
root Markdown and other packages outside that gate.
The docs ESLint config inherits the root JSON policy with explicit base paths, so per-file config
discovery doesn't disable JSON checks in docs. The shared staged command checks both languages once.

The audit covered 26 authored pages and all 21 ESLint Markdown plus 53 markdownlint rules.
Every rule had a positive controlled fixture; every installed option schema was reviewed.
An unlabeled fence needed a language, and a nested-backtick example needed double-backtick delimiters.
The nine fragment reports were anchors generated
by a grammar include or Vue data. Only those two pages bypass source-only fragment validation.
Generated API pages, private notes, build output, and agent worktree copies are excluded.
Vue components, script blocks, containers, fence metadata, and front matter remain valid.
The front-matter `title` is browser metadata, not a second rendered H1.

| ESLint Markdown rule           | Decision                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `fenced-code-language`         | Warn; accept every language rather than imposing a whitelist.                                        |
| `fenced-code-meta`             | Off; VitePress metadata varies by example, so neither always nor never fits.                         |
| `heading-increment`            | Warn; don't invent an H1 from front-matter title metadata.                                           |
| `no-bare-urls`                 | Off; GFM autolinks are valid.                                                                        |
| `no-duplicate-definitions`     | Error; repeated definitions can silently choose a different destination.                             |
| `no-duplicate-headings`        | Off; repeated subsection names and generated unique slugs are valid, including siblings.             |
| `no-empty-definitions`         | Error; definitions need destinations.                                                                |
| `no-empty-images`              | Error; images need sources.                                                                          |
| `no-empty-links`               | Error; links need destinations.                                                                      |
| `no-html`                      | Off; Vue components and authored HTML are part of VitePress. A tag allowlist wouldn't validate them. |
| `no-invalid-label-refs`        | Error; whitespace-only reference labels don't resolve.                                               |
| `no-missing-atx-heading-space` | Warn; check open and closed headings.                                                                |
| `no-missing-label-refs`        | Error; unresolved references remain unlinked. No global label exemptions are needed.                 |
| `no-missing-link-fragments`    | Error on static pages; source ASTs can't resolve included grammar or Vue-generated anchors.          |
| `no-multiple-h1`               | Warn; front-matter title metadata doesn't count as a rendered H1.                                    |
| `no-reference-like-urls`       | Off; a relative URL can legitimately match an unrelated definition label.                            |
| `no-reversed-media-syntax`     | Error; reversed syntax doesn't create the intended link/image.                                       |
| `no-space-in-emphasis`         | Warn; leave strikethrough checking at its default rather than imposing another spelling policy.      |
| `no-unused-definitions`        | Warn; unused reference declarations are hygiene advice.                                              |
| `require-alt-text`             | Warn; decorative Markdown images need an explicit local exception, not invented descriptive text.    |
| `table-column-count`           | Error for extra cells GFM would discard; omitted trailing cells remain valid empty cells.            |

Definition/footnote allowlists and additional footnote checks aren't needed for the authored pages.
Heading-sibling, tag, fence-language, fragment-case/pattern, and table-missing-cell options don't
remove the documented scope limits or make optional spelling policies universal requirements.

[docs/.markdownlint-cli2.jsonc](./docs/.markdownlint-cli2.jsonc) explicitly selects every rule.
Its supplemental checks add coverage missing from ESLint Markdown and remain advisory:
markdownlint-cli2 reports warnings without failing. ESLint Markdown errors and warnings fail its
`--max-warnings 0` gate. Neither runner rewrites Markdown; Oxfmt remains the formatter.
The CLI2 JSONC file has a file-specific no-trailing-comma override to avoid VS Code JSON diagnostics.

The follow-up audit ran every markdownlint positive fixture through the workspace's actual Oxfmt
configuration, then compared the remaining findings with ESLint. It also tested compatible options
and rescanned all 26 authored pages. Code-block styles, code-span padding, and link-text padding
survive formatting and aren't checked by ESLint; they now get supplemental warnings.
MD041 checks the first heading's level after
Vue/script preambles; it permits headingless home layouts and doesn't count browser-title metadata.
The old MD038 report wasn't a parser false positive: backslash-escaped backticks don't escape
delimiters inside a code span. Rendering confirmed that the broken example swallowed prose, and
double-backtick delimiters fixed it.
Three apparent consistency gaps weren't safe to enable: MD003's consistent mode rejects setext
headings followed by level-three ATX headings; MD004 can merge separate adjacent lists if its
suggested marker changes are applied; and Oxfmt deliberately emits mixed thematic-break markers
at the start of a page, avoiding front-matter ambiguity. VitePress also strips shell prompts from
copied shell snippets, so MD014 doesn't close a copy/paste gap.

| markdownlint rule | Decision                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| MD001             | Off; ESLint heading-increment owns coverage.                                                                      |
| MD003             | Off; consistent mode rejects valid setext + ATX heading hierarchies; other modes force one spelling policy.       |
| MD004             | Off; different markers preserve separate adjacent lists; changing them can merge lists.                           |
| MD005             | Off; Oxfmt corrected inconsistent list indentation in the coverage probe.                                         |
| MD007             | Off; Oxfmt corrected unordered-list indentation; nondefault widths would impose another layout policy.            |
| MD009             | Off; Oxfmt removed trailing spaces; strict/code-block options would restrict intentional whitespace.              |
| MD010             | Off; Oxfmt replaced prose tabs; opaque code examples can contain meaningful tabs, so code-block checks don't fit. |
| MD011             | Off; ESLint reversed-media syntax owns coverage.                                                                  |
| MD012             | Off; Oxfmt collapsed excess blank lines in the coverage probe.                                                    |
| MD013             | Off; line budgets, table/code exclusions, and strict/stern modes don't fit authored examples and wide tables.     |
| MD014             | Off; shell prompts are intentional display syntax; VitePress removes them when copying shell snippets.            |
| MD018             | Off; ESLint missing-heading-space owns coverage.                                                                  |
| MD019             | Off; Oxfmt removed extra opening-heading spaces.                                                                  |
| MD020             | Off; ESLint also checks closed headings.                                                                          |
| MD021             | Off; Oxfmt removed extra closed-heading spaces.                                                                   |
| MD022             | Off; Oxfmt inserted heading blank lines; extra spacing/front-matter requirements aren't needed.                   |
| MD023             | Off; Oxfmt removed heading indentation.                                                                           |
| MD024             | Off; repeated subsection names are valid, with or without sibling-only checking.                                  |
| MD025             | Off; ESLint H1 checking owns coverage and ignores browser-title metadata.                                         |
| MD026             | Off; punctuation in titles is authored prose.                                                                     |
| MD027             | Off; Oxfmt corrected extra blockquote spacing.                                                                    |
| MD028             | Off; blank lines can separate independent quotations.                                                             |
| MD029             | Off; Oxfmt corrected ordered-list numbering; one-or-ordered permits both valid conventions.                       |
| MD030             | Off; Oxfmt corrected list-marker spacing.                                                                         |
| MD031             | Off; Oxfmt inserted blank lines around code fences.                                                               |
| MD032             | Off; Oxfmt inserted blank lines around lists.                                                                     |
| MD033             | Off; Vue/HTML markup is intentional, not restricted to a fixed tag list.                                          |
| MD034             | Off; GFM autolinks are valid.                                                                                     |
| MD035             | Off; Oxfmt intentionally mixes thematic-break markers at page start to avoid front-matter ambiguity.              |
| MD036             | Off; standalone emphasis isn't necessarily a heading.                                                             |
| MD037             | Off; ESLint emphasis-space checking owns coverage.                                                                |
| MD038             | Warn; catch extra code-span padding and delimiter mistakes; CommonMark padding remains valid.                     |
| MD039             | Warn; catch padded link labels that Oxfmt leaves intact.                                                          |
| MD040             | Off; ESLint fence-language checking owns coverage, including VitePress metadata.                                  |
| MD041             | Warn; the first heading must be H1; allow preambles and headingless pages, ignoring browser-title metadata.       |
| MD042             | Off; ESLint empty-link checking owns coverage.                                                                    |
| MD043             | Off; pages have different structures, not one required heading template.                                          |
| MD044             | Off; a capitalization list can't distinguish product names from CLI/API spellings.                                |
| MD045             | Off; ESLint alt-text advice owns coverage.                                                                        |
| MD046             | Warn; require consistent code-block style per page; fenced-only and indented-only pages remain valid.             |
| MD047             | Off; Oxfmt added the missing final newline.                                                                       |
| MD048             | Off; Oxfmt normalized fence markers; forcing tildes would fight the formatter.                                    |
| MD049             | Off; Oxfmt normalizes consistent emphasis; forcing asterisks would unnecessarily reject valid underscores.        |
| MD050             | Off; Oxfmt normalized strong-emphasis markers.                                                                    |
| MD051             | Off; ESLint static-fragment checking owns coverage, with dynamic-page exceptions.                                 |
| MD052             | Off; ESLint reference checks own coverage; shortcut syntax and ignored-label options don't add needed coverage.   |
| MD053             | Off; ESLint duplicate/unused-definition checks own coverage.                                                      |
| MD054             | Off; inline, reference, and automatic links are all valid.                                                        |
| MD055             | Off; Oxfmt normalized table pipes.                                                                                |
| MD056             | Off; ESLint detects discarded extra cells without banning valid omitted cells.                                    |
| MD058             | Off; Oxfmt inserted blank lines around tables.                                                                    |
| MD059             | Warn; use descriptive link labels instead of generic text such as "here."                                         |
| MD060             | Off; Oxfmt aligned the table fixture; compact/tight styles would fight that layout.                               |

The rule inventory tests require review of upstream additions. Controlled markdownlint reference
fixtures ran with a Micromark-backed rule enabled: isolated MD052/MD053 checks don't initialize
their required token cache on their own in the installed library.

JSX checks apply HTML and ARIA semantics without requiring React. They reject missing image text,
invalid roles, invalid ARIA values, and keyboard-inaccessible interactions. Parser fixtures aren't
rendered UI and are excluded from that scope. Autofocus advice ignores custom components and permits
dialog focus; explicit list roles remain valid for browser compatibility. Focusable scroll containers
don't need to be rewritten as interactive widgets. Access-key, media-caption, wording, and semantic-tag
preferences remain advice, not universal correctness guarantees.

| Native plugin        | Applicability                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Jest                 | Off: tests use Vitest, whose own plugin already checks them.                                                                                                                               |
| Next.js              | Off: no Next.js application, routes, or dependency exists here.                                                                                                                            |
| React and React-perf | Off: JSX examples demonstrate CSS usage without choosing a React runtime. Don't impose React imports, prop validation, hook rules, or allocation heuristics on framework-neutral examples. |
| JSX-a11y             | Scoped to JSX/TSX outside parser fixtures, with explicit rules and tested focus/role exceptions.                                                                                           |

Scoped exceptions preserve actual host contracts: untyped JavaScript lacks reliable safety-check
types but still gets syntax checks and documented type tags; the bundled css-tree shim is CommonJS;
LSP polling and stateful Markdown rendering need ordered awaits. Tests can contain hostile-input
fixtures and use console/environment APIs, scripts can use stdout and top-level await, deployment
configuration can read environment variables, and ambient declarations can augment globals.
These aren't exceptions for production TypeScript safety.

Type-aware linting rejects unsafe assignments, arguments, calls, member access, and returns in
TypeScript. It also checks for redundant assertions, deprecated APIs, and potentially misleading
template interpolations.
Unsafe type assertions are errors throughout the workspace. Validate external JSON and client settings
before using them; imported package metadata and correctly typed adapter APIs don't need casts.
Preserve captured cardinality digits rather than coercing them through
floating-point numbers, and replace AST nodes with correctly typed nodes instead of changing their
discriminants through casts.
Config and provider JSON are narrowed by runtime schema validation, not type assertions. ArkType
definitions in `@cssdoc/core/schema` generate the static draft-07 schemas exported by core/lite and
`@cssdoc/json`; malformed provider snapshots
produce resolution messages and don't contribute entries or cross-links.
Generic parameters must express a type relationship, not just replace a concrete parameter type.
The model's exact-type equality check needs fresh generic signatures to detect optional-field drift,
so only that check is exempt.
Use `object` for object values and `unknown` for untrusted values, not the broad `{}` type. Empty
interfaces are rejected too; non-null intersections such as `T & {}` remain valid.
Strict Boolean values don't need literal comparisons; nullable and unknown values can still use
explicit Boolean guards. The CLI normalizes Node's optional terminal flags to booleans.
Conditions can use known nullable primitive or object values, but unknown inputs must be narrowed.
Predicates return booleans instead of incidental strings or collection objects. Use explicit
presence checks for indexed objects, whose types can omit runtime `undefined`.
Escape values use uppercase letters, catch parameters use `error`, and DOM
data attributes use `dataset`.
Simple array types use `T[]` or `readonly T[]`; complex element types use `Array<T>` or
`ReadonlyArray<T>` to avoid extra grouping parentheses.
Type-check failures throw `TypeError`; range failures use `RangeError`.
End-relative array access uses `at`, and index searches compare against their `-1` sentinel.
Collection conditions compare `length` or `size` explicitly against zero or the required threshold.
Copy iterables with spread; use `Array.from` when mapping during conversion or handling array-like
objects that aren't iterable.
Use logical fallbacks instead of repeating the same operand in a ternary. Keep `||` for deliberate
empty-string or zero defaults and `??` for nullish-only defaults.
Numeric reference captures already contain only decimal digits, so they use `Number` rather than
partial integer parsing. Use `structuredClone` for copies; JSON Schema tests validate the emitter's
serialized output rather than treating a JSON round-trip as a clone.
Production helpers that don't capture local state live at module scope. Test-specific helpers may
stay beside their fixtures.
The strict void-return restriction stays off: TypeScript permits ignored callback results, and
css-tree consumes traversal-control symbols from visitors typed as returning `void`. Promise
misuse and confusing void expressions have separate checks.
Public class members omit redundant `public` modifiers. Constructor parameter properties are exempt
because their modifiers can declare the properties themselves.
Callback contracts use function-property signatures so TypeScript checks parameter variance.
Class implementations keep method syntax.
Promise-returning function declarations and methods are `async`; arrow forwarders and promise
factories can return an existing promise directly without an extra async wrapper.
Use `exec` for a single regex match; global `match` calls retain their all-matches behavior.
Use `String.raw` for strings that need literal backslashes, including regex sources and Markdown
escapes. Keep ordinary escapes when they represent characters such as newlines.
Untyped JavaScript is excluded from the unsafe-boundary and interpolation checks because it lacks
reliable type information; the standalone VS Code Lit example is also excluded from the assignment,
call, and member-access checks.

The VitePress site also uses Oxlint's Vue rules. Oxlint checks Vue script blocks, not templates.

Selected `eslint-plugin-regexp` rules check native regex literals and `RegExp` constructors for
mistakes and inefficient matching. The plugin doesn't analyze `arkRegex.as` calls or the composed
strings in `@cssdoc/regex`; review and test those patterns separately. Its analysis doesn't prove
that a pattern is safe.

The TypeScript catalog is pinned to the upstream revision targeted by Vite+'s tsrs checker; a test
checks that they stay aligned. TypeDoc uses TypeScript 6 separately because of its peer dependency;
the docs and TypeDoc plugin type-check tasks use the root TypeScript compiler instead.

The root `tsdoc.json` defines cssdoc tags for TSDoc linting. Its definitions are checked against the
canonical vocabulary in `@cssdoc/spec`.
Core's package-local `tsdoc.json` extends this shared file because the TSDoc lint plugin resolves
configuration from the invoking directory, not by searching parent folders. Keep tag definitions in
the root file rather than duplicating them in package configs.

### Documenting TypeScript APIs

Write public API comments in TSDoc syntax. Start with what the API does, then describe behavior a caller
can't infer from the signature: defaults, ordering, side effects, errors, and edge cases. Use
`@param name - description` for parameters and `@returns` for a useful return description; avoid
restating the TypeScript types. Add `@throws`, `@remarks`, and runnable `@example` blocks when they
help explain the contract. Keep examples consistent with the implementation and tests.

The root lint configuration checks TSDoc syntax, requires comments on exported source declarations, and
uses Oxlint's built-in JSDoc rules to check parameter tags, modifier tags, and `@returns` descriptions.
It also requires doc comments on unexported top-level function declarations in the refactored core
and Markdown renderer modules listed in the root Vite config. Describe the helper's contract or the
reason for the extraction in a short summary.
If a function documents any parameters, all its parameters must have tags. Functions without any
parameter tags aren't checked for missing tags. The native parameter-description rule treats a lone
TSDoc hyphen as a description, so review descriptions for substance. CSS doc-comment examples use the
cssdoc grammar, which is separate from the TSDoc comments documenting the TypeScript APIs.

The [eslint-plugin-jsdoc TSDoc preset](https://github.com/gajus/eslint-plugin-jsdoc#flat-config-declarative)
is a guide, not an Oxlint preset: Oxlint implements a subset of its rules. TSDoc syntax validation and
TypeDoc's public API coverage check complement the native rules.

For JavaScript, documented `@param`, `@returns`, and `@throws` tags also require JSDoc types.

## License

MIT
