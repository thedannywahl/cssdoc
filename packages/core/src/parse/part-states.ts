import { CSSDOC_ATTRIBUTE_STATE_SELECTOR } from "@cssdoc/regex";
import { generate, ident, type CssNode } from "css-tree";
import type { ChildNode, Rule } from "postcss";

import type { InlineCommentMode } from "../configuration.ts";
import type { ParsedDoc } from "../grammar.ts";
import type { CssPart, CssState, ParseOptions } from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { resolvePartStateSubject } from "../part-state-identity.ts";
import { selectorIdentifier } from "../selector-identity.ts";
import { selectorKey } from "../selector-normalization.ts";
import { stateSelector } from "../state.ts";
import { requiredCapture, unquote, type Collected } from "./collectors.ts";
import { partSurfaceBranches } from "./part-pseudo-selectors.ts";
import {
  partOwnsCompound,
  partSurfaceCandidates,
  selectorCompounds,
} from "./part-surface-ownership.ts";
import { combineDescription } from "./surfaces.ts";

/** Form controls that give a part-level `:optional` selector clear state semantics. */
const OPTIONAL_FORM_CONTROL_ELEMENTS = new Set(["input", "select", "textarea"]);

/** Classifies one top-level selector node using the active state convention. */
function stateFromNode(node: CssNode, matcher: ModifierMatcher): CssState | undefined {
  const selector = generate(node);
  if (node.type === "ClassSelector") {
    const name = ident.decode(node.name);
    if (!matcher.convention.statePrefixes?.some((prefix) => name.startsWith(prefix))) {
      return undefined;
    }
    return { name, kind: "class", ...(selector === `.${name}` ? {} : { selector }) };
  }
  if (node.type === "PseudoClassSelector") return pseudoState(node, selector, matcher);
  if (node.type !== "AttributeSelector") return undefined;
  const match = CSSDOC_ATTRIBUTE_STATE_SELECTOR.exec(selector);
  if (match?.[0] !== selector) return undefined;
  return {
    name: `${requiredCapture(match.groups.name)}=${unquote(requiredCapture(match.groups.value))}`,
    kind: "attribute",
    selector,
  };
}

/** Classifies custom and configured native pseudo-class states. */
function pseudoState(
  node: Extract<CssNode, { type: "PseudoClassSelector" }>,
  selector: string,
  matcher: ModifierMatcher,
): CssState | undefined {
  if (ident.decode(node.name).toLowerCase() === "state") {
    return customState(node, selector);
  }
  if (node.children || matcher.pseudoStatesIn(selector).length === 0) return undefined;
  const name = ident.decode(node.name).toLowerCase();
  return { name, kind: "pseudo-class", ...(selector === `:${name}` ? {} : { selector }) };
}

/** Reads the identifier argument of a custom state pseudo-class. */
function customState(
  node: Extract<CssNode, { type: "PseudoClassSelector" }>,
  selector: string,
): CssState | undefined {
  const raw = node.children?.first;
  if (node.children?.size !== 1 || raw?.type !== "Raw") return undefined;
  const name = selectorIdentifier(raw.value)?.[0];
  if (!name) return undefined;
  return { name, kind: "custom", ...(selector === `:state(${name})` ? {} : { selector }) };
}

/** Whether an authored part-state declaration explicitly identifies this owner and state. */
function authoredStateMatchesPart(
  authored: NonNullable<ParsedDoc["partStates"]>[number],
  part: CssPart,
  state: CssState,
): boolean {
  const isSelector = [".", "#", "[", ":"].some((prefix) => authored.owner.startsWith(prefix));
  if (isSelector) {
    const ownerKey = selectorKey(authored.owner, "part");
    const partKey = selectorKey(part.selector ?? `.${ident.encode(part.name)}`, "part");
    if (ownerKey.status !== "valid" || partKey.status !== "valid") return false;
    if (ownerKey.key !== partKey.key) return false;
  } else if (authored.owner !== part.name) {
    return false;
  }
  const authoredStateKey = selectorKey(authored.state, "state");
  const stateKey = selectorKey(stateSelector(state), "state");
  return (
    authoredStateKey.status === "valid" &&
    stateKey.status === "valid" &&
    authoredStateKey.key === stateKey.key
  );
}

/** Whether one compound contains an element selector for a form control. */
function hasOptionalFormControl(compound: ReturnType<typeof selectorCompounds>[number]): boolean {
  return compound.some(
    (item) =>
      item.type === "TypeSelector" &&
      OPTIONAL_FORM_CONTROL_ELEMENTS.has(ident.decode(item.name).toLowerCase()),
  );
}

