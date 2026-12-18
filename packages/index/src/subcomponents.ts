import {
  parseReference,
  parseStructureRecordRef,
  type CssDocEntry,
  type StructureNode,
} from "@cssdoc/core";
import { CSS_CLASS_REFERENCE } from "@cssdoc/regex";

/* oxlint-disable typescript/no-unsafe-type-assertion -- The cloned regex preserves the capture contract. */
/** Matches class references throughout a structure selector. */
const CLASS_REFERENCE = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Groups resolved workspace members under the unique selected parent. */
export function resolvedMembers(entries: readonly CssDocEntry[]): Map<CssDocEntry, CssDocEntry[]> {
  const result = new Map<CssDocEntry, CssDocEntry[]>();
  for (const entry of entries) {
    if (entry.membership?.status !== "resolved" || entry.membership.parent.providerId) continue;
    const identity = entry.membership.parent;
    const candidates = entries.filter(
      (candidate) =>
        candidate.name === identity.name &&
        candidate.kind === identity.kind &&
        (!identity.sourceKey || candidate.source?.file === identity.sourceKey),
    );
    if (candidates.length !== 1) continue;
    const parent = candidates[0];
    const members = result.get(parent) ?? [];
    members.push(entry);
    result.set(parent, members);
  }
  return result;
}

/** Keeps authored member names as unlinked text only when no local target exists. */
export function unresolvedMemberNames(
  parent: CssDocEntry,
  entries: readonly CssDocEntry[],
): string[] {
  return [...new Set((parent.members ?? []).filter((name) => isMissingLocalMember(name, entries)))];
}

/** Checks whether a member reference lacks a local target. */
function isMissingLocalMember(name: string, entries: readonly CssDocEntry[]): boolean {
  const parsed = parseReference(name);
  if (!parsed.ok || parsed.reference.member) return false;
  const { reference } = parsed;
  if (reference.scope.kind === "provider") return true;
  return !entries.some(
    (entry) =>
      entry.name === reference.name &&
      (!reference.kind || reference.kind === entry.kind) &&
      (reference.scope.kind !== "source" || reference.scope.sourceKey === entry.source?.file),
  );
}

/** Collects unique component links from all structure trees and nested variants. */
export function structureComponents<T extends { name: string }>(
  entry: CssDocEntry,
  resolve: (name: string) => T | undefined,
): T[] {
  const components = new Map<string, T>();
  const self = entry.className?.startsWith(".") ? entry.className.slice(1) : entry.className;
  const add = (name: string): void => {
    const component = resolve(name);
    if (component) components.set(component.name, component);
  };
  const addNode = (node: StructureNode): void => {
    const ref = parseStructureRecordRef(node.selector);
    if (ref && (!ref.kind || ref.kind === "component")) add(ref.name);
    for (const match of node.selector.matchAll(CLASS_REFERENCE)) {
      if (match[1] !== self) add(match[1]);
    }
    if (node.colocated) {
      const name = node.colocated;
      add(name.startsWith(".") || name.startsWith("#") ? name.slice(1) : name);
    }
  };
  const visit = (nodes: readonly StructureNode[]): void => {
    for (const node of nodes) {
      addNode(node);
      visit(node.children);
      for (const variant of node.variants ?? []) visit(variant.nodes);
    }
  };
  if (entry.structureVariants?.length) {
    for (const variant of entry.structureVariants) visit(variant.nodes);
  } else {
    visit(entry.structure ?? []);
  }
  return [...components.values()];
}
