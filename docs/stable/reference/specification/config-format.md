---
aside: false
---

# Configuration format

`cssdoc.json` and `cssdoc.jsonc` describe project configuration. Both accept JSONC comments and
trailing commas. Each configuration file, including every inherited layer, must declare
`"configVersion": 1`. This format version is independent of the installed package version and
the [`modelSchemaVersion` in published models](./model-format).

## Validation

The JSON Schema defines accepted fields, value types, and required properties. Unknown top-level
and nested configuration properties are errors. The loader also checks semantic constraints,
including inheritance cycles, aliases, tag-scoped rules, and duplicate provider IDs; passing
schema validation alone doesn't guarantee a valid project configuration.

The `cssDocSchema` export from `@cssdoc/config` validates configuration, not published model
snapshots. Use the [model schema](./model-format#json-schema) for those snapshots.

See the [configuration reference](/reference/project/config) for field descriptions, defaults,
inheritance, and reset behavior, or [Configure cssdoc](/guide/setup/config) for setup instructions.

## JSON Schema

[Download schema](https://cssdoc.dev/schemas/1.0.0/cssdoc.schema.json)

The draft-07 JSON Schema below describes configuration accepted by cssdoc 1.0.0.
Use its download URL as the `$schema` value for editor validation pinned to that release.

<<< @/releases/1.0.0/snapshot/cssdoc.schema.json{json}
