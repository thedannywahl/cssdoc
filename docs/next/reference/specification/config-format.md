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

## Ignore file format

`.cssdocignore` is plain text, not JSON. Its lines use Git ignore syntax, including comments,
negation, and directory patterns. Patterns are relative to the effective configuration directory.
The [sources reference](/reference/project/sources-and-providers#discovery-and-source-identity)
defines when the rules apply.

The [ignore text schema](https://cssdoc.dev/schemas/next/cssdocignore.schema.json) is a draft-07
JSON Schema for the file's decoded string value. It checks the value's type only; JSON Schema
doesn't parse the raw file or validate its individual patterns. Load the text first when using a
JSON Schema validator. The schema is also distributed as
`@cssdoc/config/cssdocignore.schema.json`.

## JSON Schema

[Download schema](https://cssdoc.dev/schemas/next/cssdoc.schema.json)

The draft-07 JSON Schema below describes accepted configuration.
Use its download URL as the `$schema` value for editor validation.

<<< @/../packages/config/cssdoc.schema.json{text}
