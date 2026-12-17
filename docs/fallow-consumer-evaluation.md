# Fallow consumer evaluation

The 1.1 candidate's CLI, ESLint adapter, and Stylelint adapter were tested against Fallow 3.53.0.
The candidate packages were version 1.0.0, built and packed from the checkout. The fixture
installed their dependency closures from local archives and checked installed candidate bytes
against the build. Its other pinned tools were Vite+ 1.10.0, ESLint 10.16.0, `@eslint/css` 2.0.1,
and Stylelint 18.0.0.

Reproduce the matrix from a checkout with the workspace dependencies installed:

```sh
vp node fixtures/consumers/fallow/consumer.mts
```

The command builds candidate packages and installs isolated temporary consumers; it doesn't publish
anything. It runs Fallow's doctor first, removes the auto-discovered prototype for baseline scans,
and checks the actual CLI and adapters. A nonzero exit indicates a failed control or setup.

| Case                                                                | Expected                                                                       | Baseline                                                      | Prototype                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------- |
| Package provider referenced only in `cssdoc.json` or `cssdoc.jsonc` | Used provider credited; unrelated package reported unused                      | Both reported unused                                          | Both reported unused                                          |
| Same provider reference removed                                     | Provider and unrelated package reported unused                                 | Both reported unused                                          | Both reported unused                                          |
| Relative provider under nested config                               | Provider asset credited from the config directory                              | Asset reported unused                                         | Asset credited; reported unused again after reference removal |
| CLI in a package script                                             | CLI credited                                                                   | Credited                                                      | Credited                                                      |
| CLI command removed                                                 | CLI reported unused                                                            | Reported unused                                               | Reported unused                                               |
| CLI in a Vite+ task                                                 | CLI credited                                                                   | Credited                                                      | Credited                                                      |
| ESLint and Stylelint adapters in their own configs                  | Configured adapter credited; absent adapter reported unused                    | As expected                                                   | As expected                                                   |
| Two workspaces, provider referenced only in one config              | Only the owning workspace's provider credited; unused package reported in both | Provider reported in both; unrelated package reported in both | Same                                                          |
| Static provider import in workspace A                               | A credited, B reported unused                                                  | As expected                                                   | As expected                                                   |

The package provider exports a CSS subpath. With it present, the candidate CLI resolves an
`@extends` reference; removing the provider entry produces `reference-not-found`. The checks
also exercise a known CLI diagnostic and its correction, a similarly named backup config, and
production mode: a CLI used only by a development command isn't credited as production usage.

The prototype uses `manifestEntries` to read `providers[].path`. Fallow resolves these entries as
paths relative to the declaring config, not as package specifiers: `plugin-check` confirms that
the scoped package subpath is a nonexistent filesystem seed. The relative-file case works but
doesn't solve package attribution. Adding the CLI to `toolingDependencies` hides its finding even
after the command is removed. Neither prototype is recommended as a general solution. Review the
specific provider finding rather than suppressing it: `ignoreDependencies` also hides a formerly
used provider after its reference disappears.

## Upstream capability request draft

**Title:** Attribute dependencies referenced by declarative config fields to their workspace

With Fallow 3.53.0, declare `@fixture/provider` as a dependency and reference only its exported
`@fixture/provider/model.css` subpath in `cssdoc.json` under `providers[].path`. CSSDoc resolves
the provider, but `fallow dead-code` reports the package unused. A custom plugin's
`manifestEntries` treats the specifier as a relative file, not a package dependency. The
reproducer above includes JSON and JSONC, an unrelated unused dependency, a removed-reference
control, and two-workspace attribution controls.

Could declarative plugins extract package references from config fields without executing the
consumer's config? The owning workspace should receive credit for scoped packages and exported
subpaths, and that credit should disappear when the reference is removed. An equivalent built-in
integration would also address the false positive. CSSDoc diagnostics themselves remain a
separate check.
