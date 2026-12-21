import {
  parseStructureRecordRef as parseBaseStructureRecordRef,
  type StructureNode,
} from "@cssdoc/core";
import type { RecordInfo } from "@cssdoc/index";
import {
  ASTERISK_CHAR,
  AT_CHAR,
  COLON_CHAR,
  CSS_CLASS_REFERENCE,
  CSSDOC_STRUCTURE_RECORD_KIND,
  DOT_CHAR,
  type NamedRegExp,
} from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import type { RecordModelContext } from "./record-context.ts";
import { stripDot } from "./selector-matching.ts";

/** Recognizes class and ID selector prefixes. */
const SELECTOR_PREFIX: RegExp = /^[.#]/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches class references in selector text. */
const CLASS_REFERENCE = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;

/**
 * Match a class name against a `structureIgnore` pattern — a literal name or a simple glob where `*`
 * stands for any run of characters (e.g. `util-*`, `*--legacy`, `*`). Matched literally otherwise.
 */
const globMatch = (pattern: string, value: string): boolean => {
  if (!pattern.includes(ASTERISK_CHAR)) return pattern === value;
  const re: RegExp = new RegExp(
    `^${pattern
      .split(ASTERISK_CHAR)
      .map((part) => RegExp.escape(part))
      .join(".*")}$`,
    "u",
  );
  return re.test(value);
};

/** Reuses the shared typed structure-reference kind pattern. */
const STRUCTURE_REF_KIND: RegExp = CSSDOC_STRUCTURE_RECORD_KIND;
/** Parses a typed structure reference with a custom-media profile. */
const TYPED_CUSTOM_MEDIA =
  /^(?<kind>component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["aspects/structure.TYPED_CUSTOM_MEDIA"]
  >;
/** Parses a shorthand structure reference with a custom-media profile. */
const SHORTHAND_CUSTOM_MEDIA =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["aspects/structure.SHORTHAND_CUSTOM_MEDIA"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Stores the parsed identity and optional profile of a structure reference. */
type StructureRecordRef = { kind?: string; name: string; profile?: string; private?: boolean };

/** Tracks known selectors, visited references, and diagnostics during structure checks. */
interface StructureValidationContext {
  info: RecordInfo;
  siblingNameKinds: Map<string, Set<string>>;
  siblingByClassName: Map<string, Set<string>>;
  siblingNames: Set<string>;
  structureIgnore: readonly string[];
  known: Set<string>;
  prefix: string;
  seen: Set<string>;
  seenRefs: Set<string>;
  out: Diagnostic[];
}

/** Returns each structure variant as a validation root group. */
export function structureGroups(info: RecordInfo): StructureNode[][] {
  return info.entry.structureVariants?.length
    ? info.entry.structureVariants.map((variant) => variant.nodes)
    : [info.entry.structure ?? []];
}

/** Extracts class names from a selector string. */
function structureClasses(selector: string): string[] {
  return [...selector.matchAll(CLASS_REFERENCE)].map((match) => match[1]);
}

/** Checks recursively whether a structure subtree contains a class. */
function structureHasClass(nodes: StructureNode[], className: string): boolean {
  return nodes.some(
    (node) =>
      structureClasses(node.selector).includes(className) ||
      structureHasClass(node.children, className) ||
      (node.variants ?? []).some((variant) => structureHasClass(variant.nodes, className)),
  );
}

/** Builds the class names recognized in a record structure. */
function structureKnownClasses(info: RecordInfo, context: RecordModelContext): Set<string> {
  const { entry } = info;
  const known = new Set<string>([
    ...(entry.className ? [stripDot(entry.className)] : []),
    ...context.siblingClasses,
    ...entry.parts.flatMap((part) => [
      stripDot(part.name),
      ...(part.selector ? structureClasses(part.selector) : []),
      ...(part.modifiers ?? []).map((modifier) => modifier.name),
    ]),
    ...[...info.authoredParts.values()].flatMap((selector) => structureClasses(selector)),
    ...entry.shadowParts.map((part) => stripDot(part.name)),
    ...entry.states.map((state) => state.name),
    ...entry.modifiers.map((modifier) => modifier.name),
    ...entry.slots.map((slot) => slot.name),
  ]);
  addStructureRootClasses(info, known);
  return known;
}

/** Adds authored root qualifiers when a structure contains this record's class. */
function addStructureRootClasses(info: RecordInfo, known: Set<string>): void {
  const selfClass = info.entry.className && stripDot(info.entry.className);
  if (!selfClass) return;
  for (const root of structureGroups(info).flat()) {
    if (!structureHasClass(root.children, selfClass)) continue;
    for (const className of structureClasses(root.selector)) known.add(className);
  }
}

/** Initializes state for validating one record's structure tree. */
function structureValidationContext(
  info: RecordInfo,
  context: RecordModelContext,
  out: Diagnostic[],
): StructureValidationContext {
  const own = info.entry.className ? stripDot(info.entry.className) : "";
  const prefix =
    info.entry.name && own.endsWith(info.entry.name)
      ? own.slice(0, own.length - info.entry.name.length)
      : "";
  return {
    info,
    siblingNameKinds: context.siblingNameKinds,
    siblingByClassName: context.siblingByClassName,
    siblingNames: context.siblingNames,
    structureIgnore: context.structureIgnore,
    known: structureKnownClasses(info, context),
    prefix,
    seen: new Set<string>(),
    seenRefs: new Set<string>(),
    out,
  };
}

/** Creates a record-scoped structure diagnostic. */
export function structureWarning(
  info: RecordInfo,
  rule: string,
  message: string,
  data?: Diagnostic["data"],
  tag?: string,
): Diagnostic {
  const tagSpan = tag
    ? info.authoredDocTags?.find((authoredTag) => authoredTag.canonicalName === tag)?.span
    : undefined;
  return warn({
    aspect: "record",
    rule,
    message,
    record: info.entry.name,
    span: tagSpan ?? info.span,
    ...(tag === undefined ? {} : { tag }),
    ...(data ? { data } : {}),
  });
}

/** Checks that a co-located selector names a known component unambiguously. */
function coLocatedDiagnostics(node: StructureNode, context: StructureValidationContext): void {
  if (!node.colocated) return;
  const key = `colocated:${node.colocated}`;
  if (context.seenRefs.has(key)) return;
  context.seenRefs.add(key);
  const kinds =
    context.siblingByClassName.get(node.colocated) ?? context.siblingNameKinds.get(node.colocated);
  const name = node.colocated.replace(SELECTOR_PREFIX, "");
  if (!kinds?.size) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure co-locates "${node.colocated}" via :is(), but no documented record with selector "${node.colocated}" was found.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (!kinds.has("component")) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure co-locates "${node.colocated}" via :is(), but "${node.colocated}" isn't documented as a component.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (kinds.size > 1) {
    context.out.push(
      structureWarning(
        context.info,
        "ambiguous-reference",
        `${AT_CHAR}structure :is() co-location "${node.colocated}" is ambiguous across kinds (${[...kinds].toSorted().join(", ")}); use a typed ref like ${AT_CHAR}component ${name}.`,
        undefined,
        "structure",
      ),
    );
  }
}

/** Checks that a typed structure reference resolves to a documented record. */
function recordReferenceDiagnostics(
  node: StructureNode,
  ref: StructureRecordRef,
  context: StructureValidationContext,
): void {
  const key = `${ref.kind ?? ASTERISK_CHAR}${COLON_CHAR}${ref.name}${COLON_CHAR}${ref.profile ?? ""}`;
  if (context.seenRefs.has(key)) return;
  context.seenRefs.add(key);
  const kinds = context.siblingNameKinds.get(ref.name);
  if (!kinds?.size) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure references "${node.selector}", but no documented record named "${ref.name}" was found.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (ref.kind) {
    if (!kinds.has(ref.kind)) {
      context.out.push(
        structureWarning(
          context.info,
          "reference-not-found",
          `${AT_CHAR}structure references "${node.selector}", but "${ref.name}" isn't documented as kind "${ref.kind}".`,
          undefined,
          "structure",
        ),
      );
    }
    return;
  }
  if (kinds.size > 1) {
    context.out.push(
      structureWarning(
        context.info,
        "ambiguous-reference",
        `${AT_CHAR}structure reference "${node.selector}" is ambiguous across kinds (${[...kinds].toSorted().join(", ")}); use a typed ref like ${AT_CHAR}component ${ref.name}.`,
        undefined,
        "structure",
      ),
    );
  }
}

/** Checks whether a structure class is known or explicitly ignored. */
function structureClassIsKnown(className: string, context: StructureValidationContext): boolean {
  const isSibling =
    context.prefix !== "" &&
    className.startsWith(context.prefix) &&
    context.siblingNames.has(className.slice(context.prefix.length));
  return (
    context.seen.has(className) ||
    context.known.has(className) ||
    isSibling ||
    context.structureIgnore.some((pattern) => globMatch(pattern, className))
  );
}

/** Reports class selectors absent from the record and its documented members. */
function structureClassDiagnostics(node: StructureNode, context: StructureValidationContext): void {
  for (const match of node.selector.matchAll(CLASS_REFERENCE)) {
    const className = match[1];
    if (structureClassIsKnown(className, context)) continue;
    context.seen.add(className);
    context.out.push(
      structureWarning(
        context.info,
        "structure-unknown-selector",
        `${AT_CHAR}structure references "${DOT_CHAR}${className}", which isn't the component class or a documented member (add it, or list it under ruleOptions.structureIgnore).`,
        { maskedName: className },
        "structure",
      ),
    );
  }
}

/** Recursively validates structure nodes, references, and variants. */
function walkStructure(nodes: StructureNode[], context: StructureValidationContext): void {
  for (const node of nodes) {
    coLocatedDiagnostics(node, context);
    const ref = parseStructureRecordRef(node.selector);
    if (ref) {
      recordReferenceDiagnostics(node, ref, context);
      walkStructure(node.children, context);
      continue;
    }
    structureClassDiagnostics(node, context);
    walkStructure(node.children, context);
    for (const variant of node.variants ?? []) walkStructure(variant.nodes, context);
  }
}

/** Validates all structure variants for one record. */
export function structureDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
  out: Diagnostic[],
): void {
  if (!info.entry.structure?.length && !info.entry.structureVariants?.length) return;
  const validation = structureValidationContext(info, context, out);
  for (const roots of structureGroups(info)) walkStructure(roots, validation);
}

/** Parses custom-media and shorthand structure record references. */
function parseStructureRecordRef(selector: string): StructureRecordRef | undefined {
  const base = parseBaseStructureRecordRef(selector);
  if (base) return base;
  if (!selector.startsWith(AT_CHAR)) return undefined;
  const raw = selector.slice(1).trim();
  if (!raw) return undefined;

  const typedCustomMedia = TYPED_CUSTOM_MEDIA.exec(raw);
  if (typedCustomMedia?.groups.kind && typedCustomMedia.groups.identifier) {
    return {
      kind: typedCustomMedia.groups.kind === "name" ? "component" : typedCustomMedia.groups.kind,
      name: typedCustomMedia.groups.identifier,
      profile: typedCustomMedia.groups.profile,
      private: Boolean(typedCustomMedia.groups.restricted),
    };
  }

  const shorthandCustomMedia = SHORTHAND_CUSTOM_MEDIA.exec(raw);
  if (shorthandCustomMedia?.groups.identifier) {
    if (STRUCTURE_REF_KIND.test(shorthandCustomMedia.groups.identifier)) return undefined;
    return {
      name: shorthandCustomMedia.groups.identifier,
      profile: shorthandCustomMedia.groups.profile,
      private: Boolean(shorthandCustomMedia.groups.restricted),
    };
  }

  return undefined;
}

/**
 * Whether a `@structure` tree references a class (a plain `.class` selector, a comma-list alternative,
 * or `:is()` co-location) or a record name (an `@component <name>` at-rule ref) anywhere in the tree.
 * Used to check that a `private` `@memberOf` member is actually contained in its declared parent's own
 * structure — the two facts should agree.
 */
function structureReferences(
  nodes: readonly StructureNode[],
  className: string | undefined,
  recordName: string,
): boolean {
  return nodes.some((node) => {
    if ([...node.selector.matchAll(CLASS_REFERENCE)].some((m) => m[1] === className)) return true;
    if (node.colocated && node.colocated.replace(SELECTOR_PREFIX, "") === className) return true;
    const ref = parseStructureRecordRef(node.selector);
    if (ref && ref.name === recordName) return true;
    if ((node.variants ?? []).some((v) => structureReferences(v.nodes, className, recordName))) {
      return true;
    }
    return structureReferences(node.children, className, recordName);
  });
}

/** Checks a parent's structure for a child's selector or record reference. */
export function parentStructureReferences(parent: RecordInfo, member: RecordInfo): boolean {
  const roots = parent.entry.structureVariants?.length
    ? parent.entry.structureVariants.flatMap((variant) => variant.nodes)
    : (parent.entry.structure ?? []);
  return structureReferences(
    roots,
    member.entry.className ? stripDot(member.entry.className) : undefined,
    member.entry.name,
  );
}
