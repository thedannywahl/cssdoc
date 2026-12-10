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

```json [model.schema.json]
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$ref": "#/definitions/intersection",
  "title": "cssdoc model",
  "description": "A versioned @cssdoc/core documentation model snapshot: one entry per documented CSS record.",
  "$id": "https://cssdoc.dev/schemas/1.0/model.schema.json",
  "definitions": {
    "intersection": {
      "type": "object",
      "properties": {
        "entries": {
          "$ref": "#/definitions/intersection2"
        },
        "modelSchemaVersion": {
          "type": "string",
          "const": "1.0.0"
        }
      },
      "required": [
        "entries",
        "modelSchemaVersion"
      ],
      "additionalProperties": false
    },
    "intersection2": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection3"
      }
    },
    "intersection3": {
      "type": "object",
      "properties": {
        "animations": {
          "$ref": "#/definitions/intersection4"
        },
        "annotations": {
          "$ref": "#/definitions/intersection7"
        },
        "className": {
          "type": "string"
        },
        "conditions": {
          "$ref": "#/definitions/intersection10"
        },
        "cssPropertiesConsumed": {
          "$ref": "#/definitions/intersection4"
        },
        "cssPropertiesDeclared": {
          "$ref": "#/definitions/intersection12"
        },
        "decorators": {
          "$ref": "#/definitions/intersection14"
        },
        "examples": {
          "$ref": "#/definitions/intersection15"
        },
        "functions": {
          "$ref": "#/definitions/intersection31"
        },
        "kind": {
          "$ref": "#/definitions/union10"
        },
        "layers": {
          "$ref": "#/definitions/intersection4"
        },
        "modifiers": {
          "$ref": "#/definitions/intersection34"
        },
        "name": {
          "type": "string"
        },
        "parts": {
          "$ref": "#/definitions/intersection43"
        },
        "pseudoElements": {
          "$ref": "#/definitions/intersection4"
        },
        "refs": {
          "$ref": "#/definitions/intersection45"
        },
        "related": {
          "$ref": "#/definitions/intersection47"
        },
        "scopes": {
          "$ref": "#/definitions/intersection49"
        },
        "shadowParts": {
          "$ref": "#/definitions/intersection43"
        },
        "slots": {
          "$ref": "#/definitions/intersection4"
        },
        "states": {
          "$ref": "#/definitions/intersection51"
        },
        "todos": {
          "$ref": "#/definitions/intersection33"
        },
        "tokenProse": {
          "$ref": "#/definitions/intersection53"
        },
        "customBlocks": {
          "$ref": "#/definitions/intersection55"
        },
        "deprecated": {
          "type": "string"
        },
        "deprecatedReplacement": {
          "type": "string"
        },
        "elements": {
          "$ref": "#/definitions/intersection56"
        },
        "extends": {
          "type": "string"
        },
        "global": {
          "type": "boolean"
        },
        "group": {
          "type": "string"
        },
        "inheritance": {
          "$ref": "#/definitions/intersection61"
        },
        "inheritedFields": {
          "$ref": "#/definitions/intersection62"
        },
        "inheritedFrom": {
          "$ref": "#/definitions/intersection17"
        },
        "memberDeclarations": {
          "$ref": "#/definitions/intersection63"
        },
        "memberOf": {
          "$ref": "#/definitions/intersection65"
        },
        "memberOfDeclarations": {
          "$ref": "#/definitions/intersection66"
        },
        "memberOfInvalid": {
          "type": "boolean"
        },
        "members": {
          "$ref": "#/definitions/intersection33"
        },
        "membership": {
          "$ref": "#/definitions/union16"
        },
        "privateFields": {
          "$ref": "#/definitions/intersection70"
        },
        "prose": {
          "$ref": "#/definitions/intersection71"
        },
        "releaseStage": {
          "type": "string"
        },
        "remarks": {
          "type": "string"
        },
        "since": {
          "type": "string"
        },
        "source": {
          "$ref": "#/definitions/intersection72"
        },
        "structure": {
          "$ref": "#/definitions/intersection73"
        },
        "structureDescription": {
          "type": "string"
        },
        "structureVariants": {
          "$ref": "#/definitions/intersection77"
        },
        "summary": {
          "type": "string"
        },
        "visibility": {
          "$ref": "#/definitions/union19"
        }
      },
      "required": [
        "animations",
        "annotations",
        "className",
        "conditions",
        "cssPropertiesConsumed",
        "cssPropertiesDeclared",
        "decorators",
        "examples",
        "functions",
        "kind",
        "layers",
        "modifiers",
        "name",
        "parts",
        "pseudoElements",
        "refs",
        "related",
        "scopes",
        "shadowParts",
        "slots",
        "states",
        "todos",
        "tokenProse"
      ],
      "additionalProperties": false
    },
    "intersection4": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection5"
      }
    },
    "intersection5": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "intersection6": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "file": {
          "type": "string"
        },
        "private": {
          "type": "boolean"
        },
        "providerId": {
          "type": "string"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "intersection7": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection8"
      }
    },
    "intersection8": {
      "type": "object",
      "properties": {
        "ref": {
          "$ref": "#/definitions/union"
        },
        "text": {
          "type": "string"
        },
        "private": {
          "type": "boolean"
        }
      },
      "required": [
        "ref",
        "text"
      ],
      "additionalProperties": false
    },
    "union": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "$ref": "#/definitions/intersection9"
        }
      ]
    },
    "intersection9": {
      "type": "number"
    },
    "intersection10": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection11"
      }
    },
    "intersection11": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string"
        },
        "type": {
          "$ref": "#/definitions/union2"
        },
        "containerName": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        }
      },
      "required": [
        "query",
        "type"
      ],
      "additionalProperties": false
    },
    "union2": {
      "type": "string",
      "enum": [
        "container",
        "media",
        "supports"
      ]
    },
    "intersection12": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection13"
      }
    },
    "intersection13": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        },
        "inherits": {
          "type": "boolean"
        },
        "inheritsSource": {
          "$ref": "#/definitions/union3"
        },
        "initialValue": {
          "type": "string"
        },
        "initialValueSource": {
          "$ref": "#/definitions/union3"
        },
        "syntax": {
          "type": "string"
        },
        "syntaxSource": {
          "$ref": "#/definitions/union3"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "union3": {
      "type": "string",
      "enum": [
        "authored",
        "css"
      ]
    },
    "intersection14": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/union4"
      }
    },
    "union4": {
      "type": "string",
      "enum": [
        "frozen",
        "preventExtensions",
        "readonly",
        "sealed"
      ]
    },
    "intersection15": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection16"
      }
    },
    "intersection16": {
      "type": "object",
      "properties": {
        "text": {
          "type": "string"
        },
        "inheritedFrom": {
          "$ref": "#/definitions/intersection17"
        },
        "labels": {
          "$ref": "#/definitions/intersection18"
        },
        "private": {
          "type": "boolean"
        },
        "prose": {
          "$ref": "#/definitions/intersection20"
        }
      },
      "required": [
        "text"
      ],
      "additionalProperties": false
    },
    "intersection17": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "file": {
          "type": "string"
        },
        "providerId": {
          "type": "string"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "intersection18": {
      "type": "array",
      "minItems": 1,
      "items": {
        "$ref": "#/definitions/intersection19"
      },
      "uniqueItems": true
    },
    "intersection19": {
      "type": "string",
      "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$"
    },
    "intersection20": {
      "type": "object",
      "properties": {
        "header": {
          "type": "string"
        },
        "mode": {
          "$ref": "#/definitions/union5"
        },
        "span": {
          "$ref": "#/definitions/intersection21"
        },
        "tag": {
          "type": "string"
        },
        "text": {
          "type": "string"
        },
        "enabled": {
          "type": "boolean"
        },
        "field": {
          "$ref": "#/definitions/union6"
        },
        "inheritedFrom": {
          "$ref": "#/definitions/intersection17"
        },
        "links": {
          "$ref": "#/definitions/intersection23"
        },
        "private": {
          "type": "boolean"
        },
        "remarkKind": {
          "type": "string"
        }
      },
      "required": [
        "header",
        "mode",
        "span",
        "tag",
        "text"
      ],
      "additionalProperties": false
    },
    "union5": {
      "type": "string",
      "enum": [
        "markdown",
        "plain"
      ]
    },
    "intersection21": {
      "type": "object",
      "properties": {
        "end": {
          "$ref": "#/definitions/intersection22"
        },
        "start": {
          "$ref": "#/definitions/intersection22"
        }
      },
      "required": [
        "end",
        "start"
      ],
      "additionalProperties": false
    },
    "intersection22": {
      "type": "integer",
      "minimum": 0
    },
    "union6": {
      "type": "string",
      "enum": [
        "remarks",
        "summary"
      ]
    },
    "intersection23": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection24"
      }
    },
    "intersection24": {
      "type": "object",
      "properties": {
        "end": {
          "$ref": "#/definitions/intersection22"
        },
        "label": {
          "type": "string"
        },
        "start": {
          "$ref": "#/definitions/intersection22"
        },
        "status": {
          "$ref": "#/definitions/union7"
        },
        "target": {
          "$ref": "#/definitions/union8"
        }
      },
      "required": [
        "end",
        "label",
        "start",
        "status",
        "target"
      ],
      "additionalProperties": false
    },
    "union7": {
      "type": "string",
      "enum": [
        "ambiguous",
        "missing",
        "resolved",
        "unavailable"
      ]
    },
    "union8": {
      "anyOf": [
        {
          "$ref": "#/definitions/intersection25"
        },
        {
          "$ref": "#/definitions/intersection30"
        }
      ]
    },
    "intersection25": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "scope": {
          "$ref": "#/definitions/union9"
        },
        "kind": {
          "$ref": "#/definitions/union10"
        },
        "member": {
          "$ref": "#/definitions/intersection29"
        }
      },
      "required": [
        "name",
        "scope"
      ],
      "additionalProperties": false
    },
    "union9": {
      "oneOf": [
        {
          "$ref": "#/definitions/intersection26"
        },
        {
          "$ref": "#/definitions/intersection27"
        },
        {
          "$ref": "#/definitions/intersection28"
        }
      ]
    },
    "intersection26": {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "provider"
        },
        "providerId": {
          "type": "string"
        },
        "sourceKey": {
          "type": "string"
        }
      },
      "required": [
        "kind",
        "providerId"
      ],
      "additionalProperties": false
    },
    "intersection27": {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "source"
        },
        "sourceKey": {
          "type": "string"
        }
      },
      "required": [
        "kind",
        "sourceKey"
      ],
      "additionalProperties": false
    },
    "intersection28": {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "workspace"
        }
      },
      "required": [
        "kind"
      ],
      "additionalProperties": false
    },
    "union10": {
      "type": "string",
      "enum": [
        "component",
        "declaration",
        "utility"
      ]
    },
    "intersection29": {
      "type": "object",
      "properties": {
        "kind": {
          "$ref": "#/definitions/union11"
        },
        "subject": {
          "type": "string"
        }
      },
      "required": [
        "kind",
        "subject"
      ],
      "additionalProperties": false
    },
    "union11": {
      "type": "string",
      "enum": [
        "container",
        "csspart",
        "function",
        "keyframes",
        "layer",
        "media",
        "modifier",
        "part",
        "property",
        "pseudo-element",
        "scope",
        "slot",
        "state",
        "supports",
        "token",
        "wrapper"
      ]
    },
    "intersection30": {
      "type": "object",
      "properties": {
        "url": {
          "type": "string"
        }
      },
      "required": [
        "url"
      ],
      "additionalProperties": false
    },
    "intersection31": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection32"
      }
    },
    "intersection32": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "parameters": {
          "$ref": "#/definitions/intersection33"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        },
        "result": {
          "type": "string"
        }
      },
      "required": [
        "name",
        "parameters"
      ],
      "additionalProperties": false
    },
    "intersection33": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "intersection34": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection35"
      }
    },
    "intersection35": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "prop": {
          "type": "string"
        },
        "affects": {
          "$ref": "#/definitions/intersection36"
        },
        "alias": {
          "$ref": "#/definitions/intersection38"
        },
        "deprecated": {
          "$ref": "#/definitions/intersection39"
        },
        "description": {
          "type": "string"
        },
        "global": {
          "type": "boolean"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        },
        "interaction": {
          "type": "boolean"
        },
        "pattern": {
          "type": "boolean"
        },
        "selector": {
          "type": "string"
        },
        "value": {
          "type": "string"
        }
      },
      "required": [
        "name",
        "prop"
      ],
      "additionalProperties": false
    },
    "intersection36": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection37"
      }
    },
    "intersection37": {
      "type": "object",
      "properties": {
        "target": {
          "type": "string"
        },
        "description": {
          "type": "string"
        }
      },
      "required": [
        "target"
      ],
      "additionalProperties": false
    },
    "intersection38": {
      "type": "object",
      "properties": {
        "canonical": {
          "type": "string"
        },
        "canonicalSource": {
          "$ref": "#/definitions/union3"
        },
        "note": {
          "type": "string"
        },
        "target": {
          "type": "string"
        }
      },
      "additionalProperties": false
    },
    "intersection39": {
      "type": "object",
      "properties": {
        "authoredTarget": {
          "type": "string"
        },
        "canonical": {
          "type": "string"
        },
        "canonicalSource": {
          "$ref": "#/definitions/union3"
        },
        "note": {
          "type": "string"
        },
        "target": {
          "type": "string"
        },
        "targetSpan": {
          "$ref": "#/definitions/intersection40"
        }
      },
      "additionalProperties": false
    },
    "intersection40": {
      "type": "object",
      "properties": {
        "end": {
          "$ref": "#/definitions/intersection41"
        },
        "start": {
          "$ref": "#/definitions/intersection41"
        }
      },
      "required": [
        "end",
        "start"
      ],
      "additionalProperties": false
    },
    "intersection41": {
      "type": "object",
      "properties": {
        "column": {
          "$ref": "#/definitions/intersection42"
        },
        "line": {
          "$ref": "#/definitions/intersection42"
        }
      },
      "required": [
        "column",
        "line"
      ],
      "additionalProperties": false
    },
    "intersection42": {
      "type": "integer",
      "minimum": 1
    },
    "intersection43": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection44"
      }
    },
    "intersection44": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        },
        "modifiers": {
          "$ref": "#/definitions/intersection34"
        },
        "selector": {
          "type": "string"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "intersection45": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/union12"
      }
    },
    "union12": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "$ref": "#/definitions/intersection9"
        },
        {
          "$ref": "#/definitions/intersection46"
        }
      ]
    },
    "intersection46": {
      "type": "object",
      "properties": {
        "ref": {
          "$ref": "#/definitions/union"
        },
        "attachment": {
          "$ref": "#/definitions/union13"
        },
        "private": {
          "type": "boolean"
        },
        "text": {
          "type": "string"
        }
      },
      "required": [
        "ref"
      ],
      "additionalProperties": false
    },
    "union13": {
      "type": "string",
      "enum": [
        "css",
        "record"
      ]
    },
    "intersection47": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection48"
      }
    },
    "intersection48": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedFrom": {
          "$ref": "#/definitions/intersection17"
        },
        "private": {
          "type": "boolean"
        }
      },
      "required": [
        "name"
      ],
      "additionalProperties": false
    },
    "intersection49": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection50"
      }
    },
    "intersection50": {
      "type": "object",
      "properties": {
        "prelude": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        }
      },
      "required": [
        "prelude"
      ],
      "additionalProperties": false
    },
    "intersection51": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection52"
      }
    },
    "intersection52": {
      "type": "object",
      "properties": {
        "kind": {
          "$ref": "#/definitions/union14"
        },
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "inheritedDescription": {
          "$ref": "#/definitions/intersection6"
        },
        "selector": {
          "type": "string"
        }
      },
      "required": [
        "kind",
        "name"
      ],
      "additionalProperties": false
    },
    "union14": {
      "type": "string",
      "enum": [
        "attribute",
        "class",
        "custom",
        "pseudo-class"
      ]
    },
    "intersection53": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection54"
      }
    },
    "intersection54": {
      "type": "object",
      "properties": {
        "text": {
          "type": "string"
        },
        "inheritedFrom": {
          "$ref": "#/definitions/intersection17"
        },
        "private": {
          "type": "boolean"
        }
      },
      "required": [
        "text"
      ],
      "additionalProperties": false
    },
    "intersection55": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/intersection33"
      }
    },
    "intersection56": {
      "type": "object",
      "properties": {
        "default": {
          "$ref": "#/definitions/intersection57"
        },
        "profiles": {
          "$ref": "#/definitions/intersection58"
        },
        "declarations": {
          "$ref": "#/definitions/intersection59"
        }
      },
      "required": [
        "default",
        "profiles"
      ],
      "additionalProperties": false
    },
    "intersection57": {
      "type": "object",
      "properties": {
        "allowed": {
          "$ref": "#/definitions/intersection33"
        },
        "any": {
          "type": "boolean"
        },
        "exclude": {
          "$ref": "#/definitions/intersection33"
        },
        "excludedGroups": {
          "$ref": "#/definitions/intersection33"
        },
        "groups": {
          "$ref": "#/definitions/intersection33"
        },
        "include": {
          "$ref": "#/definitions/intersection33"
        }
      },
      "required": [
        "allowed",
        "any",
        "exclude",
        "excludedGroups",
        "groups",
        "include"
      ],
      "additionalProperties": false
    },
    "intersection58": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/intersection57"
      }
    },
    "intersection59": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection60"
      }
    },
    "intersection60": {
      "type": "object",
      "properties": {
        "selection": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "profile": {
          "type": "string"
        }
      },
      "required": [
        "selection"
      ],
      "additionalProperties": false
    },
    "intersection61": {
      "type": "object",
      "properties": {
        "status": {
          "$ref": "#/definitions/union15"
        }
      },
      "required": [
        "status"
      ],
      "additionalProperties": false
    },
    "union15": {
      "type": "string",
      "enum": [
        "ambiguous",
        "cycle",
        "missing",
        "resolved",
        "unavailable"
      ]
    },
    "intersection62": {
      "type": "object",
      "properties": {
        "deprecated": {
          "$ref": "#/definitions/intersection17"
        },
        "remarks": {
          "$ref": "#/definitions/intersection17"
        },
        "structureDescription": {
          "$ref": "#/definitions/intersection17"
        },
        "summary": {
          "$ref": "#/definitions/intersection17"
        }
      },
      "additionalProperties": false
    },
    "intersection63": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection64"
      }
    },
    "intersection64": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        },
        "private": {
          "type": "boolean"
        }
      },
      "required": [
        "name",
        "private"
      ],
      "additionalProperties": false
    },
    "intersection65": {
      "type": "object",
      "properties": {
        "component": {
          "type": "string"
        },
        "private": {
          "type": "boolean"
        }
      },
      "required": [
        "component",
        "private"
      ],
      "additionalProperties": false
    },
    "intersection66": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection65"
      }
    },
    "union16": {
      "oneOf": [
        {
          "$ref": "#/definitions/intersection67"
        },
        {
          "$ref": "#/definitions/intersection69"
        }
      ]
    },
    "intersection67": {
      "type": "object",
      "properties": {
        "conflict": {
          "type": "boolean"
        },
        "implied": {
          "type": "boolean"
        },
        "missingReciprocity": {
          "type": "boolean"
        },
        "parent": {
          "$ref": "#/definitions/intersection68"
        },
        "reciprocal": {
          "type": "boolean"
        },
        "restricted": {
          "type": "boolean"
        },
        "restrictionMismatch": {
          "type": "boolean"
        },
        "status": {
          "type": "string",
          "const": "resolved"
        }
      },
      "required": [
        "conflict",
        "implied",
        "missingReciprocity",
        "parent",
        "reciprocal",
        "restricted",
        "restrictionMismatch",
        "status"
      ],
      "additionalProperties": false
    },
    "intersection68": {
      "type": "object",
      "properties": {
        "kind": {
          "$ref": "#/definitions/union10"
        },
        "name": {
          "type": "string"
        },
        "providerId": {
          "type": "string"
        },
        "sourceKey": {
          "type": "string"
        }
      },
      "required": [
        "kind",
        "name"
      ],
      "additionalProperties": false
    },
    "intersection69": {
      "type": "object",
      "properties": {
        "reason": {
          "$ref": "#/definitions/union17"
        },
        "status": {
          "type": "string",
          "const": "unresolved"
        }
      },
      "required": [
        "reason",
        "status"
      ],
      "additionalProperties": false
    },
    "union17": {
      "type": "string",
      "enum": [
        "conflict",
        "incomplete",
        "invalid"
      ]
    },
    "intersection70": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/union18"
      }
    },
    "union18": {
      "type": "string",
      "enum": [
        "deprecated",
        "remarks",
        "structureDescription",
        "summary"
      ]
    },
    "intersection71": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/intersection20"
      }
    },
    "intersection72": {
      "type": "object",
      "properties": {
        "column": {
          "$ref": "#/definitions/intersection9"
        },
        "file": {
          "type": "string"
        },
        "line": {
          "$ref": "#/definitions/intersection9"
        }
      },
      "additionalProperties": false
    },
    "intersection73": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/StructureNode"
      }
    },
    "StructureNode": {
      "type": "object",
      "properties": {
        "children": {
          "$ref": "#/definitions/intersection74"
        },
        "selector": {
          "type": "string"
        },
        "cardinality": {
          "$ref": "#/definitions/intersection75"
        },
        "colocated": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "scope": {
          "type": "string"
        },
        "variants": {
          "$ref": "#/definitions/intersection76"
        }
      },
      "required": [
        "children",
        "selector"
      ],
      "additionalProperties": false
    },
    "intersection74": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/StructureNode"
      }
    },
    "intersection75": {
      "type": "string",
      "pattern": "^(?:optional|many|one-or-more|max-\\d+|one-or-more-max-\\d+)$"
    },
    "intersection76": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/StructureVariant"
      }
    },
    "StructureVariant": {
      "type": "object",
      "properties": {
        "nodes": {
          "$ref": "#/definitions/intersection74"
        },
        "name": {
          "type": "string"
        }
      },
      "required": [
        "nodes"
      ],
      "additionalProperties": false
    },
    "intersection77": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/StructureVariant"
      }
    },
    "union19": {
      "type": "string",
      "enum": [
        "internal",
        "public"
      ]
    }
  }
}
```
