---
aside: false
---

# Published model format

cssdoc has several independent version numbers. Don't substitute a package version for a schema
revision or put an index manifest into a provider model slot.

| Version              | Current value | Meaning                                        |
| -------------------- | ------------- | ---------------------------------------------- |
| npm packages         | 1.0           | Installed implementation release line          |
| `configVersion`      | `1`           | Authored project configuration format          |
| `modelSchemaVersion` | `1.0.0`       | Current serialized documentation model         |
| `reportVersion`      | `1`           | Persisted migration report format              |
| JSON Schema draft    | draft-07      | Schema notation, independent of cssdoc formats |

## Snapshot envelope

A published model is an object with `modelSchemaVersion` and an `entries` array. Whole-model output
and per-record JSON use this same envelope; per-record files contain exactly one entry. The JSON
emitter's optional `index.json` is a separate list of name/kind/class/summary/path rows whose paths
are relative to that index. It isn't itself a provider model.

The loader accepts explicitly supported revisions and validates entries. Regenerate unsupported
preview, legacy, or unversioned files with the current producer. Stable `1.0.0` is the published
model contract.

## Authoring and public views

Parsing/project loading retains authored private content, provenance, unresolved claims, and
structured prose. `prose` carries remark kinds, source spans, modes, links, and inheritance origins.
Examples are objects with text and optional labels/privacy/prose/origin. Property registrations use
`initialValue` plus descriptor provenance. Membership separates authored declarations from resolved
outcomes. Removed `usage`, `accessibility`, `privateRemarks`, `see`, `compat`, `demo`, and
`defaultValue` fields must not be recreated by consumers.

Public emitters omit internal records and private prose by default and project private references.
Pass the original resolved project for cross-file/provider projection. A severity override doesn't
alter the model or projection. `includeInternal` selects internal records; `includePrivate` controls
private authoring content. These switches have different purposes.

## Schema entry points

| Import                                          | Purpose                                                 |
| ----------------------------------------------- | ------------------------------------------------------- |
| `cssDocSchema` from `@cssdoc/config`            | Validate project configuration                          |
| `cssDocSchema` from core/lite or `@cssdoc/json` | Static schema for a published snapshot                  |
| `cssDocEntrySchema` from core/lite or JSON      | Static schema for one entry                             |
| `@cssdoc/core/schema`                           | Runtime model validators and schema definitions         |
| `toJson` from core/lite                         | Serialize an entry array into the versioned envelope    |
| `@cssdoc/index` manifest                        | Separate query-index snapshot with its own `version: 1` |

Alias same-named schema imports when using both configuration and model schemas in a script.
`toJson` alone isn't a substitute for source-aware project projection. See
[JSON and other outputs](/reference/project/outputs) and
[the generated runtime schema API](/api/packages/@cssdoc/core/schema/).

Model validation errors are ArkType 3 `ArkErrors` objects. Read individual errors from `issues`
and their descriptions from `message`; the former array-like API and `problem` field aren't available.

## JSON Schema

[Download schema](https://cssdoc.dev/schemas/1.0.0/model.schema.json)

The draft-07 JSON Schema below validates published model snapshots from cssdoc 1.0.0, including
the versioned envelope and its entries.

<<< @/releases/1.0.0/snapshot/model.schema.json{json}
