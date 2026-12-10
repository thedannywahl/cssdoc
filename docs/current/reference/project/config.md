# Configuration

`cssdoc.json` and `cssdoc.jsonc` configure a project. Both accept JSONC comments and trailing commas.
Every layer must declare `"configVersion": 1`. Unknown top-level and nested properties are errors.
Start with [Configure cssdoc](/guide/setup/config); use the tables below to find the complete rules.

## Field index

| Field                 | Accepted value / default                      | Details                                                                          |
| --------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| `$schema`             | Editor schema URL                             | [Editor validation](#editor-validation)                                          |
| `configVersion`       | Required `1`                                  | Each inherited file is checked independently                                     |
| `extends`             | Array of local paths/package specifiers       | [Inheritance](#inheritance)                                                      |
| `sources`             | String array, null; default CSS discovery     | [Sources](#sources)                                                              |
| `noStandardTags`      | Boolean/null; false                           | [Parsing configuration](/reference/project/config-parsing#tags)                  |
| `tagDefinitions`      | Custom tag definitions                        | [Parsing configuration](/reference/project/config-parsing#tagdefinitions)        |
| `supportForTags`      | Tag → boolean/null; map can be null           | [Parsing configuration](/reference/project/config-parsing#supportfortags)        |
| `stages`              | Ordered add/remove arrays                     | [Stages](/reference/project/config-parsing#stages)                               |
| `modifierConvention`  | bem/rscss/bare/object/null; bem               | [Conventions](/reference/project/config-parsing#modifierconvention)              |
| `inlineComments`      | append/prepend/replace/ignore/null; append    | [Member comments](/reference/project/config-parsing#inlinecomments)              |
| `prose`               | Global/tag/kind mode overrides or null        | [Prose](/reference/project/config-parsing#prose)                                 |
| `remarks`             | Kind enablement and visibility or null        | [Remark kinds](/reference/project/config-parsing#remarks)                        |
| `inheritance`         | Field/kind policies or null                   | [Prose inheritance](/reference/project/config-parsing#documentation-inheritance) |
| `membership`          | Conflict/reciprocity policy or null           | [Membership](/reference/project/config-parsing#membership)                       |
| `globalPrecedence`    | base/global/null; base                        | [Global precedence](/reference/project/config-parsing#globalprecedence)          |
| `providers`           | Source/model provider array                   | [Providers](#providers)                                                          |
| `rules`               | Rule → off/warn/error/null; map can be null   | [Lint configuration](/reference/project/config-lint#rules)                       |
| `ruleSeveritiesByTag` | Tag → rule severity map/resets                | [Tag scopes](/reference/project/config-lint#ruleseveritiesbytag)                 |
| `overrides`           | File-glob policy array/null                   | [Overrides](/reference/project/config-lint#overrides)                            |
| `ruleOptions`         | Rule behavior families/null                   | [Rule options](/reference/project/config-lint#ruleoptions)                       |
| `naming`              | Component/part naming policies/null           | [Naming](/reference/project/config-lint#naming)                                  |
| `render`              | Presentation/destination/filter defaults/null | [Render configuration](/reference/project/config-render)                         |

## Editor validation

Use `https://cssdoc.dev/schemas/1.0/cssdoc.schema.json` for the preview. The schema describes
configuration, not the published model. Schema validation catches shape errors; the loader also
checks semantic constraints, such as aliases, tag-scoped rules, and duplicate provider IDs.

## Sources

Globs resolve from the config that declares them. A list replaces an inherited list; `[]` selects
no sources, and `null` restores discovery. Omission inherits. Default discovery includes CSS and
skips hidden, dependency, build, and nested-project directories. Select Vue/JS/Markdown files
explicitly. See [sources and providers](/reference/project/sources-and-providers).

The nearest config governs a file. `CssDocConfigFile.loadForFolder` returns a `fileNotFound` instance
when none exists; invalid configs expose errors through `getErrorSummary()`. A cached
`createConfigLoader` refreshes when files/inherited layers change and rejects invalid configs.
CLI/linter hosts stop on invalid configs or unavailable providers. Editors report errors and can
retain partial context; results aren't a substitute for a clean project check.

## Inheritance

`extends` entries resolve from the declaring file; files/package exports must exist. Parents apply
in order before the current layer. Shared ancestors in a diamond apply once. Missing layers and
cycles are errors. Providers are local to their config and aren't inherited.

| Authored value        | Effective behavior                                                         |
| --------------------- | -------------------------------------------------------------------------- |
| Omitted               | Preserve the inherited explicit value                                      |
| `null` where accepted | Clear an inherited explicit value; apply the appropriate default afterward |
| Empty object          | Keep inherited fields unless that setting specifies otherwise              |
| List                  | Replace the inherited list, except override blocks                         |
| Empty list            | Select no items, except `overrides: []` retains inherited blocks           |
| `overrides: null`     | Clear inherited overrides                                                  |

Rules, naming, prose/kind policies, and render maps merge by field. Each layer's matching file
overrides apply after that layer's general policy; later layers apply afterward. Defaults apply
after authored merges, so an inherited default doesn't mask a later reset. A tag-specific severity
wins over general severity within its layer; later matching layers still take precedence.

## Providers

Each provider has `path`, optional `id`, `baseHref`, and `prefix` (`from`, optional `to`/`isRegExp`).
Use explicit unique IDs for provider-qualified references. Read the full
[source/provider contract](/reference/project/sources-and-providers) for source keys, errors, globs,
prefix rewriting, supported model revisions, and completeness.

## Complete JSON Schema

```json [cssdoc.schema.json]
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://cssdoc.dev/schemas/1.0/cssdoc.schema.json",
  "title": "cssdoc.json",
  "description": "Configuration for cssdoc: custom tags, lint rules, and markdown render options.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "configVersion"
  ],
  "properties": {
    "$schema": {
      "type": "string"
    },
    "configVersion": {
      "description": "The cssdoc configuration format version.",
      "type": "integer",
      "const": 1
    },
    "extends": {
      "description": "Paths to other cssdoc.json files (or packages) to inherit tag definitions from.",
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "sources": {
      "description": "Project source globs relative to the governing config directory. Later lists replace inherited lists; null restores default CSS discovery.",
      "type": [
        "array",
        "null"
      ],
      "items": {
        "type": "string",
        "minLength": 1
      }
    },
    "noStandardTags": {
      "description": "Disable every built-in standard tag; only tagDefinitions remain supported. Null resets to the default, with standard tags enabled.",
      "type": [
        "boolean",
        "null"
      ]
    },
    "tagDefinitions": {
      "description": "Custom tags to register.",
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "tagName",
          "syntaxKind"
        ],
        "properties": {
          "tagName": {
            "type": "string",
            "pattern": "^@?[a-zA-Z][a-zA-Z0-9-]*$"
          },
          "syntaxKind": {
            "enum": [
              "record",
              "block",
              "modifier",
              "inline"
            ]
          },
          "allowMultiple": {
            "type": "boolean"
          },
          "recordKind": {
            "enum": [
              "component",
              "utility",
              "declaration"
            ]
          },
          "aliasFor": {
            "type": "string"
          },
          "metadata": {
            "description": "Header-metadata grammar for a custom inline tag; prose use is unchanged.",
            "type": "object",
            "additionalProperties": false,
            "required": [
              "parents",
              "argument"
            ],
            "properties": {
              "parents": {
                "type": "array",
                "minItems": 1,
                "uniqueItems": true,
                "items": {
                  "type": "string",
                  "pattern": "^@?[a-zA-Z][a-zA-Z0-9-]*$"
                }
              },
              "argument": {
                "enum": [
                  "none",
                  "optional",
                  "required"
                ]
              }
            }
          }
        }
      }
    },
    "supportForTags": {
      "description": "Enable or disable specific tags by name; null clears inherited support overrides, and null entries reset that tag to its default.",
      "type": [
        "object",
        "null"
      ],
      "additionalProperties": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "stages": {
      "description": "Add or remove release-stage names in this config layer.",
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "add": {
          "type": "array",
          "uniqueItems": true,
          "items": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
          }
        },
        "remove": {
          "type": "array",
          "uniqueItems": true,
          "items": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
          }
        }
      }
    },
    "modifierConvention": {
      "description": "How modifier classes are spelled: a preset name (bem, rscss, bare) or a custom convention.",
      "oneOf": [
        {
          "type": "null"
        },
        {
          "enum": [
            "bem",
            "rscss",
            "bare"
          ]
        },
        {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "structure",
            "separator"
          ],
          "properties": {
            "structure": {
              "enum": [
                "chained",
                "suffix",
                "attribute"
              ]
            },
            "separator": {
              "oneOf": [
                {
                  "type": "string"
                },
                {
                  "type": "array",
                  "items": {
                    "type": "string"
                  }
                }
              ]
            },
            "elementSeparator": {
              "description": "BEM-style element delimiter (e.g. \"__\"); matched classes become parts.",
              "oneOf": [
                {
                  "type": "string"
                },
                {
                  "type": "array",
                  "items": {
                    "type": "string"
                  }
                }
              ]
            },
            "statePrefixes": {
              "description": "Class prefixes that mark a state (e.g. [\"is-\",\"has-\"]).",
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "statePseudoClasses": {
              "description": "Native pseudo-classes (without the colon) recognized as states, e.g. [\"disabled\",\"checked\"]. Overrides the built-in default set.",
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "pseudoElements": {
              "description": "Native pseudo-elements (without the ::) to document, e.g. [\"before\",\"after\"]. Overrides the built-in default set.",
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "propValue": {
              "type": "boolean"
            },
            "propValueSeparator": {
              "type": "string"
            }
          }
        }
      ]
    },
    "inlineComments": {
      "description": "How a /* … */ comment on a member's rule combines with its tag prose: append (default), prepend, replace, or ignore.",
      "enum": [
        "append",
        "prepend",
        "replace",
        "ignore",
        null
      ]
    },
    "providers": {
      "description": "Upstream cssdoc providers this config consumes, so their components resolve in this scope's lint/hover/docs. Each points at a provider's model.json or a source stylesheet.",
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "path"
        ],
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$",
            "description": "Consumer-side identity used by provider-qualified references."
          },
          "path": {
            "type": "string",
            "description": "Path to the provider's model.json or a source stylesheet — relative (starts with .) or a package specifier."
          },
          "baseHref": {
            "type": "string",
            "description": "URL prefix for links to the provider's rendered doc pages."
          },
          "prefix": {
            "type": "object",
            "additionalProperties": false,
            "required": [
              "from"
            ],
            "description": "Rewrite the provider's base-class prefix before merging its records (e.g. a published `vendor-` consumed under a different spelling). `to` is used verbatim — no separator is added or assumed.",
            "properties": {
              "from": {
                "type": "string",
                "description": "The prefix as published, matched from the start of the class name — a literal string, or a regex source when isRegExp is true."
              },
              "to": {
                "type": "string",
                "description": "The literal replacement text (verbatim, no separator assumed). Omit or use \"\" to strip the prefix to a bare class."
              },
              "isRegExp": {
                "type": "boolean",
                "description": "Treat `from` as a regex source instead of a literal string."
              }
            }
          }
        }
      }
    },
    "prose": {
      "description": "Prose interpretation and scoped mode overrides.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "mode": {
              "enum": [
                "plain",
                "markdown",
                "auto",
                null
              ]
            },
            "tags": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": {
                    "enum": [
                      "plain",
                      "markdown",
                      "auto",
                      null
                    ]
                  }
                }
              ]
            },
            "remarkKinds": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": {
                    "enum": [
                      "plain",
                      "markdown",
                      "auto",
                      null
                    ]
                  }
                }
              ]
            }
          }
        }
      ]
    },
    "remarks": {
      "description": "Remark-kind enablement and output visibility policies.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "kinds": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "propertyNames": {
                    "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
                  },
                  "additionalProperties": {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "object",
                        "additionalProperties": false,
                        "properties": {
                          "enabled": {
                            "type": [
                              "boolean",
                              "null"
                            ]
                          },
                          "visibility": {
                            "enum": [
                              "public",
                              "private",
                              null
                            ]
                          }
                        }
                      }
                    ]
                  }
                }
              ]
            }
          }
        }
      ]
    },
    "membership": {
      "description": "Membership conflict and reciprocity policies; null resets inherited policies or fields to defaults.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "conflicts": {
              "enum": [
                "unresolved",
                "prefer-child",
                "prefer-unique-parent",
                null
              ]
            },
            "reciprocity": {
              "enum": [
                "infer",
                "require",
                null
              ]
            }
          }
        }
      ]
    },
    "inheritance": {
      "description": "Per-field and per-remark-kind prose inheritance overrides; null clears inherited overrides so field-specific defaults apply.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "fields": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": {
                    "enum": [
                      "fill",
                      "append",
                      "prepend",
                      "local-if-present",
                      "local-only",
                      null
                    ]
                  }
                }
              ]
            },
            "remarkKinds": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "propertyNames": {
                    "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
                  },
                  "additionalProperties": {
                    "enum": [
                      "append",
                      "prepend",
                      "local-if-present",
                      "local-only",
                      null
                    ]
                  }
                }
              ]
            }
          }
        }
      ]
    },
    "rules": {
      "description": "Per-rule severity overrides (off/warn/error); null clears inherited settings.",
      "type": [
        "object",
        "null"
      ],
      "additionalProperties": false,
      "properties": {
        "missing-summary": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A record lacks a summary in its header.",
          "markdownDescription": "A record lacks a summary in its header.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)"
        },
        "unknown-release-stage": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An @stage value isn't among the configured release stages.",
          "markdownDescription": "An `@stage` value isn't among the configured release stages.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)"
        },
        "component-name-case": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Component class names must match the configured naming convention.",
          "markdownDescription": "Component class names must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)"
        },
        "part-name-case": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Part name must match the configured naming convention.",
          "markdownDescription": "Part name must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)"
        },
        "unknown-element": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An @element name isn't a known element or a valid custom element name.",
          "markdownDescription": "An `@element` name isn't a known element or a valid custom element name.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)"
        },
        "obsolete-element": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An @element name is obsolete in the web platform.",
          "markdownDescription": "An `@element` name is obsolete in the web platform.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)"
        },
        "invalid-property-syntax": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A custom property's syntax descriptor isn't a valid registration syntax.",
          "markdownDescription": "A custom property's syntax descriptor isn't a valid registration syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)"
        },
        "deprecated-requires-canonical": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A deprecated modifier has neither a {@replacement} target nor a note.",
          "markdownDescription": "A deprecated modifier has neither a `{@replacement}` target nor a note.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)"
        },
        "duplicate-record-id": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Record identifier is duplicated within the same kind in this scope.",
          "markdownDescription": "Record identifier is duplicated within the same kind in this scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)"
        },
        "duplicate-record-id-cross-kind": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Records of different kinds share an ID.",
          "markdownDescription": "Records of different kinds share an ID.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)"
        },
        "structure-unknown-selector": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "@structure references a selector that isn't the component class or a documented member.",
          "markdownDescription": "`@structure` references a selector that isn't the component class or a documented member.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)"
        },
        "unknown-annotation-ref": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "@ref doesn't match an @annotation entry in the record.",
          "markdownDescription": "`@ref` doesn't match an `@annotation` entry in the record.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)"
        },
        "readonly-redefinition": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A @readonly or @frozen record redefines a property with incompatible values.",
          "markdownDescription": "A `@readonly` or `@frozen` record redefines a property with incompatible values.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)"
        },
        "sealed-reset-value": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A @sealed or @frozen record uses a disallowed reset keyword.",
          "markdownDescription": "A `@sealed` or `@frozen` record uses a disallowed reset keyword.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)"
        },
        "conflicting-global-modifier": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Component modifiers conflicting with global modifier definitions must be resolved.",
          "markdownDescription": "Component modifiers conflicting with global modifier definitions must be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)"
        },
        "invalid-default-value": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Custom property default value doesn't match declared syntax.",
          "markdownDescription": "Custom property default value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)"
        },
        "invalid-property-value": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Custom property value doesn't match declared syntax.",
          "markdownDescription": "Custom property value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)"
        },
        "invalid-fallback-value": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A var() fallback doesn't match the custom property's declared syntax.",
          "markdownDescription": "A `var()` fallback doesn't match the custom property's declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)"
        },
        "cssdoc-directive": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A cssdoc-expect-error directive matched no diagnostic on the next line.",
          "markdownDescription": "A `cssdoc-expect-error` directive matched no diagnostic on the next line.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)"
        },
        "malformed-tag-header": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A block-tag header is malformed or lacks a required argument.",
          "markdownDescription": "A block-tag header is malformed or lacks a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)"
        },
        "missing-prose-divider": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Prose is missing the required divider after a tag subject.",
          "markdownDescription": "Prose is missing the required divider after a tag subject.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)"
        },
        "duplicate-singleton-tag": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A tag that allows one occurrence appears more than once, including through an alias.",
          "markdownDescription": "A tag that allows one occurrence appears more than once, including through an alias.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)"
        },
        "duplicate-singleton-metadata": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Singleton metadata occurs more than once in its applicable scope.",
          "markdownDescription": "Singleton metadata occurs more than once in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)"
        },
        "invalid-surface-subject": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An AST-backed surface tag has a subject that doesn't match its required syntax.",
          "markdownDescription": "An AST-backed surface tag has a subject that doesn't match its required syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)"
        },
        "inheritance-cycle": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An annotation inheritance chain resolves back to an earlier annotation.",
          "markdownDescription": "An annotation inheritance chain resolves back to an earlier annotation.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)"
        },
        "conflicting-annotation-definition": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An annotation name has conflicting definitions in its applicable scope.",
          "markdownDescription": "An annotation name has conflicting definitions in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)"
        },
        "unknown-block-tag": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A block tag isn't recognized by the built-in or configured tag vocabulary.",
          "markdownDescription": "A block tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)"
        },
        "disabled-block-tag": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A recognized block tag is disabled by the effective configuration.",
          "markdownDescription": "A recognized block tag is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)"
        },
        "unknown-remark-kind": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A @remarks kind isn't recognized by the built-in or configured vocabulary.",
          "markdownDescription": "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)"
        },
        "disabled-remark-kind": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A recognized @remarks kind is disabled by the effective configuration.",
          "markdownDescription": "A recognized `@remarks` kind is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)"
        },
        "invalid-inline-tag": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An inline tag has invalid syntax or is missing a required argument.",
          "markdownDescription": "An inline tag has invalid syntax or is missing a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)"
        },
        "unknown-inline-tag": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
          "markdownDescription": "An inline tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)"
        },
        "empty-prose": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A prose tag has no description.",
          "markdownDescription": "A prose tag has no description.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)"
        },
        "unattached-prose": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Text appears before the first block tag.",
          "markdownDescription": "Text appears before the first block tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)"
        },
        "surface-not-found": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A valid authored surface subject has no matching AST-derived surface.",
          "markdownDescription": "A valid authored surface subject has no matching AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)"
        },
        "ambiguous-surface": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A valid authored surface subject matches more than one AST-derived surface.",
          "markdownDescription": "A valid authored surface subject matches more than one AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)"
        },
        "undocumented-surface": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An AST-derived surface lacks a corresponding documentation tag.",
          "markdownDescription": "An AST-derived surface lacks a corresponding documentation tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)"
        },
        "conflicting-token-description": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.",
          "markdownDescription": "Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)"
        },
        "property-descriptor-conflict": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An authored @property descriptor conflicts with its CSS @property registration.",
          "markdownDescription": "An authored `@property` descriptor conflicts with its CSS `@property` registration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)"
        },
        "reference-not-found": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A prose reference or relationship names a target that can't be resolved.",
          "markdownDescription": "A prose reference or relationship names a target that can't be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)"
        },
        "ambiguous-reference": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "An unqualified prose reference or relationship matches multiple record targets.",
          "markdownDescription": "An unqualified prose reference or relationship matches multiple record targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)"
        },
        "relationship-conflict": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Authored relationship tags specify conflicting targets.",
          "markdownDescription": "Authored relationship tags specify conflicting targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)"
        },
        "restriction-mismatch": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Parent-side and child-side membership declarations disagree about restriction.",
          "markdownDescription": "Parent-side and child-side membership declarations disagree about restriction.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)"
        },
        "modifier-guidance-mismatch": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Modifier guidance conflicts with the modifier's documented interaction or scope.",
          "markdownDescription": "Modifier guidance conflicts with the modifier's documented interaction or scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)"
        },
        "public-ref-to-private-annotation": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A public reference targets an annotation marked private.",
          "markdownDescription": "A public reference targets an annotation marked private.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)"
        },
        "unsafe-prose-link": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A prose link uses a URL scheme or form that isn't allowed.",
          "markdownDescription": "A prose link uses a URL scheme or form that isn't allowed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)"
        },
        "since-format": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A @since value doesn't match the configured version format.",
          "markdownDescription": "A `@since` value doesn't match the configured version format.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)"
        },
        "tag-order": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A tag, remark kind, or example label appears outside the configured order.",
          "markdownDescription": "A tag, remark kind, or example label appears outside the configured order.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)"
        },
        "missing-membership-reciprocity": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.",
          "markdownDescription": "A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)"
        },
        "record-deprecation-requires-replacement": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A deprecated record doesn't identify a replacement.",
          "markdownDescription": "A deprecated record doesn't identify a replacement.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)"
        },
        "markdown-unclosed-fence": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A fenced Markdown code block in prose isn't closed.",
          "markdownDescription": "A fenced Markdown code block in prose isn't closed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)"
        },
        "markdown-in-plain-prose": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Markdown syntax appears in prose configured to use plain-text rendering.",
          "markdownDescription": "Markdown syntax appears in prose configured to use plain-text rendering.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)"
        },
        "restricted-member-outside-structure": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A restricted member isn't included in its parent's @structure.",
          "markdownDescription": "A restricted member isn't included in its parent's `@structure`.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)"
        },
        "unknown-modifier": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Applied or referenced modifier isn't documented for the component.",
          "markdownDescription": "Applied or referenced modifier isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)"
        },
        "deprecated-modifier": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A consumer uses a deprecated modifier.",
          "markdownDescription": "A consumer uses a deprecated modifier.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)"
        },
        "disallowed-element": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A component is applied to an HTML element outside its @element allow-list.",
          "markdownDescription": "A component is applied to an HTML element outside its `@element` allow-list.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)"
        },
        "unknown-state": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Applied or referenced pseudo-class state isn't documented for the component.",
          "markdownDescription": "Applied or referenced pseudo-class state isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)"
        },
        "unknown-part": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "Applied or referenced part isn't documented for the component.",
          "markdownDescription": "Applied or referenced part isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)"
        },
        "unknown-custom-property": {
          "enum": [
            "off",
            "warn",
            "error",
            null
          ],
          "description": "A var() references a property in one of the project's propertyNamespaces that isn't documented.",
          "markdownDescription": "A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)"
        }
      }
    },
    "ruleSeveritiesByTag": {
      "type": [
        "object",
        "null"
      ],
      "propertyNames": {
        "pattern": "^@?[A-Za-z][A-Za-z0-9-]*$"
      },
      "additionalProperties": {
        "anyOf": [
          {
            "type": "null"
          },
          {
            "type": "object",
            "additionalProperties": false,
            "properties": {
              "missing-summary": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A record lacks a summary in its header.",
                "markdownDescription": "A record lacks a summary in its header.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)"
              },
              "unknown-release-stage": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @stage value isn't among the configured release stages.",
                "markdownDescription": "An `@stage` value isn't among the configured release stages.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)"
              },
              "component-name-case": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Component class names must match the configured naming convention.",
                "markdownDescription": "Component class names must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)"
              },
              "part-name-case": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Part name must match the configured naming convention.",
                "markdownDescription": "Part name must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)"
              },
              "unknown-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @element name isn't a known element or a valid custom element name.",
                "markdownDescription": "An `@element` name isn't a known element or a valid custom element name.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)"
              },
              "obsolete-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @element name is obsolete in the web platform.",
                "markdownDescription": "An `@element` name is obsolete in the web platform.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)"
              },
              "invalid-property-syntax": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A custom property's syntax descriptor isn't a valid registration syntax.",
                "markdownDescription": "A custom property's syntax descriptor isn't a valid registration syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)"
              },
              "deprecated-requires-canonical": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A deprecated modifier has neither a {@replacement} target nor a note.",
                "markdownDescription": "A deprecated modifier has neither a `{@replacement}` target nor a note.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)"
              },
              "duplicate-record-id": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Record identifier is duplicated within the same kind in this scope.",
                "markdownDescription": "Record identifier is duplicated within the same kind in this scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)"
              },
              "duplicate-record-id-cross-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Records of different kinds share an ID.",
                "markdownDescription": "Records of different kinds share an ID.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)"
              },
              "structure-unknown-selector": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "@structure references a selector that isn't the component class or a documented member.",
                "markdownDescription": "`@structure` references a selector that isn't the component class or a documented member.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)"
              },
              "unknown-annotation-ref": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "@ref doesn't match an @annotation entry in the record.",
                "markdownDescription": "`@ref` doesn't match an `@annotation` entry in the record.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)"
              },
              "readonly-redefinition": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @readonly or @frozen record redefines a property with incompatible values.",
                "markdownDescription": "A `@readonly` or `@frozen` record redefines a property with incompatible values.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)"
              },
              "sealed-reset-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @sealed or @frozen record uses a disallowed reset keyword.",
                "markdownDescription": "A `@sealed` or `@frozen` record uses a disallowed reset keyword.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)"
              },
              "conflicting-global-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Component modifiers conflicting with global modifier definitions must be resolved.",
                "markdownDescription": "Component modifiers conflicting with global modifier definitions must be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)"
              },
              "invalid-default-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Custom property default value doesn't match declared syntax.",
                "markdownDescription": "Custom property default value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)"
              },
              "invalid-property-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Custom property value doesn't match declared syntax.",
                "markdownDescription": "Custom property value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)"
              },
              "invalid-fallback-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A var() fallback doesn't match the custom property's declared syntax.",
                "markdownDescription": "A `var()` fallback doesn't match the custom property's declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)"
              },
              "cssdoc-directive": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A cssdoc-expect-error directive matched no diagnostic on the next line.",
                "markdownDescription": "A `cssdoc-expect-error` directive matched no diagnostic on the next line.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)"
              },
              "malformed-tag-header": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A block-tag header is malformed or lacks a required argument.",
                "markdownDescription": "A block-tag header is malformed or lacks a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)"
              },
              "missing-prose-divider": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Prose is missing the required divider after a tag subject.",
                "markdownDescription": "Prose is missing the required divider after a tag subject.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)"
              },
              "duplicate-singleton-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A tag that allows one occurrence appears more than once, including through an alias.",
                "markdownDescription": "A tag that allows one occurrence appears more than once, including through an alias.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)"
              },
              "duplicate-singleton-metadata": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Singleton metadata occurs more than once in its applicable scope.",
                "markdownDescription": "Singleton metadata occurs more than once in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)"
              },
              "invalid-surface-subject": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An AST-backed surface tag has a subject that doesn't match its required syntax.",
                "markdownDescription": "An AST-backed surface tag has a subject that doesn't match its required syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)"
              },
              "inheritance-cycle": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An annotation inheritance chain resolves back to an earlier annotation.",
                "markdownDescription": "An annotation inheritance chain resolves back to an earlier annotation.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)"
              },
              "conflicting-annotation-definition": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An annotation name has conflicting definitions in its applicable scope.",
                "markdownDescription": "An annotation name has conflicting definitions in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)"
              },
              "unknown-block-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A block tag isn't recognized by the built-in or configured tag vocabulary.",
                "markdownDescription": "A block tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)"
              },
              "disabled-block-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A recognized block tag is disabled by the effective configuration.",
                "markdownDescription": "A recognized block tag is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)"
              },
              "unknown-remark-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @remarks kind isn't recognized by the built-in or configured vocabulary.",
                "markdownDescription": "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)"
              },
              "disabled-remark-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A recognized @remarks kind is disabled by the effective configuration.",
                "markdownDescription": "A recognized `@remarks` kind is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)"
              },
              "invalid-inline-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An inline tag has invalid syntax or is missing a required argument.",
                "markdownDescription": "An inline tag has invalid syntax or is missing a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)"
              },
              "unknown-inline-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
                "markdownDescription": "An inline tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)"
              },
              "empty-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose tag has no description.",
                "markdownDescription": "A prose tag has no description.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)"
              },
              "unattached-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Text appears before the first block tag.",
                "markdownDescription": "Text appears before the first block tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)"
              },
              "surface-not-found": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A valid authored surface subject has no matching AST-derived surface.",
                "markdownDescription": "A valid authored surface subject has no matching AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)"
              },
              "ambiguous-surface": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A valid authored surface subject matches more than one AST-derived surface.",
                "markdownDescription": "A valid authored surface subject matches more than one AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)"
              },
              "undocumented-surface": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An AST-derived surface lacks a corresponding documentation tag.",
                "markdownDescription": "An AST-derived surface lacks a corresponding documentation tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)"
              },
              "conflicting-token-description": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.",
                "markdownDescription": "Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)"
              },
              "property-descriptor-conflict": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An authored @property descriptor conflicts with its CSS @property registration.",
                "markdownDescription": "An authored `@property` descriptor conflicts with its CSS `@property` registration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)"
              },
              "reference-not-found": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose reference or relationship names a target that can't be resolved.",
                "markdownDescription": "A prose reference or relationship names a target that can't be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)"
              },
              "ambiguous-reference": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An unqualified prose reference or relationship matches multiple record targets.",
                "markdownDescription": "An unqualified prose reference or relationship matches multiple record targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)"
              },
              "relationship-conflict": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Authored relationship tags specify conflicting targets.",
                "markdownDescription": "Authored relationship tags specify conflicting targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)"
              },
              "restriction-mismatch": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Parent-side and child-side membership declarations disagree about restriction.",
                "markdownDescription": "Parent-side and child-side membership declarations disagree about restriction.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)"
              },
              "modifier-guidance-mismatch": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Modifier guidance conflicts with the modifier's documented interaction or scope.",
                "markdownDescription": "Modifier guidance conflicts with the modifier's documented interaction or scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)"
              },
              "public-ref-to-private-annotation": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A public reference targets an annotation marked private.",
                "markdownDescription": "A public reference targets an annotation marked private.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)"
              },
              "unsafe-prose-link": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose link uses a URL scheme or form that isn't allowed.",
                "markdownDescription": "A prose link uses a URL scheme or form that isn't allowed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)"
              },
              "since-format": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @since value doesn't match the configured version format.",
                "markdownDescription": "A `@since` value doesn't match the configured version format.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)"
              },
              "tag-order": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A tag, remark kind, or example label appears outside the configured order.",
                "markdownDescription": "A tag, remark kind, or example label appears outside the configured order.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)"
              },
              "missing-membership-reciprocity": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.",
                "markdownDescription": "A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)"
              },
              "record-deprecation-requires-replacement": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A deprecated record doesn't identify a replacement.",
                "markdownDescription": "A deprecated record doesn't identify a replacement.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)"
              },
              "markdown-unclosed-fence": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A fenced Markdown code block in prose isn't closed.",
                "markdownDescription": "A fenced Markdown code block in prose isn't closed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)"
              },
              "markdown-in-plain-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Markdown syntax appears in prose configured to use plain-text rendering.",
                "markdownDescription": "Markdown syntax appears in prose configured to use plain-text rendering.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)"
              },
              "restricted-member-outside-structure": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A restricted member isn't included in its parent's @structure.",
                "markdownDescription": "A restricted member isn't included in its parent's `@structure`.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)"
              },
              "unknown-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced modifier isn't documented for the component.",
                "markdownDescription": "Applied or referenced modifier isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)"
              },
              "deprecated-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A consumer uses a deprecated modifier.",
                "markdownDescription": "A consumer uses a deprecated modifier.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)"
              },
              "disallowed-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A component is applied to an HTML element outside its @element allow-list.",
                "markdownDescription": "A component is applied to an HTML element outside its `@element` allow-list.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)"
              },
              "unknown-state": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced pseudo-class state isn't documented for the component.",
                "markdownDescription": "Applied or referenced pseudo-class state isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)"
              },
              "unknown-part": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced part isn't documented for the component.",
                "markdownDescription": "Applied or referenced part isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)"
              },
              "unknown-custom-property": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A var() references a property in one of the project's propertyNamespaces that isn't documented.",
                "markdownDescription": "A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)"
              }
            }
          }
        ]
      },
      "description": "Per-tag rule severity overrides; null clears inherited tag-scoped settings and null entries reset one tag."
    },
    "overrides": {
      "description": "Per-glob lint severity and policy overrides. Globs are relative to this config file; null clears inherited overrides.",
      "type": [
        "array",
        "null"
      ],
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "files"
        ],
        "properties": {
          "files": {
            "description": "One or more glob patterns relative to this config file.",
            "oneOf": [
              {
                "type": "string"
              },
              {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            ]
          },
          "rules": {
            "description": "Per-rule severity overrides for matching files (off/warn/error); null clears earlier settings.",
            "type": [
              "object",
              "null"
            ],
            "additionalProperties": false,
            "properties": {
              "missing-summary": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A record lacks a summary in its header.",
                "markdownDescription": "A record lacks a summary in its header.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)"
              },
              "unknown-release-stage": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @stage value isn't among the configured release stages.",
                "markdownDescription": "An `@stage` value isn't among the configured release stages.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)"
              },
              "component-name-case": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Component class names must match the configured naming convention.",
                "markdownDescription": "Component class names must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)"
              },
              "part-name-case": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Part name must match the configured naming convention.",
                "markdownDescription": "Part name must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)"
              },
              "unknown-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @element name isn't a known element or a valid custom element name.",
                "markdownDescription": "An `@element` name isn't a known element or a valid custom element name.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)"
              },
              "obsolete-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An @element name is obsolete in the web platform.",
                "markdownDescription": "An `@element` name is obsolete in the web platform.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)"
              },
              "invalid-property-syntax": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A custom property's syntax descriptor isn't a valid registration syntax.",
                "markdownDescription": "A custom property's syntax descriptor isn't a valid registration syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)"
              },
              "deprecated-requires-canonical": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A deprecated modifier has neither a {@replacement} target nor a note.",
                "markdownDescription": "A deprecated modifier has neither a `{@replacement}` target nor a note.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)"
              },
              "duplicate-record-id": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Record identifier is duplicated within the same kind in this scope.",
                "markdownDescription": "Record identifier is duplicated within the same kind in this scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)"
              },
              "duplicate-record-id-cross-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Records of different kinds share an ID.",
                "markdownDescription": "Records of different kinds share an ID.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)"
              },
              "structure-unknown-selector": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "@structure references a selector that isn't the component class or a documented member.",
                "markdownDescription": "`@structure` references a selector that isn't the component class or a documented member.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)"
              },
              "unknown-annotation-ref": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "@ref doesn't match an @annotation entry in the record.",
                "markdownDescription": "`@ref` doesn't match an `@annotation` entry in the record.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)"
              },
              "readonly-redefinition": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @readonly or @frozen record redefines a property with incompatible values.",
                "markdownDescription": "A `@readonly` or `@frozen` record redefines a property with incompatible values.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)"
              },
              "sealed-reset-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @sealed or @frozen record uses a disallowed reset keyword.",
                "markdownDescription": "A `@sealed` or `@frozen` record uses a disallowed reset keyword.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)"
              },
              "conflicting-global-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Component modifiers conflicting with global modifier definitions must be resolved.",
                "markdownDescription": "Component modifiers conflicting with global modifier definitions must be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)"
              },
              "invalid-default-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Custom property default value doesn't match declared syntax.",
                "markdownDescription": "Custom property default value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)"
              },
              "invalid-property-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Custom property value doesn't match declared syntax.",
                "markdownDescription": "Custom property value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)"
              },
              "invalid-fallback-value": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A var() fallback doesn't match the custom property's declared syntax.",
                "markdownDescription": "A `var()` fallback doesn't match the custom property's declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)"
              },
              "cssdoc-directive": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A cssdoc-expect-error directive matched no diagnostic on the next line.",
                "markdownDescription": "A `cssdoc-expect-error` directive matched no diagnostic on the next line.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)"
              },
              "malformed-tag-header": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A block-tag header is malformed or lacks a required argument.",
                "markdownDescription": "A block-tag header is malformed or lacks a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)"
              },
              "missing-prose-divider": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Prose is missing the required divider after a tag subject.",
                "markdownDescription": "Prose is missing the required divider after a tag subject.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)"
              },
              "duplicate-singleton-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A tag that allows one occurrence appears more than once, including through an alias.",
                "markdownDescription": "A tag that allows one occurrence appears more than once, including through an alias.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)"
              },
              "duplicate-singleton-metadata": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Singleton metadata occurs more than once in its applicable scope.",
                "markdownDescription": "Singleton metadata occurs more than once in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)"
              },
              "invalid-surface-subject": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An AST-backed surface tag has a subject that doesn't match its required syntax.",
                "markdownDescription": "An AST-backed surface tag has a subject that doesn't match its required syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)"
              },
              "inheritance-cycle": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An annotation inheritance chain resolves back to an earlier annotation.",
                "markdownDescription": "An annotation inheritance chain resolves back to an earlier annotation.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)"
              },
              "conflicting-annotation-definition": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An annotation name has conflicting definitions in its applicable scope.",
                "markdownDescription": "An annotation name has conflicting definitions in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)"
              },
              "unknown-block-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A block tag isn't recognized by the built-in or configured tag vocabulary.",
                "markdownDescription": "A block tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)"
              },
              "disabled-block-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A recognized block tag is disabled by the effective configuration.",
                "markdownDescription": "A recognized block tag is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)"
              },
              "unknown-remark-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @remarks kind isn't recognized by the built-in or configured vocabulary.",
                "markdownDescription": "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)"
              },
              "disabled-remark-kind": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A recognized @remarks kind is disabled by the effective configuration.",
                "markdownDescription": "A recognized `@remarks` kind is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)"
              },
              "invalid-inline-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An inline tag has invalid syntax or is missing a required argument.",
                "markdownDescription": "An inline tag has invalid syntax or is missing a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)"
              },
              "unknown-inline-tag": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
                "markdownDescription": "An inline tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)"
              },
              "empty-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose tag has no description.",
                "markdownDescription": "A prose tag has no description.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)"
              },
              "unattached-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Text appears before the first block tag.",
                "markdownDescription": "Text appears before the first block tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)"
              },
              "surface-not-found": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A valid authored surface subject has no matching AST-derived surface.",
                "markdownDescription": "A valid authored surface subject has no matching AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)"
              },
              "ambiguous-surface": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A valid authored surface subject matches more than one AST-derived surface.",
                "markdownDescription": "A valid authored surface subject matches more than one AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)"
              },
              "undocumented-surface": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An AST-derived surface lacks a corresponding documentation tag.",
                "markdownDescription": "An AST-derived surface lacks a corresponding documentation tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)"
              },
              "conflicting-token-description": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.",
                "markdownDescription": "Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)"
              },
              "property-descriptor-conflict": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An authored @property descriptor conflicts with its CSS @property registration.",
                "markdownDescription": "An authored `@property` descriptor conflicts with its CSS `@property` registration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)"
              },
              "reference-not-found": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose reference or relationship names a target that can't be resolved.",
                "markdownDescription": "A prose reference or relationship names a target that can't be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)"
              },
              "ambiguous-reference": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "An unqualified prose reference or relationship matches multiple record targets.",
                "markdownDescription": "An unqualified prose reference or relationship matches multiple record targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)"
              },
              "relationship-conflict": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Authored relationship tags specify conflicting targets.",
                "markdownDescription": "Authored relationship tags specify conflicting targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)"
              },
              "restriction-mismatch": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Parent-side and child-side membership declarations disagree about restriction.",
                "markdownDescription": "Parent-side and child-side membership declarations disagree about restriction.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)"
              },
              "modifier-guidance-mismatch": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Modifier guidance conflicts with the modifier's documented interaction or scope.",
                "markdownDescription": "Modifier guidance conflicts with the modifier's documented interaction or scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)"
              },
              "public-ref-to-private-annotation": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A public reference targets an annotation marked private.",
                "markdownDescription": "A public reference targets an annotation marked private.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)"
              },
              "unsafe-prose-link": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A prose link uses a URL scheme or form that isn't allowed.",
                "markdownDescription": "A prose link uses a URL scheme or form that isn't allowed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)"
              },
              "since-format": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A @since value doesn't match the configured version format.",
                "markdownDescription": "A `@since` value doesn't match the configured version format.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)"
              },
              "tag-order": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A tag, remark kind, or example label appears outside the configured order.",
                "markdownDescription": "A tag, remark kind, or example label appears outside the configured order.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)"
              },
              "missing-membership-reciprocity": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.",
                "markdownDescription": "A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)"
              },
              "record-deprecation-requires-replacement": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A deprecated record doesn't identify a replacement.",
                "markdownDescription": "A deprecated record doesn't identify a replacement.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)"
              },
              "markdown-unclosed-fence": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A fenced Markdown code block in prose isn't closed.",
                "markdownDescription": "A fenced Markdown code block in prose isn't closed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)"
              },
              "markdown-in-plain-prose": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Markdown syntax appears in prose configured to use plain-text rendering.",
                "markdownDescription": "Markdown syntax appears in prose configured to use plain-text rendering.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)"
              },
              "restricted-member-outside-structure": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A restricted member isn't included in its parent's @structure.",
                "markdownDescription": "A restricted member isn't included in its parent's `@structure`.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)"
              },
              "unknown-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced modifier isn't documented for the component.",
                "markdownDescription": "Applied or referenced modifier isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)"
              },
              "deprecated-modifier": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A consumer uses a deprecated modifier.",
                "markdownDescription": "A consumer uses a deprecated modifier.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)"
              },
              "disallowed-element": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A component is applied to an HTML element outside its @element allow-list.",
                "markdownDescription": "A component is applied to an HTML element outside its `@element` allow-list.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)"
              },
              "unknown-state": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced pseudo-class state isn't documented for the component.",
                "markdownDescription": "Applied or referenced pseudo-class state isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)"
              },
              "unknown-part": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "Applied or referenced part isn't documented for the component.",
                "markdownDescription": "Applied or referenced part isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)"
              },
              "unknown-custom-property": {
                "enum": [
                  "off",
                  "warn",
                  "error",
                  null
                ],
                "description": "A var() references a property in one of the project's propertyNamespaces that isn't documented.",
                "markdownDescription": "A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)"
              }
            }
          },
          "ruleSeveritiesByTag": {
            "type": [
              "object",
              "null"
            ],
            "propertyNames": {
              "pattern": "^@?[A-Za-z][A-Za-z0-9-]*$"
            },
            "additionalProperties": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "properties": {
                    "missing-summary": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A record lacks a summary in its header.",
                      "markdownDescription": "A record lacks a summary in its header.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)"
                    },
                    "unknown-release-stage": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An @stage value isn't among the configured release stages.",
                      "markdownDescription": "An `@stage` value isn't among the configured release stages.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)"
                    },
                    "component-name-case": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Component class names must match the configured naming convention.",
                      "markdownDescription": "Component class names must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)"
                    },
                    "part-name-case": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Part name must match the configured naming convention.",
                      "markdownDescription": "Part name must match the configured naming convention.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)"
                    },
                    "unknown-element": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An @element name isn't a known element or a valid custom element name.",
                      "markdownDescription": "An `@element` name isn't a known element or a valid custom element name.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)"
                    },
                    "obsolete-element": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An @element name is obsolete in the web platform.",
                      "markdownDescription": "An `@element` name is obsolete in the web platform.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)"
                    },
                    "invalid-property-syntax": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A custom property's syntax descriptor isn't a valid registration syntax.",
                      "markdownDescription": "A custom property's syntax descriptor isn't a valid registration syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)"
                    },
                    "deprecated-requires-canonical": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A deprecated modifier has neither a {@replacement} target nor a note.",
                      "markdownDescription": "A deprecated modifier has neither a `{@replacement}` target nor a note.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)"
                    },
                    "duplicate-record-id": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Record identifier is duplicated within the same kind in this scope.",
                      "markdownDescription": "Record identifier is duplicated within the same kind in this scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)"
                    },
                    "duplicate-record-id-cross-kind": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Records of different kinds share an ID.",
                      "markdownDescription": "Records of different kinds share an ID.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)"
                    },
                    "structure-unknown-selector": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "@structure references a selector that isn't the component class or a documented member.",
                      "markdownDescription": "`@structure` references a selector that isn't the component class or a documented member.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)"
                    },
                    "unknown-annotation-ref": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "@ref doesn't match an @annotation entry in the record.",
                      "markdownDescription": "`@ref` doesn't match an `@annotation` entry in the record.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)"
                    },
                    "readonly-redefinition": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A @readonly or @frozen record redefines a property with incompatible values.",
                      "markdownDescription": "A `@readonly` or `@frozen` record redefines a property with incompatible values.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)"
                    },
                    "sealed-reset-value": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A @sealed or @frozen record uses a disallowed reset keyword.",
                      "markdownDescription": "A `@sealed` or `@frozen` record uses a disallowed reset keyword.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)"
                    },
                    "conflicting-global-modifier": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Component modifiers conflicting with global modifier definitions must be resolved.",
                      "markdownDescription": "Component modifiers conflicting with global modifier definitions must be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)"
                    },
                    "invalid-default-value": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Custom property default value doesn't match declared syntax.",
                      "markdownDescription": "Custom property default value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)"
                    },
                    "invalid-property-value": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Custom property value doesn't match declared syntax.",
                      "markdownDescription": "Custom property value doesn't match declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)"
                    },
                    "invalid-fallback-value": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A var() fallback doesn't match the custom property's declared syntax.",
                      "markdownDescription": "A `var()` fallback doesn't match the custom property's declared syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)"
                    },
                    "cssdoc-directive": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A cssdoc-expect-error directive matched no diagnostic on the next line.",
                      "markdownDescription": "A `cssdoc-expect-error` directive matched no diagnostic on the next line.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)"
                    },
                    "malformed-tag-header": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A block-tag header is malformed or lacks a required argument.",
                      "markdownDescription": "A block-tag header is malformed or lacks a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)"
                    },
                    "missing-prose-divider": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Prose is missing the required divider after a tag subject.",
                      "markdownDescription": "Prose is missing the required divider after a tag subject.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)"
                    },
                    "duplicate-singleton-tag": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A tag that allows one occurrence appears more than once, including through an alias.",
                      "markdownDescription": "A tag that allows one occurrence appears more than once, including through an alias.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)"
                    },
                    "duplicate-singleton-metadata": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Singleton metadata occurs more than once in its applicable scope.",
                      "markdownDescription": "Singleton metadata occurs more than once in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)"
                    },
                    "invalid-surface-subject": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An AST-backed surface tag has a subject that doesn't match its required syntax.",
                      "markdownDescription": "An AST-backed surface tag has a subject that doesn't match its required syntax.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)"
                    },
                    "inheritance-cycle": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An annotation inheritance chain resolves back to an earlier annotation.",
                      "markdownDescription": "An annotation inheritance chain resolves back to an earlier annotation.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)"
                    },
                    "conflicting-annotation-definition": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An annotation name has conflicting definitions in its applicable scope.",
                      "markdownDescription": "An annotation name has conflicting definitions in its applicable scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)"
                    },
                    "unknown-block-tag": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A block tag isn't recognized by the built-in or configured tag vocabulary.",
                      "markdownDescription": "A block tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)"
                    },
                    "disabled-block-tag": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A recognized block tag is disabled by the effective configuration.",
                      "markdownDescription": "A recognized block tag is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)"
                    },
                    "unknown-remark-kind": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A @remarks kind isn't recognized by the built-in or configured vocabulary.",
                      "markdownDescription": "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)"
                    },
                    "disabled-remark-kind": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A recognized @remarks kind is disabled by the effective configuration.",
                      "markdownDescription": "A recognized `@remarks` kind is disabled by the effective configuration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)"
                    },
                    "invalid-inline-tag": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An inline tag has invalid syntax or is missing a required argument.",
                      "markdownDescription": "An inline tag has invalid syntax or is missing a required argument.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)"
                    },
                    "unknown-inline-tag": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
                      "markdownDescription": "An inline tag isn't recognized by the built-in or configured tag vocabulary.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)"
                    },
                    "empty-prose": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A prose tag has no description.",
                      "markdownDescription": "A prose tag has no description.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)"
                    },
                    "unattached-prose": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Text appears before the first block tag.",
                      "markdownDescription": "Text appears before the first block tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)"
                    },
                    "surface-not-found": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A valid authored surface subject has no matching AST-derived surface.",
                      "markdownDescription": "A valid authored surface subject has no matching AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)"
                    },
                    "ambiguous-surface": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A valid authored surface subject matches more than one AST-derived surface.",
                      "markdownDescription": "A valid authored surface subject matches more than one AST-derived surface.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)"
                    },
                    "undocumented-surface": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An AST-derived surface lacks a corresponding documentation tag.",
                      "markdownDescription": "An AST-derived surface lacks a corresponding documentation tag.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)"
                    },
                    "conflicting-token-description": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.",
                      "markdownDescription": "Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)"
                    },
                    "property-descriptor-conflict": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An authored @property descriptor conflicts with its CSS @property registration.",
                      "markdownDescription": "An authored `@property` descriptor conflicts with its CSS `@property` registration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)"
                    },
                    "reference-not-found": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A prose reference or relationship names a target that can't be resolved.",
                      "markdownDescription": "A prose reference or relationship names a target that can't be resolved.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)"
                    },
                    "ambiguous-reference": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "An unqualified prose reference or relationship matches multiple record targets.",
                      "markdownDescription": "An unqualified prose reference or relationship matches multiple record targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)"
                    },
                    "relationship-conflict": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Authored relationship tags specify conflicting targets.",
                      "markdownDescription": "Authored relationship tags specify conflicting targets.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)"
                    },
                    "restriction-mismatch": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Parent-side and child-side membership declarations disagree about restriction.",
                      "markdownDescription": "Parent-side and child-side membership declarations disagree about restriction.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)"
                    },
                    "modifier-guidance-mismatch": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Modifier guidance conflicts with the modifier's documented interaction or scope.",
                      "markdownDescription": "Modifier guidance conflicts with the modifier's documented interaction or scope.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)"
                    },
                    "public-ref-to-private-annotation": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A public reference targets an annotation marked private.",
                      "markdownDescription": "A public reference targets an annotation marked private.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)"
                    },
                    "unsafe-prose-link": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A prose link uses a URL scheme or form that isn't allowed.",
                      "markdownDescription": "A prose link uses a URL scheme or form that isn't allowed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)"
                    },
                    "since-format": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A @since value doesn't match the configured version format.",
                      "markdownDescription": "A `@since` value doesn't match the configured version format.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)"
                    },
                    "tag-order": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A tag, remark kind, or example label appears outside the configured order.",
                      "markdownDescription": "A tag, remark kind, or example label appears outside the configured order.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)"
                    },
                    "missing-membership-reciprocity": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.",
                      "markdownDescription": "A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)"
                    },
                    "record-deprecation-requires-replacement": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A deprecated record doesn't identify a replacement.",
                      "markdownDescription": "A deprecated record doesn't identify a replacement.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)"
                    },
                    "markdown-unclosed-fence": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A fenced Markdown code block in prose isn't closed.",
                      "markdownDescription": "A fenced Markdown code block in prose isn't closed.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)"
                    },
                    "markdown-in-plain-prose": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Markdown syntax appears in prose configured to use plain-text rendering.",
                      "markdownDescription": "Markdown syntax appears in prose configured to use plain-text rendering.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)"
                    },
                    "restricted-member-outside-structure": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A restricted member isn't included in its parent's @structure.",
                      "markdownDescription": "A restricted member isn't included in its parent's `@structure`.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)"
                    },
                    "unknown-modifier": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Applied or referenced modifier isn't documented for the component.",
                      "markdownDescription": "Applied or referenced modifier isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)"
                    },
                    "deprecated-modifier": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A consumer uses a deprecated modifier.",
                      "markdownDescription": "A consumer uses a deprecated modifier.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)"
                    },
                    "disallowed-element": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A component is applied to an HTML element outside its @element allow-list.",
                      "markdownDescription": "A component is applied to an HTML element outside its `@element` allow-list.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)"
                    },
                    "unknown-state": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Applied or referenced pseudo-class state isn't documented for the component.",
                      "markdownDescription": "Applied or referenced pseudo-class state isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)"
                    },
                    "unknown-part": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "Applied or referenced part isn't documented for the component.",
                      "markdownDescription": "Applied or referenced part isn't documented for the component.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)"
                    },
                    "unknown-custom-property": {
                      "enum": [
                        "off",
                        "warn",
                        "error",
                        null
                      ],
                      "description": "A var() references a property in one of the project's propertyNamespaces that isn't documented.",
                      "markdownDescription": "A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\n\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)"
                    }
                  }
                }
              ]
            },
            "description": "Per-tag rule severity overrides for matching files."
          },
          "ruleOptions": {
            "$ref": "#/properties/ruleOptions"
          },
          "naming": {
            "$ref": "#/properties/naming"
          }
        }
      }
    },
    "ruleOptions": {
      "description": "Policy options for rule behavior families; null clears inherited options.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "values": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "properties": {
                    "allowInherit": {
                      "type": [
                        "boolean",
                        "null"
                      ],
                      "description": "Allow `inherit` in sealed/frozen value checks; null resets it."
                    }
                  }
                }
              ]
            },
            "sealed": {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "properties": {
                    "mode": {
                      "enum": [
                        "strict",
                        "compat",
                        null
                      ],
                      "description": "strict flags full reset-keyword set; null resets to strict."
                    }
                  }
                }
              ]
            },
            "tagOrder": {
              "type": [
                "array",
                "null"
              ],
              "description": "Ordered entries: \"remarks\", \"remarks.<kind>\", \"example\", or \"example.<label>\"; an empty array selects no entries.",
              "items": {
                "type": "string",
                "pattern": "^(?:remarks(?:\\.[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?|example(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)?)$"
              }
            },
            "propertyNameForm": {
              "enum": [
                "either",
                "prefixed",
                "bare",
                null
              ],
              "description": "Accepted custom-property subject spelling; null resets to either."
            },
            "propertyNamespaces": {
              "type": [
                "array",
                "null"
              ],
              "description": "The project's custom-property namespaces. Documented subjects must use one, and unknown-custom-property checks var() names in them. null resets to none.",
              "uniqueItems": true,
              "items": {
                "type": "string",
                "pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
              }
            },
            "structureIgnore": {
              "type": [
                "array",
                "null"
              ],
              "description": "External class names or simple globs exempt from structure-unknown-selector; replaces inherited lists, and null resets the default.",
              "items": {
                "type": "string"
              }
            },
            "sinceFormat": {
              "anyOf": [
                {
                  "enum": [
                    "any",
                    "semver",
                    null
                  ]
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "pattern"
                  ],
                  "properties": {
                    "pattern": {
                      "type": "string"
                    }
                  }
                }
              ],
              "description": "Accepted version format for `@since`; defaults to \"any\"."
            }
          }
        }
      ]
    },
    "naming": {
      "description": "Enforce naming conventions; null clears inherited settings, and null fields reset to defaults.",
      "anyOf": [
        {
          "type": "null"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "component": {
              "type": [
                "string",
                "null"
              ]
            },
            "part": {
              "type": [
                "string",
                "null"
              ]
            }
          }
        }
      ]
    },
    "globalPrecedence": {
      "description": "Precedence model when multiple records define the same modifier, with at least one marked @global: \"base\" (explicit modifiers override global; default) or \"global\" (global overrides explicit).",
      "enum": [
        "base",
        "global",
        null
      ]
    },
    "render": {
      "description": "Presentation options for CSS API pages and editor hovers; null clears inherited settings.",
      "type": [
        "object",
        "null"
      ],
      "additionalProperties": false,
      "properties": {
        "destinations": {
          "description": "Extensionless output slugs keyed by record reference; null resets inherited mappings or one entry.",
          "anyOf": [
            {
              "type": "null"
            },
            {
              "type": "object",
              "additionalProperties": {
                "type": [
                  "string",
                  "null"
                ]
              }
            }
          ]
        },
        "includeInternal": {
          "description": "Include records marked {@private} in generated API pages.",
          "type": [
            "boolean",
            "null"
          ],
          "default": false
        },
        "exampleFilters": {
          "anyOf": [
            {
              "type": "null"
            },
            {
              "type": "object",
              "additionalProperties": false,
              "properties": {
                "markdown": {
                  "description": "\"all\" disables label filtering; null resets to the surface default.",
                  "oneOf": [
                    {
                      "const": "all"
                    },
                    {
                      "type": "null"
                    },
                    {
                      "type": "object",
                      "additionalProperties": false,
                      "required": [
                        "labels"
                      ],
                      "properties": {
                        "labels": {
                          "type": "array",
                          "uniqueItems": true,
                          "items": {
                            "type": "string",
                            "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$"
                          }
                        },
                        "includeUnlabeled": {
                          "type": "boolean",
                          "default": true
                        }
                      }
                    }
                  ]
                },
                "html": {
                  "description": "\"all\" disables label filtering; null resets to the surface default.",
                  "oneOf": [
                    {
                      "const": "all"
                    },
                    {
                      "type": "null"
                    },
                    {
                      "type": "object",
                      "additionalProperties": false,
                      "required": [
                        "labels"
                      ],
                      "properties": {
                        "labels": {
                          "type": "array",
                          "uniqueItems": true,
                          "items": {
                            "type": "string",
                            "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$"
                          }
                        },
                        "includeUnlabeled": {
                          "type": "boolean",
                          "default": true
                        }
                      }
                    }
                  ]
                },
                "hover": {
                  "description": "\"all\" disables label filtering; null resets to the surface default.",
                  "oneOf": [
                    {
                      "const": "all"
                    },
                    {
                      "type": "null"
                    },
                    {
                      "type": "object",
                      "additionalProperties": false,
                      "required": [
                        "labels"
                      ],
                      "properties": {
                        "labels": {
                          "type": "array",
                          "uniqueItems": true,
                          "items": {
                            "type": "string",
                            "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$"
                          }
                        },
                        "includeUnlabeled": {
                          "type": "boolean",
                          "default": true
                        }
                      }
                    }
                  ]
                }
              }
            }
          ]
        },
        "sectionOrder": {
          "description": "Order (and inclusion) of the reorderable ## sections on a record page; omitted keys are dropped.",
          "type": [
            "array",
            "null"
          ],
          "items": {
            "anyOf": [
              {
                "enum": [
                  "examples",
                  "annotations",
                  "modifiers",
                  "parts",
                  "shadowParts",
                  "pseudoElements",
                  "states",
                  "slots",
                  "structure",
                  "subcomponents",
                  "cssProperties",
                  "functions",
                  "animations",
                  "layers",
                  "conditions",
                  "scopes",
                  "tokensConsumed",
                  "remarks",
                  "remarks:usage",
                  "remarks:compat",
                  "remarks:a11y",
                  "remarks:see",
                  "remarks:todo",
                  "remarks:deprecation",
                  "remarks:alias",
                  "related"
                ]
              },
              {
                "type": "string",
                "pattern": "^remarks:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"
              }
            ]
          }
        },
        "headingPrefix": {
          "description": "Prefix for each record page title, e.g. \"CSS:\".",
          "type": [
            "string",
            "null"
          ]
        },
        "baseHref": {
          "description": "Base href for @related cross-links and the sidebar/index links.",
          "type": [
            "string",
            "null"
          ]
        },
        "structureView": {
          "description": "Which Structure representation(s) to emit: \"text\" tree, \"diagram\" flowchart, or \"both\" (default).",
          "enum": [
            "text",
            "diagram",
            "both",
            null
          ]
        },
        "structureVariantView": {
          "description": "How alternative DOM shapes (from top-level @variant blocks in @structure) render: \"diagram\" (default) emits one combined flowchart with a labelled subgraph per variant; \"sections\" emits a \"### Variant: <name>\" subsection per variant.",
          "enum": [
            "diagram",
            "sections",
            null
          ]
        },
        "groups": {
          "description": "Explicit sidebar/index group order. Listed group labels come first, in this order; unlisted groups follow the default order (record kinds, then custom @group groups).",
          "type": [
            "array",
            "null"
          ],
          "items": {
            "type": "string"
          }
        }
      }
    }
  }
}
```
