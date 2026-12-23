/**
 * The JSON Schema for a `cssdoc.json` file — the single source of truth used to validate config files
 * via ajv. A byte-identical copy is shipped at the package root as `cssdoc.schema.json` for editor
 * `$schema` references.
 *
 * @module
 */
import { RULE_CATALOG } from "@cssdoc/core/lite";
import { LOWERCASE_HYPHENATED_NAME } from "@cssdoc/regex";
import type { RuleId } from "@cssdoc/rules";
import { RULE_DESCRIPTIONS, ruleDocsUrl } from "@cssdoc/rules/docs";

/** JSON Schema fragment for label-based example filtering. */
const exampleFilter: Record<string, unknown> = {
  description: '"all" disables label filtering; null resets to the surface default.',
  oneOf: [
    { const: "all" },
    { type: "null" },
    {
      type: "object",
      additionalProperties: false,
      required: ["labels"],
      properties: {
        labels: {
          type: "array",
          uniqueItems: true,
          items: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
        },
        includeUnlabeled: { type: "boolean", default: true },
      },
    },
  ],
};

/** Reuses the canonical release-stage identifier pattern from the regex package. */
const releaseStagePattern = LOWERCASE_HYPHENATED_NAME.source;

/** Value kinds accepted in an explicit custom-block declaration. */
const customScalarDescriptor: Record<string, unknown> = {
  oneOf: [
    {
      type: "object",
      additionalProperties: false,
      required: ["kind"],
      properties: { kind: { enum: ["string", "boolean", "number", "integer"] } },
    },
    {
      type: "object",
      additionalProperties: false,
      required: ["kind", "values"],
      properties: {
        kind: { const: "enum" },
        values: { type: "array", minItems: 1, uniqueItems: true, items: { type: "string" } },
      },
    },
  ],
};

/** Portable typed custom-block contract. */
const customBlockContract: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["identity", "revision", "placement", "value"],
  properties: {
    identity: {
      type: "string",
      pattern: "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$",
    },
    revision: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
    placement: { enum: ["header", "body", "either"] },
    value: {
      oneOf: [
        customScalarDescriptor,
        {
          type: "object",
          additionalProperties: false,
          required: ["kind", "items"],
          properties: { kind: { const: "list" }, items: customScalarDescriptor },
        },
      ],
    },
    optional: { type: "boolean" },
    inlineTags: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", minLength: 1 },
    },
  },
};

/** JSON Schema fragment enumerating supported lint-rule severity overrides. */
const ruleSeverities: Record<string, unknown> = Object.fromEntries(
  Object.keys(RULE_CATALOG)
    .filter((name): name is RuleId => Object.hasOwn(RULE_CATALOG, name))
    .map((name) => [
      name,
      {
        enum: ["off", "warn", "error", null],
        description: RULE_DESCRIPTIONS[name].replaceAll("`", ""),
        markdownDescription: `${RULE_DESCRIPTIONS[name]}\n\n[Rule reference](${ruleDocsUrl(name)})`,
      },
    ]),
);
/** JSON Schema fragment for tag-keyed severity maps, including explicit reset forms. */
const ruleSeveritiesByTag: Record<string, unknown> = {
  type: ["object", "null"],
  propertyNames: { pattern: "^@?[A-Za-z][A-Za-z0-9-]*$" },
  additionalProperties: {
    anyOf: [
      { type: "null" },
      {
        type: "object",
        additionalProperties: false,
        properties: ruleSeverities,
      },
    ],
  },
};

/** JSON Schema conditional consequence keyword. */
const consequenceKeyword = ["t", "h", "e", "n"].join("");

