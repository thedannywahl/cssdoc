import type { CssProjection } from "@cssdoc/embedded";

import { analyzeBindings, isUnambiguousBinding } from "./binding-analysis.ts";
import { isEstreeNode, type EstreeNode, type EstreeProgram } from "./estree.ts";

/** An unresolved direct interpolation of an imported binding. */
export interface EstreeImportReference {
  /** Local binding used by the interpolation. */
  localName: string;
  /** Imported export name, including `default` for a default import. */
  importedName: string;
  /** Authored module specifier, before module resolution. */
  specifier: string;
  /** Inclusive UTF-16 interpolation offset. */
  start: number;
  /** Exclusive UTF-16 interpolation offset. */
  end: number;
}

/** A named or default import and its local declaration node. */
interface ImportBinding {
  local: EstreeNode;
  localName: string;
  importedName: string;
  specifier: string;
}

/** Reads an identifier or ESTree string-literal export name. */
function importName(node: unknown): string | undefined {
  if (!isEstreeNode(node)) return undefined;
  if (node.type === "Identifier" && typeof node.name === "string") return node.name;
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  return undefined;
}

/** Reads supported value imports from one module declaration. */
function importBindings(node: unknown): ImportBinding[] {
  if (
    !isEstreeNode(node) ||
    node.type !== "ImportDeclaration" ||
    node.importKind === "type" ||
    !isEstreeNode(node.source) ||
    typeof node.source.value !== "string" ||
    !Array.isArray(node.specifiers)
  ) {
    return [];
  }
  const specifier = node.source.value;
  return node.specifiers.flatMap((item: unknown) => {
    if (!isEstreeNode(item) || item.importKind === "type" || !isEstreeNode(item.local)) return [];
    const localName = importName(item.local);
    const importedName =
      item.type === "ImportDefaultSpecifier"
        ? "default"
        : item.type === "ImportSpecifier"
          ? importName(item.imported)
          : undefined;
    if (!localName || !importedName) return [];
    return [{ local: item.local, localName, importedName, specifier }];
  });
}

/**
 * Find direct uses of imported bindings in scanner-recognized CSS templates.
 *
 * Results are unresolved host evidence, not proof that an import is a CSS component or composition.
 * Type-only, namespace, ambiguous, and potentially reassigned imports are omitted.
 *
 * @param program - A parser-provided ESTree program with UTF-16 offsets.
 * @param projection - The scanner projection of the same host source.
 * @returns Unresolved imports and their interpolation ranges in source order.
 */
export function findEstreeImportReferences(
  program: EstreeProgram,
  projection: CssProjection,
): EstreeImportReference[] {
  if (!projection.regions) {
    throw new TypeError("Import reference discovery requires scanner regions.");
  }
  if (!isEstreeNode(program) || !Array.isArray(program.body)) return [];
  const { evidence, uses } = analyzeBindings(program, projection);
  if (evidence.dynamicScope) return [];
  const references: EstreeImportReference[] = [];
  for (const binding of program.body.flatMap(importBindings)) {
    if (!isUnambiguousBinding(evidence, binding.localName, binding.local)) continue;
    for (const use of uses.get(binding.localName) ?? []) {
      references.push({
        localName: binding.localName,
        importedName: binding.importedName,
        specifier: binding.specifier,
        start: use.start,
        end: use.end,
      });
    }
  }
  return references.sort((a, b) => a.start - b.start);
}
