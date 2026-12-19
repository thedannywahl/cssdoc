# Sources and providers

Sources are the files your project owns. Providers add upstream documentation for references,
inheritance, linting, and links. Configure both in the nearest `cssdoc.json` or `cssdoc.jsonc`.

## Discovery and source identity

`sources` is an ordered glob list relative to the effective config directory, even when inherited.
A later list replaces an inherited list;
`[]` selects nothing, `null` restores default discovery, and omission inherits. Default discovery
finds CSS below the config directory, skips hidden/dependency/build directories, and stops at nested
configs. It applies the enclosing Git repository's `.gitignore` files, including nested files and
negations. Without a Git repository, it applies `.gitignore` files starting at the config directory.
The config directory's optional `.cssdocignore` uses Git ignore syntax as an additional filter,
independently of Git. Ignored directories aren't traversed, so unignore a parent directory before
re-including its contents. Explicit source globs and providers can select ignored files and otherwise
excluded directories. Explicit globs can also select supported embedded files.

The [versioned ignore schema](https://cssdoc.dev/schemas/next/cssdocignore.schema.json) describes
the file's decoded text as a JSON string. It doesn't validate a raw file directly or check
individual Git ignore patterns. It's also available from
`@cssdoc/config/cssdocignore.schema.json`. See the
[ignore format specification](/reference/specification/config-format#ignore-file-format).

Portable source keys use forward slashes relative to the effective config directory. Don't publish
absolute machine paths or traversal segments. Assign an explicit `@virtual/` key to generated/stdin
inputs. Parsing unkeyed text in memory is allowed, but publishing a source requires an identity.
The editor uses unsaved overlays for discovered files; a partial fragment doesn't establish a
complete whole-project reference scope.

## Providers

Each provider has a `path` to a stylesheet or a versioned model. Paths starting with `.` resolve
relative to the config; package specifiers use Node resolution. Give providers explicit unique `id`
values using lowercase kebab-case, for example `ui`, for qualified references. IDs are optional:
providers without IDs still supply class-usage context and links, but cannot be addressed through a
named provider scope. Omitting an ID isn't a project-loading error.
Provider lists belong to the current config and aren't inherited.

One glob uses one ID. Its source/kind/name identities must be unambiguous. `baseHref` points to the
provider's published pages. `prefix.from` rewrites a base-class prefix; `to` is literal and adds no
separator. `isRegExp: true` makes `from` a start-anchored regex source. Omit `to` to strip the prefix.
Rewriting classes doesn't rename authored record identities.

Provider models must match the supported [model revision](/reference/specification/model-format).
The provider reader validates supported snapshots before loading them. Arrays without an envelope,
unversioned envelopes, unsupported revisions, malformed entries, or invalid provenance produce
loading errors. Failed inputs retain availability information instead of being silently treated as
empty, complete scopes. Strict hosts reject incomplete providers; editor logs report failures while
retaining usable context.

`resolveProviders` returns records, messages, resolved paths, and scopes by ID.
`resolveProvidersOrThrow` rejects messages. `loadProject` combines discovery, providers, inheritance,
membership, and links into an authoring model. Pass the resolved project to emitters for public
projection with the original lookup context.

See [the provider setup guide](/guide/setup/providers),
[references](/reference/authoring/references), and the
[configuration API](/api/packages/@cssdoc/config/).
