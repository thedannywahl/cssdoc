import {
  copyCustomBlockContract,
  type CssDocCustomBlockContract,
} from "./custom-block-contract.ts";
import { cssDocSchema } from "./generated/model-schema.ts";

/** JSON Schema shape used when generating a profile. */
type Schema = Record<string, unknown>;

/** Generates the scalar value constraints permitted by one declaration. */
function scalarSchema(
  descriptor: Exclude<CssDocCustomBlockContract["value"], { kind: "list" }>,
): Schema {
  switch (descriptor.kind) {
    case "enum":
      return { type: "string", enum: descriptor.values };
    case "integer":
      return { type: "integer" };
    default:
      return { type: descriptor.kind };
  }
}

/** Generates the value constraint for a declared scalar or flat list. */
function valueSchema(contract: CssDocCustomBlockContract): Schema {
  const descriptor = contract.value;
  return descriptor.kind === "list"
    ? { type: "array", items: scalarSchema(descriptor.items) }
    : scalarSchema(descriptor);
}

/** Matches an occurrence referencing one declaration revision. */
function occurrenceReference(contract: CssDocCustomBlockContract): Schema {
  return {
    properties: {
      state: { enum: ["valid", "invalid"] },
      declaration: { const: { identity: contract.identity, revision: contract.revision } },
    },
    required: ["state", "declaration"],
  };
}

/** Validates the typed payload state and declaration-specific value constraint. */
function typedOccurrenceSchema(contract: CssDocCustomBlockContract): Schema {
  return {
    allOf: [
      occurrenceReference(contract),
      {
        oneOf: [
          {
            properties: {
              state: { const: "valid" },
              issues: { maxItems: 0 },
              value: valueSchema(contract),
            },
            ...(contract.optional ? {} : { required: ["value"] }),
            ...(contract.placement === "either"
              ? {}
              : {
                  anyOf: [
                    { properties: { rawValue: { const: "" } } },
                    { properties: { placement: { const: contract.placement } } },
                  ],
                }),
            ...(contract.optional
              ? {
                  allOf: [
                    {
                      anyOf: [
                        {
                          properties: { rawValue: { const: "" } },
                          not: { required: ["value"] },
                        },
                        {
                          properties: { rawValue: { not: { const: "" } } },
                          required: ["value"],
                        },
                      ],
                    },
                  ],
                }
              : {}),
          },
          {
            properties: { state: { const: "invalid" }, issues: { minItems: 1 } },
            not: { required: ["value"] },
          },
        ],
      },
    ],
  };
}

/** Requires a record to carry every declaration its occurrences reference. */
function referencedDeclarationSchema(contract: CssDocCustomBlockContract): Schema {
  return {
    anyOf: [
      {
        not: {
          required: ["customBlockData"],
          properties: {
            customBlockData: {
              properties: { occurrences: { contains: occurrenceReference(contract) } },
            },
          },
        },
      },
      {
        properties: {
          customBlockData: { properties: { declarations: { contains: { const: contract } } } },
        },
      },
    ],
  };
}

/**
 * Generate a Draft-07 snapshot schema constrained by explicit portable block declarations.
 * The profile checks decoded value shapes; use `assertCustomBlockContracts` to additionally
 * compare decoded values with their authored text.
 *
 * @param declarations - Portable contracts available to the model.
 * @returns A standalone Draft-07 schema.
 * @throws If declaration identities conflict or a declaration is invalid.
 */
export function createCustomBlockProfileSchema(
  declarations: readonly CssDocCustomBlockContract[],
): Readonly<Record<string, unknown>> {
  const contracts = new Map<string, CssDocCustomBlockContract>();
  for (const input of declarations) {
    const contract = copyCustomBlockContract(input);
    const identity = `${contract.identity}@${contract.revision}`;
    const previous = contracts.get(identity);
    if (previous && JSON.stringify(previous) !== JSON.stringify(contract)) {
      throw new TypeError(`Conflicting custom block declaration ${identity}.`);
    }
    contracts.set(identity, contract);
  }
  const list = [...contracts.values()];
  const { $id: _id, $ref: rootReference, ...base } = cssDocSchema;
  if (typeof rootReference !== "string") throw new TypeError("Model schema has no root reference.");
  return {
    ...base,
    allOf: [
      { $ref: rootReference },
      {
        properties: {
          entries: {
            items: {
              ...(list.length > 0
                ? { allOf: list.map((contract) => referencedDeclarationSchema(contract)) }
                : {}),
              properties: {
                customBlockData: {
                  properties: {
                    declarations: {
                      uniqueItems: true,
                      items: list.length > 0 ? { enum: list } : { not: {} },
                    },
                    occurrences: {
                      items: {
                        anyOf: [
                          { properties: { state: { const: "untyped" } } },
                          ...list.map((contract) => typedOccurrenceSchema(contract)),
                        ],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
  };
}
