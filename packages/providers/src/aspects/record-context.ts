import { parseReference } from "@cssdoc/core";
import {
  resolveInheritanceGraph,
  type CssDocIndex,
  type InheritanceResolution,
  type RecordInfo,
  type ReferenceLookup,
} from "@cssdoc/index";
import { WORD_BOUNDARY } from "@cssdoc/regex";

import { resolveRuleOptions, type ResolvedNaming, type RuleOptions } from "../types.ts";
import { stripDot } from "./selector-matching.ts";

/** Holds sibling indexes and lookup data for record diagnostics. */
export interface RecordModelContext {
  siblingIndex: CssDocIndex;
  referenceLookup: ReferenceLookup;
  effectLookup?: ReferenceLookup;
  inheritance: ReadonlyMap<RecordInfo, InheritanceResolution>;
  membership: {
    conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
    reciprocity: "infer" | "require";
  };
  releaseStages: ReadonlySet<string>;
  naming?: ResolvedNaming;
  structureIgnore: readonly string[];
  sameKindCounts: Map<string, number>;
  nameKinds: Map<string, Set<string>>;
  siblingNameCounts: Map<string, number>;
  siblingNameKinds: Map<string, Set<string>>;
  siblingMemberClaims: Map<string, RecordInfo[]>;
  siblingByClassName: Map<string, Set<string>>;
  siblingClasses: Set<string>;
  siblingNames: Set<string>;
  disallowedKeyword: (value: string) => string | undefined;
}

/** Adds a record kind to a name's kind set. */
function addKind(map: Map<string, Set<string>>, name: string, kind: string): void {
  const kinds = map.get(name) ?? new Set<string>();
  kinds.add(kind);
  map.set(name, kinds);
}

/** Groups parent claims by their parsed target name. */
function addMemberClaims(map: Map<string, RecordInfo[]>, info: RecordInfo): void {
  for (const declaration of info.entry.memberDeclarations ?? []) {
    const parsed = parseReference(declaration.name);
    if (!parsed.ok) continue;
    const { name } = parsed.reference;
    const claims = map.get(name) ?? [];
    claims.push(info);
    map.set(name, claims);
  }
}

/** Resolves membership policy values for record model diagnostics. */
function resolvedMembership(options: RuleOptions | undefined): RecordModelContext["membership"] {
  return resolveRuleOptions(options).membership;
}

/** Builds cross-record lookup data for model diagnostics. */
export function recordModelContext(
  index: CssDocIndex,
  naming: ResolvedNaming | undefined,
  structureIgnore: readonly string[],
  siblingIndex: CssDocIndex,
  options: RuleOptions | undefined,
  referenceLookup: ReferenceLookup | undefined,
): RecordModelContext {
  const sameKindCounts = new Map<string, number>();
  const nameKinds = new Map<string, Set<string>>();
  for (const info of index.records) {
    const key = `${info.entry.kind}:${info.entry.name}`;
    sameKindCounts.set(key, (sameKindCounts.get(key) ?? 0) + 1);
    addKind(nameKinds, info.entry.name, info.entry.kind);
  }
  const siblingNameCounts = new Map<string, number>();
  const siblingNameKinds = new Map<string, Set<string>>();
  const siblingMemberClaims = new Map<string, RecordInfo[]>();
  const siblingByClassName = new Map<string, Set<string>>();
  for (const info of siblingIndex.records) {
    siblingNameCounts.set(info.entry.name, (siblingNameCounts.get(info.entry.name) ?? 0) + 1);
    addKind(siblingNameKinds, info.entry.name, info.entry.kind);
    addKind(siblingByClassName, info.entry.className, info.entry.kind);
    addMemberClaims(siblingMemberClaims, info);
  }
  const ruleOptions = resolveRuleOptions(options);
  const lookup = referenceLookup ?? {
    workspace: { complete: true, sources: [{ index: siblingIndex }] },
  };
  return {
    siblingIndex,
    referenceLookup: lookup,
    inheritance: resolveInheritanceGraph(lookup, index.records),
    membership: resolvedMembership(options),
    releaseStages: index.releaseStages,
    naming,
    structureIgnore,
    sameKindCounts,
    nameKinds,
    siblingNameCounts,
    siblingNameKinds,
    siblingMemberClaims,
    siblingByClassName,
    siblingClasses: new Set(siblingIndex.records.map((r) => stripDot(r.entry.className))),
    siblingNames: new Set(
      siblingIndex.records.flatMap((r) => (r.entry.kind === "component" ? [r.entry.name] : [])),
    ),
    disallowedKeyword: (value) => disallowedRecordKeyword(value, ruleOptions),
  };
}

/** Finds the first reset keyword disallowed by the active rule options. */
function disallowedRecordKeyword(
  value: string,
  options: ReturnType<typeof resolveRuleOptions>,
): string | undefined {
  const keywords =
    options.sealed.mode === "compat"
      ? ["unset", "initial"]
      : [
          "unset",
          "initial",
          "revert",
          "revert-layer",
          ...(options.values.allowInherit ? [] : ["inherit"]),
        ];
  return keywords.find((keyword) =>
    new RegExp(`${WORD_BOUNDARY.source}${keyword}${WORD_BOUNDARY.source}`, "u").test(value),
  );
}
