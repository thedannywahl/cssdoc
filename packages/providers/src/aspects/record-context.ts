import type { CssDocEntry } from "@cssdoc/core";
import {
  resolveInheritanceGraph,
  resolveMembershipGraph,
  type CssDocIndex,
  type InheritanceResolution,
  type MembershipResolution,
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
  membershipGraph: ReadonlyMap<RecordInfo, MembershipResolution>;
  membershipByEntry: ReadonlyMap<CssDocEntry, MembershipResolution>;
  releaseStages: ReadonlySet<string>;
  naming?: ResolvedNaming;
  structureIgnore: readonly string[];
  sameKindCounts: Map<string, number>;
  nameKinds: Map<string, Set<string>>;
  siblingNameCounts: Map<string, number>;
  siblingNameKinds: Map<string, Set<string>>;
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

/** Indexes membership by entry, marking entries shared by multiple records incomplete. */
function membershipByEntry(
  graph: ReadonlyMap<RecordInfo, MembershipResolution>,
): Map<CssDocEntry, MembershipResolution> {
  const result = new Map<CssDocEntry, MembershipResolution>();
  for (const [record, resolution] of graph) {
    const previous = result.get(record.entry);
    result.set(
      record.entry,
      previous
        ? {
            status: "unresolved",
            reason: "incomplete",
            claims: [...previous.claims, ...resolution.claims],
          }
        : resolution,
    );
  }
  return result;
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
  const siblingByClassName = new Map<string, Set<string>>();
  for (const info of siblingIndex.records) {
    siblingNameCounts.set(info.entry.name, (siblingNameCounts.get(info.entry.name) ?? 0) + 1);
    addKind(siblingNameKinds, info.entry.name, info.entry.kind);
    if (info.entry.className) addKind(siblingByClassName, info.entry.className, info.entry.kind);
  }
  const ruleOptions = resolveRuleOptions(options);
  const lookup = referenceLookup ?? {
    workspace: { complete: true, sources: [{ index: siblingIndex }] },
  };
  const membershipGraph = resolveMembershipGraph(lookup, ruleOptions.membership);
  return {
    siblingIndex,
    referenceLookup: lookup,
    inheritance: resolveInheritanceGraph(lookup, index.records),
    membershipGraph,
    membershipByEntry: membershipByEntry(membershipGraph),
    releaseStages: index.releaseStages,
    naming,
    structureIgnore,
    sameKindCounts,
    nameKinds,
    siblingNameCounts,
    siblingNameKinds,
    siblingByClassName,
    siblingClasses: new Set(
      siblingIndex.records.flatMap((r) => (r.entry.className ? [stripDot(r.entry.className)] : [])),
    ),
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