/** The JSON Schema (draft-07) describing a valid `cssdoc.json`. */
export const cssDocSchema: Record<string, unknown> = {
  $schema: "http://json-schema.org/draft-07/schema#",
  $id: "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  title: "cssdoc.json",
  description: "Configuration for cssdoc: custom tags, lint rules, and markdown render options.",
  type: "object",
  additionalProperties: false,
  required: ["configVersion"],
  properties: {
    $schema: { type: "string" },
    configVersion: {
      description: "The cssdoc configuration format version.",
      type: "integer",
      const: 1,
    },
    extends: {
      description:
        "Paths to other cssdoc.json files (or packages) to inherit tag definitions from.",
      type: "array",
      items: { type: "string" },
    },
    sources: {
      description:
        "Project source globs relative to the governing config directory. Later lists replace inherited lists; null restores default CSS discovery.",
      type: ["array", "null"],
      items: { type: "string", minLength: 1 },
    },
    noStandardTags: {
      description:
        "Disable every built-in standard tag; only tagDefinitions remain supported. Null resets to the default, with standard tags enabled.",
      type: ["boolean", "null"],
    },
    tagDefinitions: {
      description: "Custom tags to register.",
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["tagName", "syntaxKind"],
        properties: {
          tagName: {
            type: "string",
            pattern: "^@?[a-zA-Z][a-zA-Z0-9-]*$",
          },
          syntaxKind: {
            enum: ["record", "block", "modifier", "inline"],
          },
          allowMultiple: { type: "boolean" },
          recordKind: {
            enum: ["component", "utility", "declaration"],
          },
          aliasFor: { type: "string" },
          customBlock: customBlockContract,
          metadata: {
            description: "Header-metadata grammar for a custom inline tag; prose use is unchanged.",
            type: "object",
            additionalProperties: false,
            required: ["parents", "argument"],
            properties: {
              parents: {
                type: "array",
                minItems: 1,
                uniqueItems: true,
                items: { type: "string", pattern: "^@?[a-zA-Z][a-zA-Z0-9-]*$" },
              },
              argument: { enum: ["none", "optional", "required"] },
            },
          },
        },
        allOf: [
          {
            if: { required: ["customBlock"] },
            [consequenceKeyword]: {
              properties: { syntaxKind: { const: "block" } },
              required: ["syntaxKind"],
            },
          },
          { not: { required: ["customBlock", "aliasFor"] } },
          { not: { required: ["customBlock", "metadata"] } },
        ],
      },
    },
    supportForTags: {
      description:
        "Enable or disable specific tags by name; null clears inherited support overrides, and null entries reset that tag to its default.",
      type: ["object", "null"],
      additionalProperties: { type: ["boolean", "null"] },
    },
    stages: {
      description: "Add or remove release-stage names in this config layer.",
      type: "object",
      additionalProperties: false,
      properties: {
        add: {
          type: "array",
          uniqueItems: true,
          items: { type: "string", pattern: releaseStagePattern },
        },
        remove: {
          type: "array",
          uniqueItems: true,
          items: { type: "string", pattern: releaseStagePattern },
        },
      },
    },
    modifierConvention: {
      description:
        "How modifier classes are spelled: a preset name (bem, rscss, bare) or a custom convention.",
      oneOf: [
        { type: "null" },
        { enum: ["bem", "rscss", "bare"] },
        {
          type: "object",
          additionalProperties: false,
          required: ["structure", "separator"],
          properties: {
            structure: { enum: ["chained", "suffix", "attribute"] },
            separator: {
              oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
            },
            elementSeparator: {
              description: 'BEM-style element delimiter (e.g. "__"); matched classes become parts.',
              oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
            },
            statePrefixes: {
              description: 'Class prefixes that mark a state (e.g. ["is-","has-"]).',
              type: "array",
              items: { type: "string" },
            },
            statePseudoClasses: {
              description:
                'Native pseudo-classes (without the colon) recognized as states, e.g. ["disabled","checked"]. Overrides the built-in default set.',
              type: "array",
              items: { type: "string" },
            },
            pseudoElements: {
              description:
                'Native pseudo-elements (without the ::) to document, e.g. ["before","after"]. Overrides the built-in default set.',
              type: "array",
              items: { type: "string" },
            },
            propValue: { type: "boolean" },
            propValueSeparator: { type: "string" },
          },
        },
      ],
    },
    inlineComments: {
      description:
        "How a /* … */ comment on a member's rule combines with its tag prose: append (default), prepend, replace, or ignore.",
      enum: ["append", "prepend", "replace", "ignore", null],
    },
    providers: {
      description:
        "Upstream cssdoc providers this config consumes, so their components resolve in this scope's lint/hover/docs. Each points at a provider's model.json or a source stylesheet.",
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["path"],
        properties: {
          id: {
            type: "string",
            pattern: LOWERCASE_HYPHENATED_NAME.source,
            description: "Consumer-side identity used by provider-qualified references.",
          },
          path: {
            type: "string",
            description:
              "Path to the provider's model.json or a source stylesheet — relative (starts with .) or a package specifier.",
          },
          baseHref: {
            type: "string",
            description: "URL prefix for links to the provider's rendered doc pages.",
          },
          prefix: {
            type: "object",
            additionalProperties: false,
            required: ["from"],
            description:
              "Rewrite the provider's base-class prefix before merging its records (e.g. a published `vendor-` consumed under a different spelling). `to` is used verbatim — no separator is added or assumed.",
            properties: {
              from: {
                type: "string",
                description:
                  "The prefix as published, matched from the start of the class name — a literal string, or a regex source when isRegExp is true.",
              },
              to: {
                type: "string",
                description:
                  'The literal replacement text (verbatim, no separator assumed). Omit or use "" to strip the prefix to a bare class.',
              },
              isRegExp: {
                type: "boolean",
                description: "Treat `from` as a regex source instead of a literal string.",
              },
            },
          },
        },
      },
    },
    prose: {
      description: "Prose interpretation and scoped mode overrides.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            mode: { enum: ["plain", "markdown", "auto", null] },
            tags: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  additionalProperties: { enum: ["plain", "markdown", "auto", null] },
                },
              ],
            },
            remarkKinds: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  additionalProperties: { enum: ["plain", "markdown", "auto", null] },
                },
              ],
            },
          },
        },
      ],
    },
    remarks: {
      description: "Remark-kind enablement and output visibility policies.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            kinds: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  propertyNames: { pattern: releaseStagePattern },
                  additionalProperties: {
                    anyOf: [
                      { type: "null" },
                      {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          enabled: { type: ["boolean", "null"] },
                          visibility: { enum: ["public", "private", null] },
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
      ],
    },
    membership: {
      description:
        "Membership conflict and reciprocity policies; null resets inherited policies or fields to defaults.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            conflicts: {
              enum: ["unresolved", "prefer-child", "prefer-unique-parent", null],
            },
            reciprocity: {
              enum: ["infer", "require", null],
            },
          },
        },
      ],
    },
    inheritance: {
      description:
        "Per-field and per-remark-kind prose inheritance overrides; null clears inherited overrides so field-specific defaults apply.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            fields: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  additionalProperties: {
                    enum: ["fill", "append", "prepend", "local-if-present", "local-only", null],
                  },
                },
              ],
            },
            remarkKinds: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  propertyNames: { pattern: releaseStagePattern },
                  additionalProperties: {
                    enum: ["append", "prepend", "local-if-present", "local-only", null],
                  },
                },
              ],
            },
          },
        },
      ],
    },
    rules: {
      description: "Per-rule severity overrides (off/warn/error); null clears inherited settings.",
      type: ["object", "null"],
      additionalProperties: false,
      properties: ruleSeverities,
    },
    ruleSeveritiesByTag: {
      ...ruleSeveritiesByTag,
      description:
        "Per-tag rule severity overrides; null clears inherited tag-scoped settings and null entries reset one tag.",
    },
    overrides: {
      description:
        "Per-glob lint severity and policy overrides. Globs are relative to this config file; null clears inherited overrides.",
      type: ["array", "null"],
      items: {
        type: "object",
        additionalProperties: false,
        required: ["files"],
        properties: {
          files: {
            description: "One or more glob patterns relative to this config file.",
            oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
          },
          rules: {
            description:
              "Per-rule severity overrides for matching files (off/warn/error); null clears earlier settings.",
            type: ["object", "null"],
            additionalProperties: false,
            properties: ruleSeverities,
          },
          ruleSeveritiesByTag: {
            ...ruleSeveritiesByTag,
            description: "Per-tag rule severity overrides for matching files.",
          },
          ruleOptions: { $ref: "#/properties/ruleOptions" },
          naming: { $ref: "#/properties/naming" },
        },
      },
    },
    ruleOptions: {
      description: "Policy options for rule behavior families; null clears inherited options.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            values: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    allowInherit: {
                      type: ["boolean", "null"],
                      description: "Allow `inherit` in sealed/frozen value checks; null resets it.",
                    },
                  },
                },
              ],
            },
            sealed: {
              anyOf: [
                { type: "null" },
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    mode: {
                      enum: ["strict", "compat", null],
                      description: "strict flags full reset-keyword set; null resets to strict.",
                    },
                  },
                },
              ],
            },
            tagOrder: {
              type: ["array", "null"],
              description:
                'Ordered entries: "remarks", "remarks.<kind>", "example", or "example.<label>"; an empty array selects no entries.',
              items: {
                type: "string",
                pattern: String.raw`^(?:remarks(?:\.[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?|example(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)?)$`,
              },
            },
            propertyNameForm: {
              enum: ["either", "prefixed", "bare", null],
              description: "Accepted custom-property subject spelling; null resets to either.",
            },
            propertyNamespaces: {
              type: ["array", "null"],
              description:
                "The project's custom-property namespaces. Documented subjects must use one, and unknown-custom-property checks var() names in them. null resets to none.",
              uniqueItems: true,
              items: { type: "string", pattern: releaseStagePattern },
            },
            structureIgnore: {
              type: ["array", "null"],
              description:
                "External class names or simple globs exempt from structure-unknown-selector; replaces inherited lists, and null resets the default.",
              items: { type: "string" },
            },
            sinceFormat: {
              anyOf: [
                { enum: ["any", "semver", null] },
                {
                  type: "object",
                  additionalProperties: false,
                  required: ["pattern"],
                  properties: { pattern: { type: "string" } },
                },
              ],
              description: 'Accepted version format for `@since`; defaults to "any".',
            },
          },
        },
      ],
    },
    naming: {
      description:
        "Enforce naming conventions; null clears inherited settings, and null fields reset to defaults.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            component: { type: ["string", "null"] },
            part: { type: ["string", "null"] },
          },
        },
      ],
    },
    globalPrecedence: {
      description:
        'Precedence model when multiple records define the same modifier, with at least one marked @global: "base" (explicit modifiers override global; default) or "global" (global overrides explicit).',
      enum: ["base", "global", null],
    },
    render: {
      description:
        "Presentation options for CSS API pages and editor hovers; null clears inherited settings.",
      type: ["object", "null"],
      additionalProperties: false,
      properties: {
        destinations: {
          description:
            "Extensionless output slugs keyed by record reference; null resets inherited mappings or one entry.",
          anyOf: [
            { type: "null" },
            {
              type: "object",
              additionalProperties: { type: ["string", "null"] },
            },
          ],
        },
        includeInternal: {
          description: "Include records marked {@private} in generated API pages.",
          type: ["boolean", "null"],
          default: false,
        },
        exampleFilters: {
          anyOf: [
            { type: "null" },
            {
              type: "object",
              additionalProperties: false,
              properties: { markdown: exampleFilter, html: exampleFilter, hover: exampleFilter },
            },
          ],
        },
        sectionOrder: {
          description:
            "Order (and inclusion) of the reorderable ## sections on a record page; omitted keys are dropped.",
          type: ["array", "null"],
          items: {
            anyOf: [
              {
                enum: [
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
                  "related",
                ],
              },
              { type: "string", pattern: "^remarks:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$" },
            ],
          },
        },
        headingPrefix: {
          description: 'Prefix for each record page title, e.g. "CSS:".',
          type: ["string", "null"],
        },
        baseHref: {
          description: "Base href for @related cross-links and the sidebar/index links.",
          type: ["string", "null"],
        },
        structureView: {
          description:
            'Which Structure representation(s) to emit: "text" tree, "diagram" flowchart, or "both" (default).',
          enum: ["text", "diagram", "both", null],
        },
        structureVariantView: {
          description:
            'How alternative DOM shapes (from top-level @variant blocks in @structure) render: "diagram" (default) emits one combined flowchart with a labelled subgraph per variant; "sections" emits a "### Variant: <name>" subsection per variant.',
          enum: ["diagram", "sections", null],
        },
        groups: {
          description:
            "Explicit sidebar/index group order. Listed group labels come first, in this order; unlisted groups follow the default order (record kinds, then custom @group groups).",
          type: ["array", "null"],
          items: { type: "string" },
        },
      },
    },
  },
};