/** Whether :optional is a documented state for this compound and part. */
function optionalStateIsExplicit(
  compound: ReturnType<typeof selectorCompounds>[number],
  part: CssPart,
  state: CssState,
  authoredStates: ParsedDoc["partStates"],
): boolean {
  if (state.name !== "optional" || state.kind !== "pseudo-class") return true;
  if (hasOptionalFormControl(compound)) return true;
  return (
    authoredStates?.some((authored) => authoredStateMatchesPart(authored, part, state)) ?? false
  );
}

/** Finds states in one compound owned by exactly one part. */
function statesInCompound(
  compound: ReturnType<typeof selectorCompounds>[number],
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  authoredStates: ParsedDoc["partStates"],
): Array<{ part: CssPart; state: CssState }> {
  const found: Array<{ part: CssPart; state: CssState }> = [];
  for (const { node, other } of partSurfaceCandidates(compound)) {
    const state = stateFromNode(node, matcher);
    if (!state) continue;
    const owners = parts.filter((part) => partOwnsCompound(part, other, matcher));
    if (owners.length !== 1) continue;
    const part = owners[0];
    if (optionalStateIsExplicit(compound, part, state, authoredStates)) {
      found.push({ part, state });
    }
  }
  return found;
}

/** Finds states on compounds owned by exactly one part. */
function statesInBranch(
  branch: Extract<CssNode, { type: "Selector" }>,
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  authoredStates: ParsedDoc["partStates"],
): Array<{ part: CssPart; state: CssState }> {
  const found: Array<{ part: CssPart; state: CssState }> = [];
  for (const compound of selectorCompounds(branch)) {
    found.push(...statesInCompound(compound, parts, matcher, authoredStates));
  }
  return found;
}

/** Returns the states matching a normalized selector within one part. */
function matchingStates(part: CssPart, selector: string): CssState[] {
  const target = selectorKey(selector, "state");
  if (target.status !== "valid") return [];
  return (part.states ?? []).filter((item) => {
    const key = selectorKey(stateSelector(item), "state");
    return key.status === "valid" && key.key === target.key;
  });
}

/** Adds one CSS-backed state without duplicating its selector identity. */
function addState(part: CssPart, state: CssState, description: string | undefined): void {
  const selector = stateSelector(state);
  if (
    selectorKey(selector, "state").status !== "valid" ||
    matchingStates(part, selector).length > 0
  ) {
    return;
  }
  (part.states ??= []).push({ ...state, ...(description ? { description } : {}) });
}

/** Attaches descriptions only to uniquely resolved CSS-backed states. */
function applyStateAnnotations(
  parts: readonly CssPart[],
  authoredStates: NonNullable<ParsedDoc["partStates"]>,
  inlineMode: InlineCommentMode,
): void {
  for (const authored of authoredStates) {
    const resolution = resolvePartStateSubject(parts, authored.owner, authored.state);
    if (resolution.status !== "resolved") continue;
    const { state } = resolution;
    const description = combineDescription(inlineMode, authored.description, state.description);
    if (description) state.description = description;
  }
}

/**
 * Finds source rules for recognized states on uniquely owned part compounds.
 *
 * @param nodes - Nodes belonging to one record.
 * @param parts - CSS-backed parts of that record.
 * @param matcher - Active selector convention.
 * @param interpolations - Dynamic source ranges to exclude.
 * @param generatedRoot - Whether the record has a generated nesting root.
 * @param authoredStates - Explicitly documented part states.
 * @returns One item per matching state and selector branch.
 */
export function partStateOccurrences(
  nodes: readonly ChildNode[],
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
  authoredStates?: ParsedDoc["partStates"],
): Array<{ part: CssPart; state: CssState; rule: Rule }> {
  const occurrences: Array<{ part: CssPart; state: CssState; rule: Rule }> = [];
  if (parts.length === 0) return occurrences;
  for (const { branch, rule } of partSurfaceBranches(nodes, interpolations, generatedRoot)) {
    occurrences.push(
      ...statesInBranch(branch, parts, matcher, authoredStates).map((item) => ({ ...item, rule })),
    );
  }
  return occurrences;
}

/** Adds CSS-backed states, then attaches uniquely resolved authored prose. */
export function collectPartStates(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  nodes: readonly ChildNode[],
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
): void {
  const parts = [...acc.parts.values()];
  if (parts.length === 0) return;
  for (const { part, state, rule } of partStateOccurrences(
    nodes,
    parts,
    matcher,
    interpolations,
    generatedRoot,
    doc.partStates,
  )) {
    addState(part, state, acc.partPseudoRuleDescriptions.get(rule));
  }
  applyStateAnnotations(parts, doc.partStates ?? [], inlineMode);
  for (const part of parts) {
    part.states?.sort((a, b) => a.name.localeCompare(b.name));
  }
}
