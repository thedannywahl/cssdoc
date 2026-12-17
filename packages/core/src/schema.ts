/**
 * Runtime definitions of the documentation model. JSON Schema exports are generated from these
 * ArkType definitions; lightweight consumers use the static exports from `@cssdoc/core/lite`.
 *
 * @module \@cssdoc/core/schema
 */

import { ArkErrors, type JsonSchema, scope, type } from "arktype";

import {
  isCardinality,
  modelJsonSchemaFallback,
  uniqueItems,
  validSelectorContextRange,
} from "./model-json-schema.ts";
import { CSSDOC_MODEL_SCHEMA_VERSION } from "./model-version.ts";
import type { CssDocEntry } from "./model.ts";

export { ArkErrors } from "arktype";

/** Matches the lowercase, hyphen-separated example-label vocabulary. */
const EXAMPLE_LABEL = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Defines runtime validators and JSON Schema export behavior for the model. */
const model = scope(
  {
    FiniteNumber: type.number.narrow(Number.isFinite),
    NonnegativeInteger: "number.integer >= 0",
    ExampleLabels: type.string.matching(EXAMPLE_LABEL).array().atLeastLength(1).narrow(uniqueItems),
    Cardinality: type.string.narrow(isCardinality),
    Named: {
      "+": "reject",
      name: "string",
      "description?": "string",
      "inheritedDescription?": "InheritedDescription",
    },
    State: {
      "...": "Named",
      "+": "reject",
      kind: "'custom' | 'pseudo-class' | 'class' | 'attribute'",
      "selector?": "string",
    },
    PseudoElement: {
      "...": "Named",
      "+": "reject",
      "selector?": "string",
    },
    ModifierLink: {
      "+": "reject",
      "canonical?": "string",
      "target?": "string",
      "canonicalSource?": "'css' | 'authored'",
      "note?": "string",
    },
    ModifierDeprecation: {
      "+": "reject",
      "canonical?": "string",
      "target?": "string",
      "targetSpan?": "CssSourceSpan",
      "canonicalSource?": "'css' | 'authored'",
      "authoredTarget?": "string",
      "note?": "string",
    },
    ModifierEffect: {
      "+": "reject",
      target: "string",
      "description?": "string",
    },
    Modifier: {
      "...": "Named",
      "+": "reject",
      prop: "string",
      "value?": "string",
      "pattern?": "boolean",
      "selector?": "string",
      "interaction?": "boolean",
      "global?": "boolean",
      "affects?": "ModifierEffect[]",
      "deprecated?": "ModifierDeprecation",
      "alias?": "ModifierLink",
    },
    Part: {
      "...": "Named",
      "+": "reject",
      "pattern?": "boolean",
      "selector?": "string",
      "modifiers?": "Modifier[]",
      "pseudoElements?": "PseudoElement[]",
      "states?": "State[]",
    },
    Property: {
      "...": "Named",
      "+": "reject",
      "composedFrom?": "CompositionOrigin[] >= 1",
      "syntax?": "string",
      "syntaxSource?": "'css' | 'authored'",
      "inherits?": "boolean",
      "inheritsSource?": "'css' | 'authored'",
      "initialValue?": "string",
      "initialValueSource?": "'css' | 'authored'",
    },
    Function: { "...": "Named", "+": "reject", parameters: "string[]", "result?": "string" },
    Condition: {
      "+": "reject",
      type: "'container' | 'supports' | 'media'",
      query: "string",
      "containerName?": "string",
      "description?": "string",
      "inheritedDescription?": "InheritedDescription",
    },
    Scope: {
      "+": "reject",
      prelude: "string",
      "description?": "string",
      "inheritedDescription?": "InheritedDescription",
    },
    ElementProfile: {
      "+": "reject",
      any: "boolean",
      allowed: "string[]",
      include: "string[]",
      exclude: "string[]",
      groups: "string[]",
      excludedGroups: "string[]",
    },
    ElementDeclaration: {
      "+": "reject",
      selection: "string",
      "profile?": "string",
      "description?": "string",
    },
    Elements: {
      "+": "reject",
      default: "ElementProfile",
      profiles: { "[string]": "ElementProfile" },
      "declarations?": "ElementDeclaration[]",
    },
    StructureNode: {
      "+": "reject",
      selector: "string",
      "name?": "string",
      children: "StructureNode[]",
      "cardinality?": "Cardinality",
      "scope?": "string",
      "variants?": "StructureVariant[]",
      "colocated?": "string",
      "description?": "string",
    },
    StructureVariant: { "+": "reject", "name?": "string", nodes: "StructureNode[]" },
    ProseSpan: { "+": "reject", start: "NonnegativeInteger", end: "NonnegativeInteger" },
    CustomScalarDescriptor: [
      { "+": "reject", kind: "'string' | 'boolean' | 'number' | 'integer'" },
      "|",
      { "+": "reject", kind: "'enum'", values: "string[]" },
    ],
    CustomValueDescriptor: [
      "CustomScalarDescriptor",
      "|",
      { "+": "reject", kind: "'list'", items: "CustomScalarDescriptor" },
    ],
    CustomBlockContract: {
      "+": "reject",
      identity: "string",
      revision: "number",
      placement: "'header' | 'body' | 'either'",
      value: "CustomValueDescriptor",
      "optional?": "boolean",
      "inlineTags?": "string[]",
    },
    CustomBlockIssue: {
      "+": "reject",
      reason: "'metadata' | 'placement' | 'missing' | 'syntax' | 'type' | 'enum' | 'integer'",
      range: "ProseSpan",
    },
    CustomBlockOccurrence: [
      {
        "+": "reject",
        tagName: "string",
        "canonicalName?": "string",
        rawText: "string",
        "range?": "ProseSpan",
        private: "boolean",
        state: "'untyped'",
        "syntaxKind?": "'record' | 'block' | 'modifier' | 'inline'",
      },
      "|",
      {
        "+": "reject",
        tagName: "string",
        canonicalName: "string",
        rawText: "string",
        "range?": "ProseSpan",
        private: "boolean",
        state: "'valid' | 'invalid'",
        declaration: { "+": "reject", identity: "string", revision: "number" },
        rawValue: "string",
        valueRange: "ProseSpan",
        placement: "'header' | 'body'",
        "value?": "string | boolean | FiniteNumber | (string | boolean | FiniteNumber)[]",
        "prose?": "string",
        issues: "CustomBlockIssue[]",
      },
    ],
    CustomBlocks: {
      "+": "reject",
      declarations: "CustomBlockContract[]",
      occurrences: "CustomBlockOccurrence[]",
    },
    WorkspaceReferenceScope: { "+": "reject", kind: "'workspace'" },
    SourceReferenceScope: { "+": "reject", kind: "'source'", sourceKey: "string" },
    ProviderReferenceScope: {
      "+": "reject",
      kind: "'provider'",
      providerId: "string",
      "sourceKey?": "string",
    },
    ReferenceMember: {
      "+": "reject",
      kind: "'modifier' | 'part' | 'wrapper' | 'state' | 'pseudo-element' | 'csspart' | 'slot' | 'property' | 'token' | 'function' | 'keyframes' | 'layer' | 'media' | 'supports' | 'container' | 'scope'",
      subject: "string",
    },
    RecordReference: {
      "+": "reject",
      scope: "WorkspaceReferenceScope | SourceReferenceScope | ProviderReferenceScope",
      "kind?": "'component' | 'utility' | 'declaration'",
      name: "string",
      "member?": "ReferenceMember",
    },
    UrlReference: { "+": "reject", url: "string" },
    ProseLink: {
      "+": "reject",
      start: "NonnegativeInteger",
      end: "NonnegativeInteger",
      label: "string",
      target: "RecordReference | UrlReference",
      status: "'resolved' | 'missing' | 'ambiguous' | 'unavailable'",
    },
    InheritedProseSource: {
      "+": "reject",
      name: "string",
      "file?": "string",
      "providerId?": "string",
    },
    InheritedDescription: {
      "...": "InheritedProseSource",
      "+": "reject",
      "private?": "boolean",
    },
    Membership: [
      {
        "+": "reject",
        status: "'resolved'",
        parent: {
          "+": "reject",
          name: "string",
          kind: "'component' | 'utility' | 'declaration'",
          "sourceKey?": "string",
          "providerId?": "string",
        },
        restricted: "boolean",
        implied: "boolean",
        reciprocal: "boolean",
        missingReciprocity: "boolean",
        conflict: "boolean",
        restrictionMismatch: "boolean",
      },
      "|",
      {
        "+": "reject",
        status: "'unresolved'",
        reason: "'conflict' | 'incomplete' | 'invalid'",
      },
    ],
    InheritedFields: {
      "+": "reject",
      "summary?": "InheritedProseSource",
      "remarks?": "InheritedProseSource",
      "deprecated?": "InheritedProseSource",
      "structureDescription?": "InheritedProseSource",
    },
    Prose: {
      "+": "reject",
      tag: "string",
      header: "string",
      text: "string",
      mode: "'plain' | 'markdown'",
      "links?": "ProseLink[]",
      span: "ProseSpan",
      "remarkKind?": "string",
      "enabled?": "boolean",
      "private?": "boolean",
      "inheritedFrom?": "InheritedProseSource",
      "field?": "'summary' | 'remarks'",
    },
    Example: {
      "+": "reject",
      text: "string",
      "labels?": "ExampleLabels",
      "private?": "boolean",
      "inheritedFrom?": "InheritedProseSource",
      "prose?": "Prose",
    },
    ProseItem: {
      "+": "reject",
      text: "string",
      "private?": "boolean",
      "inheritedFrom?": "InheritedProseSource",
    },
    Related: {
      "+": "reject",
      name: "string",
      "description?": "string",
      "private?": "boolean",
      "inheritedFrom?": "InheritedProseSource",
    },
    CompositionOrigin: {
      "+": "reject",
      name: "string",
      kind: "'component' | 'utility' | 'declaration'",
      sourceKey: "string",
      "providerId?": "string",
    },
    SelectorContext: [
      {
        "+": "reject",
        target: "CompositionOrigin",
        start: "NonnegativeInteger",
        end: "NonnegativeInteger",
      },
      ":",
      validSelectorContextRange,
    ],
    Annotation: {
      "+": "reject",
      ref: "FiniteNumber | string",
      text: "string",
      "private?": "boolean",
    },
    AnnotationReference: {
      "+": "reject",
      ref: "FiniteNumber | string",
      "text?": "string",
      "private?": "boolean",
      "attachment?": "'record' | 'css'",
    },
    MemberOf: { "+": "reject", component: "string", private: "boolean" },
    MemberDeclaration: { "+": "reject", name: "string", private: "boolean" },
    Source: {
      "+": "reject",
      "file?": "string",
      "line?": "FiniteNumber",
      "column?": "FiniteNumber",
      "binding?": {
        "+": "reject",
        name: "string",
        kind: "'component' | 'composition'",
        exportedNames: "string[]",
      },
    },
    SourcePosition: { "+": "reject", line: "number.integer >= 1", column: "number.integer >= 1" },
    CssSourceSpan: { "+": "reject", start: "SourcePosition", end: "SourcePosition" },
    CssDocEntry: {
      "+": "reject",
      name: "string",
      "extends?": "string",
      "inheritance?": {
        "+": "reject",
        status: "'resolved' | 'missing' | 'ambiguous' | 'cycle' | 'unavailable'",
      },
      "inheritedFrom?": "InheritedProseSource",
      "inheritedFields?": "InheritedFields",
      "privateFields?": "('summary' | 'remarks' | 'deprecated' | 'structureDescription')[]",
      kind: "'component' | 'utility' | 'declaration'",
      "className?": "string",
      modifiers: "Modifier[]",
      parts: "Part[]",
      shadowParts: "Part[]",
      pseudoElements: "PseudoElement[]",
      states: "State[]",
      slots: "Named[]",
      todos: "string[]",
      tokenProse: "ProseItem[]",
      cssPropertiesConsumed: "Named[]",
      cssPropertiesDeclared: "Property[]",
      functions: "Function[]",
      animations: "Named[]",
      layers: "Named[]",
      conditions: "Condition[]",
      scopes: "Scope[]",
      examples: "Example[]",
      annotations: "Annotation[]",
      refs: "(FiniteNumber | string | AnnotationReference)[]",
      decorators: "('readonly' | 'preventExtensions' | 'sealed' | 'frozen')[]",
      related: "Related[]",
      "selectorContexts?": "SelectorContext[]",
      "summary?": "string",
      "remarks?": "string",
      "releaseStage?": "string",
      "visibility?": "'public' | 'internal'",
      "since?": "string",
      "group?": "string",
      "global?": "boolean",
      "prose?": "Prose[]",
      "structure?": "StructureNode[]",
      "structureVariants?": "StructureVariant[]",
      "structureDescription?": "string",
      "deprecated?": "string",
      "deprecatedReplacement?": "string",
      "memberOf?": "MemberOf",
      "memberOfDeclarations?": "MemberOf[]",
      "memberOfInvalid?": "boolean",
      "membership?": "Membership",
      "members?": "string[]",
      "memberDeclarations?": "MemberDeclaration[]",
      "elements?": "Elements",
      "source?": "Source",
      "customBlocks?": { "[string]": "string[]" },
      "customBlockData?": "CustomBlocks",
    },
    CssDocModel: "CssDocEntry[]",
    CssDocModelSnapshot: {
      "+": "reject",
      modelSchemaVersion: `'${CSSDOC_MODEL_SCHEMA_VERSION}'`,
      entries: "CssDocModel",
    },
  },
  {
    exactOptionalPropertyTypes: false,
    toJsonSchema: {
      target: "draft-07",
      useRefs: true,
      fallback: modelJsonSchemaFallback,
    },
  },
).export();

