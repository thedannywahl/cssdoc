# Maintaining workspace tooling

Run named tasks with `vp run <task>` from the repository root. Task names and argument forwarding
stay stable when implementation files move. Package-owned tooling stays in its package.
The directories below are under `scripts/`.

| Directory     | Owns                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| `benchmark/`  | Benchmark results, metadata, preparation, and comparison                                |
| `coverage/`   | Coverage collection, summaries, ratchets, and diff checks                               |
| `docs/`       | Workspace documentation versioning and snapshot integrity                               |
| `editor/`     | Editor versions, Zed packaging, and registry updates                                    |
| `generation/` | Schema, regex, webref, and managed documentation generators                             |
| `package/`    | Package versions, declaration checks, and installed-consumer smoke checks               |
| `quality/`    | Fallow orchestration, lint adapters, file-length policy, and CI checks                  |
| `release/`    | Release policy, candidate assets, authorization, publication, and recovery              |
| `generated/`  | Capture contracts shared by scripts across domains; regenerate with `vp run sync:regex` |

Authored ESM scripts and tests use `.mts`. Node 26 runs the scripts directly; `vp test` discovers
nested `.test.mts` files. Keep runtime code compatible with native type stripping, and run the
workspace type checks: executing TypeScript doesn't type-check it. The Oxlint adapter also loads
as TypeScript. Shell entry points stay `.sh` because they coordinate Bash, Git, and Cargo.

The generated `generation/sync-schema.d.ts` is a declaration-check side effect, not another
implementation. Don't edit it. JavaScript written into temporary consumer fixtures tests those
consumers' JavaScript interfaces and isn't a candidate for TypeScript conversion.
The model schema's historical generator banner is part of its immutable fingerprint, so moving
the generator doesn't rewrite that banner or the published fingerprint.

## Paths and execution

Direct commands now use the domain paths above; the old root-level script paths aren't aliases.
Prefer named tasks such as `vp run sync:schema`, `vp run test:coverage`, and `vp run publish:dry`.
Release recovery commands are documented in [RELEASING.md](../RELEASING.md).

Repository-relative CLI arguments resolve from the caller's working directory. Scripts that locate
checkout-owned inputs relative to their own module must still resolve the repository root after
a move. Package type checks run from the package being packed, not from this directory. Release
authorization also runs from sibling checkouts; don't replace its explicit checkout paths with
an assumption about the caller's directory.

Keep tests beside their owning modules. Nested regex discovery excludes tests, fixtures,
declarations, and generated files, and uses domain-qualified keys in the shared capture map.
Release-impact checks retain both historical and current shared-build paths so rename diffs
don't bypass Changesets policy.

The Zed registry shell entry point orchestrates release verification, Git updates, and the registry
pull request. It calls `editor/update-zed-registry-version.mts` to edit the version in `extensions.toml`.
