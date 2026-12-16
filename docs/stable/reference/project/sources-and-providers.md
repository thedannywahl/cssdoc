# Sources and providers

Sources are the files your project owns. Providers add upstream documentation for references,
inheritance, linting, and links. Configure both in the nearest `cssdoc.json` or `cssdoc.jsonc`.

## Discovery and source identity

`sources` is an ordered config-relative glob list. A later list replaces an inherited list;
`[]` selects nothing, `null` restores default discovery, and omission inherits. Default discovery
finds CSS below the config directory, skips hidden/dependency/build directories, and stops at nested
configs. Explicit globs can select supported embedded files and otherwise excluded directories.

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
The 1.1 provider reader accepts both `1.0.0` and `1.1.0` snapshots, validating each format before
loading it. Upgrade consumers before producers: a 1.0 consumer doesn't accept a 1.1 model.
Legacy arrays, unversioned envelopes, unsupported revisions, malformed entries, or invalid provenance
produce regeneration/loading errors. Failed inputs retain availability information instead of being
silently treated as empty, complete scopes. Strict hosts reject incomplete providers; editor logs
report failures while retaining usable context.

`resolveProviders` returns records, messages, resolved paths, and scopes by ID.
`resolveProvidersOrThrow` rejects messages. `loadProject` combines discovery, providers, inheritance,
membership, and links into an authoring model. Pass the resolved project to emitters for public
projection with the original lookup context.

See [the provider setup guide](/guide/setup/providers),
[references](/reference/authoring/references), and the
[configuration API](/api/packages/@cssdoc/config/).
