import { type NamedRegExp, CSSDOC_STRUCTURE_RECORD_KIND } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { CssDocEntry, CssRecordKind, StructureNode } from "./model.ts";
import { isCssRecordKind } from "./record-kind.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches a typed record reference to a custom-media profile in a structure selector. */
const TYPED_STRUCTURE_MEDIA =
  /^@(?<kind>component|name|utility|declaration)[ \t]+(?<identifier>[A-Za-z][\w\-]*)[ \t]*\([ \t]*(?<profile>--[A-Za-z][\w\-]*)[ \t]*\)$/u as NamedRegExp<
    LocalCaptureNames["custom-media.TYPED_STRUCTURE_MEDIA"]
  >;
/** Matches an untyped record reference to a custom-media profile in a structure selector. */
const UNTYPED_STRUCTURE_MEDIA =
  /^@(?<identifier>[A-Za-z][\w\-]*)[ \t]*\([ \t]*(?<profile>--[A-Za-z][\w\-]*)[ \t]*\)$/u as NamedRegExp<
    LocalCaptureNames["custom-media.UNTYPED_STRUCTURE_MEDIA"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches reserved structure record-kind names. */
const STRUCTURE_RECORD_KIND: RegExp = CSSDOC_STRUCTURE_RECORD_KIND;

/** Resolves the `@name` alias to the canonical component record kind. */
function canonicalRecordKind(kind: string): CssRecordKind | undefined {
  if (kind === "name") return "component";
  if (isCssRecordKind(kind)) {
    return kind;
  }
  return undefined;
}

/** One `@structure` selector that references a custom-media profile. */
export interface StructureCustomMediaRef {
  /** The source record that contains the `@structure` node. */
  sourceRecord: string;
  /** The source record kind. */
  sourceKind: CssRecordKind;
  /** The raw selector, e.g. `@component nav (--top-nav)`. */
  selector: string;
  /** The referenced record name, e.g. `nav`. */
  record: string;
  /** The referenced record kind when authored in typed form. */
  recordKind?: CssRecordKind;
  /** The custom-media profile token, e.g. `--top-nav`. */
  profile: string;
}

/** Options for {@link buildCustomMediaDeclarations}. */
export interface BuildCustomMediaOptions {
  /**
   * Resolve each profile's declaration value. Defaults to `true`.
   *
   * Return a media query list string (for example `(width >= 64rem)`), `true`, or `false`.
   */
  resolveValue?: (
    profile: string,
    refs: readonly StructureCustomMediaRef[],
  ) => string | boolean | undefined;
  /**
   * Sort declarations by profile name (default `true`) for stable output.
   */
  sort?: boolean;
}

/** Parses a typed or untyped structure selector that references a profile. */
function parseStructureCustomMediaSelector(selector: string): {
  record: string;
  recordKind?: CssRecordKind;
  profile: string;
} | null {
  const typed = TYPED_STRUCTURE_MEDIA.exec(selector);
  if (typed) {
    const recordKind = canonicalRecordKind(typed[1]);
    if (!recordKind) return null;
    return {
      record: typed[2],
      recordKind,
      profile: typed[3],
    };
  }
  const untyped = UNTYPED_STRUCTURE_MEDIA.exec(selector);
  if (!untyped) return null;
  // Guard malformed `@component (--x)` and peers from being treated as untyped record names.
  if (STRUCTURE_RECORD_KIND.test(untyped[1])) return null;
  return { record: untyped[1], profile: untyped[2] };
}

/**
 * Extract custom-media profile references from structure trees, including nested nodes and variants.
 *
 * @param entries - Records whose structure trees to inspect.
 * @returns References in traversal order, including repeated references to the same profile.
 */
export function structureCustomMediaRefs(
  entries: readonly CssDocEntry[],
): StructureCustomMediaRef[] {
  const out: StructureCustomMediaRef[] = [];
  const visit = (source: CssDocEntry, nodes: readonly StructureNode[]): void => {
    for (const node of nodes) {
      const parsed = parseStructureCustomMediaSelector(node.selector);
      if (parsed) {
        out.push({
          sourceRecord: source.name,
          sourceKind: source.kind,
          selector: node.selector,
          record: parsed.record,
          recordKind: parsed.recordKind,
          profile: parsed.profile,
        });
      }
      if (node.children.length > 0) visit(source, node.children);
      for (const variant of node.variants ?? []) visit(source, variant.nodes);
    }
  };
  for (const entry of entries) {
    if (!entry.structure?.length) continue;
    visit(entry, entry.structure);
  }
  return out;
}

/**
 * Compile profile references found in `@structure` into CSS `@custom-media` declarations.
 *
 * Profiles default to `true` so the declaration is valid CSS immediately:
 *
 * `@custom-media --top-nav true;`
 *
 * The resolver receives all references to each profile. An empty or whitespace-only string omits that
 * profile; an `undefined` result uses `true`. Declarations are sorted by profile by default.
 *
 * @param entries - Records whose structure trees contain profile references.
 * @param options - Profile value resolution and declaration ordering.
 * @returns CSS declarations with a trailing newline, or an empty string when none are emitted.
 */
export function buildCustomMediaDeclarations(
  entries: readonly CssDocEntry[],
  options: BuildCustomMediaOptions = {},
): string {
  const refs = structureCustomMediaRefs(entries);
  if (refs.length === 0) return "";
  return renderCustomMediaDeclarations(groupCustomMediaRefs(refs), options);
}

/** Groups structure references by custom-media profile while retaining their order. */
function groupCustomMediaRefs(
  refs: readonly StructureCustomMediaRef[],
): Map<string, StructureCustomMediaRef[]> {
  return Map.groupBy(refs, (ref) => ref.profile);
}

/** Formats resolved profile declarations in the requested order. */
function renderCustomMediaDeclarations(
  byProfile: Map<string, StructureCustomMediaRef[]>,
  options: BuildCustomMediaOptions,
): string {
  const names =
    (options.sort ?? true)
      ? [...byProfile.keys()].toSorted((a, b) => a.localeCompare(b))
      : [...byProfile.keys()];
  const lines: string[] = [];
  for (const profile of names) {
    const value = options.resolveValue?.(profile, byProfile.get(profile) ?? []) ?? true;
    const declaration = customMediaDeclaration(profile, value);
    if (declaration) lines.push(declaration);
  }
  return lines.length > 0 ? `${lines.join("\n")}\n` : "";
}

/** Formats a profile and resolved query as a CSS custom-media declaration. */
function customMediaDeclaration(profile: string, value: string | boolean): string | undefined {
  const query = typeof value === "string" ? value.trim() : value ? "true" : "false";
  return query ? `@custom-media ${profile} ${query};` : undefined;
}