/** Removes readonly modifiers recursively for comparison with ArkType inference. */
type Mutable<T> =
  T extends ReadonlyArray<infer Item>
    ? Array<Mutable<Item>>
    : T extends object
      ? { -readonly [Key in keyof T as Key extends number ? string : Key]: Mutable<T[Key]> }
      : T;
/** ArkType's inferred entry shape used to verify model-interface parity. */
type RuntimeEntry = typeof model.CssDocEntry.infer;
/* oxlint-disable typescript/no-unnecessary-type-parameters -- Fresh generic signatures distinguish exact types, including optional-field drift. */
/** Evaluates to true only when two types are mutually assignable. */
type Equal<Left, Right> =
  (<T>() => T extends Left ? 1 : 2) extends <T>() => T extends Right ? 1 : 2 ? true : false;
/* oxlint-enable typescript/no-unnecessary-type-parameters */
/** Preserves runtime inference only when it exactly matches the public entry model. */
type CheckedRuntimeEntry =
  Equal<Mutable<CssDocEntry>, RuntimeEntry> extends true ? RuntimeEntry : never;
/** Compiled validator for complete serialized documentation models. */
const validateModel = model.CssDocModel;
/** Compiled validator for versioned serialized documentation snapshots. */
const validateModelSnapshot = model.CssDocModelSnapshot;

