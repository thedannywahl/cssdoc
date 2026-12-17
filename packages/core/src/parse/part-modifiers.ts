import { generate, ident, type CssNode } from "css-tree";
import type { ChildNode, Rule } from "postcss";

import type { ParsedDoc } from "../grammar.ts";
import type { CssModifier, CssPart, ParseOptions } from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { classSelector, selectorKey } from "../selector-identity.ts";
import type { Collected } from "./collectors.ts";
import { partSurfaceBranches } from "./part-pseudo-selectors.ts";
import {
  partOwnsCompound,
  partSurfaceCandidates,
  selectorCompounds,
} from "./part-surface-ownership.ts";

/** Finds parts independently evidenced by a complete selector compound. */
function independentParts(
  parts: readonly CssPart[],
  compounds: readonly CssNode[][],
): Set<CssPart> {
  return new Set(
    parts.filter((part) => {
      const owner = selectorKey(part.selector ?? classSelector(part.name), "part");
      if (owner.status !== "valid") return false;
      return compounds.some((compound) => {
        const key = selectorKey(compound.map((node) => generate(node)).join(""), "part");
        return key.status === "valid" && key.key === owner.key;
      });
    }),
  );
}

/** Classifies one non-suffix modifier selector using the active convention. */
function modifierFromNode(node: CssNode, matcher: ModifierMatcher): CssModifier | undefined {
  const selector = generate(node);
  if (node.type === "ClassSelector") {
    const hit = matcher.chainedModifierForClass(ident.decode(node.name));
    if (!hit) return undefined;
    return { ...hit, ...(selector === classSelector(hit.name) ? {} : { selector }) };
  }
  if (node.type !== "AttributeSelector" || matcher.convention.structure !== "attribute") {
    return undefined;
  }
  const hits = matcher.modifiersIn(`.cssdoc-owner${selector}`, "cssdoc-owner");
  return hits.length === 1 ? { ...hits[0], selector } : undefined;
}

/** Evidence and convention used while associating modifier selectors with parts. */
interface PartModifierContext {
  parts: CssPart[];
  independent: Set<CssPart>;
  matcher: ModifierMatcher;
  root: string | undefined;
}

/** Classifies candidates without treating independently evidenced parts as modifiers. */
function eligibleModifier(
  node: CssNode,
  { independent, matcher, root }: PartModifierContext,
): { modifier: CssModifier; key: string } | undefined {
  const modifier = modifierFromNode(node, matcher);
  if (!modifier) return undefined;
  const key = selectorKey(modifier.selector ?? classSelector(modifier.name), "modifier");
  if (key.status !== "valid" || root === key.key) return undefined;
  if ([...independent].some((part) => partOwnsCompound(part, [node], matcher))) return undefined;
  return { modifier, key: key.key };
}

/** Collects one candidate when its owner and CSS identity are unique. */
function addPartModifier(
  node: CssNode,
  other: CssNode[],
  context: PartModifierContext,
  description: string | undefined,
): void {
  const { parts, independent, matcher } = context;
  const candidate = eligibleModifier(node, context);
  if (!candidate) return;
  const owners = parts.filter(
    (part) => independent.has(part) && partOwnsCompound(part, other, matcher),
  );
  if (owners.length !== 1) return;
  const part = owners[0];
  if (hasModifier(part, candidate.key, matcher)) return;
  (part.modifiers ??= []).push({ ...candidate.modifier, ...(description ? { description } : {}) });
}

/** Checks a part's existing modifier identities. */
function hasModifier(part: CssPart, key: string, matcher: ModifierMatcher): boolean {
  return Boolean(
    part.modifiers?.some((existing) => {
      const current = selectorKey(
        existing.selector ?? matcher.selectorFor(existing.name),
        "modifier",
      );
      return current.status === "valid" && current.key === key;
    }),
  );
}

/** Finds source rules matching CSS-backed modifier identities on uniquely owned parts. */
export function partModifierOccurrences(
  nodes: readonly ChildNode[],
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
): Array<{ part: CssPart; modifier: CssModifier; rule: Rule }> {
  const occurrences: Array<{ part: CssPart; modifier: CssModifier; rule: Rule }> = [];
  for (const { branch, rule } of partSurfaceBranches(nodes, interpolations, generatedRoot)) {
    const candidates = selectorCompounds(branch).flatMap((compound) =>
      partSurfaceCandidates(compound),
    );
    for (const { node, other } of candidates) {
      const found = matchingPartModifier(node, other, parts, matcher);
      if (found) occurrences.push({ ...found, rule });
    }
  }
  return occurrences;
}

/** Resolves one selector node against the model without choosing among owners. */
function matchingPartModifier(
  node: CssNode,
  other: CssNode[],
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
): { part: CssPart; modifier: CssModifier } | undefined {
  const key = selectorKey(generate(node), "modifier");
  if (key.status !== "valid") return undefined;
  const owners =
    matcher.convention.structure === "suffix"
      ? parts
      : parts.filter((part) => partOwnsCompound(part, other, matcher));
  if (matcher.convention.structure !== "suffix" && owners.length !== 1) return undefined;
  const candidates = owners.flatMap((part) =>
    (part.modifiers ?? []).flatMap((modifier) => {
      const selector = selectorKey(
        modifier.selector ?? matcher.selectorFor(modifier.name),
        "modifier",
      );
      return selector.status === "valid" && selector.key === key.key ? [{ part, modifier }] : [];
    }),
  );
  return candidates.length === 1 ? candidates[0] : undefined;
}

/** Collects chained and attribute modifiers on unambiguously identified parts. */
export function collectPartModifiers(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  nodes: readonly ChildNode[],
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
): void {
  if (matcher.convention.structure === "suffix" || acc.parts.size === 0) return;
  const parts = [...acc.parts.values()];
  const branches = partSurfaceBranches(nodes, interpolations, generatedRoot);
  const independent = independentParts(
    parts,
    branches.flatMap(({ branch }) => selectorCompounds(branch)),
  );
  for (const part of parts) {
    if (doc.parts.has(part.name)) independent.add(part);
  }
  const root = selectorKey(acc.className, "part");
  const context = {
    parts,
    independent,
    matcher,
    root: root.status === "valid" ? root.key : undefined,
  };
  const candidates = branches.flatMap(({ branch, rule }) =>
    selectorCompounds(branch).flatMap((compound) =>
      partSurfaceCandidates(compound).map((candidate) => ({ ...candidate, rule })),
    ),
  );
  for (const { node, other, rule } of candidates) {
    addPartModifier(node, other, context, acc.partPseudoRuleDescriptions.get(rule));
  }
}