/** A published, versioned snapshot of the documentation model. */
export interface CssDocModelSnapshot {
  /** Format version, independent of the package version and JSON Schema draft. */
  modelSchemaVersion: typeof CSSDOC_MODEL_SCHEMA_VERSION;
  /** Serialized documentation records. */
  entries: CssDocEntry[];
}

/**
 * Validate a model without transforming it. Schema inference must stay compatible with the
 * documented model interfaces in both directions, including their optional field names.
 *
 * @param value - An untrusted model snapshot.
 * @returns Validated entries or errors with their model paths.
 */
export function validateCssDocModel(value: unknown): CssDocEntry[] | ArkErrors {
  const result = validateModel(value);
  if (result instanceof ArkErrors) return result;
  const entries: CheckedRuntimeEntry[] = result;
  return entries;
}

/**
 * Validate a versioned published model snapshot.
 *
 * @param value - An untrusted model snapshot.
 * @returns A validated snapshot or errors with their model paths.
 */
export function validateCssDocModelSnapshot(value: unknown): CssDocModelSnapshot | ArkErrors {
  const result = validateModelSnapshot(value);
  if (result instanceof ArkErrors) return result;
  return result;
}

/**
 * Generate the interchange schemas using this scope's draft-07 export policy.
 *
 * @returns Schemas for a single record and the whole model.
 * @throws If an unsupported runtime constraint is added without a faithful JSON representation.
 */
export function createModelJsonSchemas(): { entry: JsonSchema; model: JsonSchema } {
  return {
    entry: model.CssDocEntry.toJsonSchema(),
    model: {
      ...model.CssDocModelSnapshot.toJsonSchema(),
      title: "cssdoc model",
      description:
        "A versioned @cssdoc/core documentation model snapshot: one entry per documented CSS record.",
    },
  };
}
