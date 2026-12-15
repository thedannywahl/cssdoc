import type { CssProjection } from "@cssdoc/embedded";

import {
  isEstreeNode,
  nodeRange,
  walkEstree,
  type EstreeNode,
  type EstreeProgram,
} from "./estree.ts";
import { javascriptRegionKeys } from "./interpolations.ts";

/** A named host binding whose initializer is a scanner-recognized CSS template. */
export interface EstreeTemplateSymbol {
  /** Local binding name. */
  name: string;
  /** Syntactic classification of the template tag. */
  kind: "component" | "composition";
  /** Binding identifier's inclusive UTF-16 offset. */
  nameStart: number;
  /** Binding identifier's exclusive UTF-16 offset. */
  nameEnd: number;
  /** Template content's inclusive UTF-16 offset. */
  start: number;
  /** Template content's exclusive UTF-16 offset. */
  end: number;
  /** Whether the module exports this binding. */
  exported: boolean;
  /** Names under which the module exports this binding, including `default`. */
  exportedNames: readonly string[];
}

/** Returns the statically spelled identifier name, if present. */
function identifier(value: unknown): string | undefined {
  return isEstreeNode(value) && value.type === "Identifier" && typeof value.name === "string"
    ? value.name
    : undefined;
}

/** Follows statically named calls and properties back to the styled identifier. */
function isStyledTag(tag: unknown): boolean {
  if (!isEstreeNode(tag)) return false;
  if (identifier(tag) === "styled") return true;
  if (tag.type === "CallExpression") return isStyledTag(tag.callee);
  if (tag.type === "MemberExpression" && tag.computed === false && identifier(tag.property)) {
    return isStyledTag(tag.object);
  }
  if (tag.type === "TSInstantiationExpression") return isStyledTag(tag.expression);
  return false;
}

/** Classifies only the explicitly supported tag shapes. */
function templateKind(tag: unknown): EstreeTemplateSymbol["kind"] | undefined {
  if (identifier(tag) === "css") return "composition";
  return isStyledTag(tag) ? "component" : undefined;
}

/** Reads local value exports, excluding type exports and re-exports. */
function localExports(node: unknown): Array<{ local: string; exported: string }> {
  if (!isEstreeNode(node)) return [];
  if (node.type === "ExportDefaultDeclaration") {
    const local = identifier(node.declaration);
    return local ? [{ local, exported: "default" }] : [];
  }
  if (
    node.type !== "ExportNamedDeclaration" ||
    (node.source !== undefined && node.source !== null) ||
    node.exportKind === "type" ||
    !Array.isArray(node.specifiers)
  ) {
    return [];
  }
  return node.specifiers.flatMap((specifier: unknown) => {
    if (!isEstreeNode(specifier) || specifier.exportKind === "type") return [];
    const local = identifier(specifier.local);
    const exported =
      identifier(specifier.exported) ??
      (isEstreeNode(specifier.exported) &&
      specifier.exported.type === "Literal" &&
      typeof specifier.exported.value === "string"
        ? specifier.exported.value
        : undefined);
    return local && exported ? [{ local, exported }] : [];
  });
}

/** Collects exports from the module body, not nested scopes. */
function exportedNames(program: EstreeProgram): Map<string, string[]> {
  const result = new Map<string, string[]>();
  if (!isEstreeNode(program) || !Array.isArray(program.body)) return result;
  for (const { local, exported } of program.body.flatMap(localExports)) {
    const names = result.get(local);
    if (names) names.push(exported);
    else result.set(local, [exported]);
  }
  return result;
}

/** Finds a variable declaration's containing module declaration, if it has one. */
function moduleDeclaration(
  node: EstreeNode,
  parents: WeakMap<EstreeNode, EstreeNode>,
): { exported: boolean } | undefined {
  const declaration = parents.get(node);
  if (declaration?.type !== "VariableDeclaration") return undefined;
  const container = parents.get(declaration);
  if (container?.type === "Program") return { exported: false };
  if (container?.type === "ExportNamedDeclaration" && parents.get(container)?.type === "Program") {
    return { exported: container.exportKind !== "type" };
  }
  return undefined;
}

/** A local export cannot mark a nested shadowing binding as exported. */
function exportsForSymbol(
  node: EstreeNode,
  parents: WeakMap<EstreeNode, EstreeNode>,
  exports: ReadonlyMap<string, readonly string[]>,
  name: string,
): string[] {
  const module = moduleDeclaration(node, parents);
  if (!module) return [];
  return [...(module.exported ? [name] : []), ...(exports.get(name) ?? [])];
}

/** Builds a symbol only when both the tag and scanner region match. */
function templateSymbol(
  node: EstreeNode,
  parents: WeakMap<EstreeNode, EstreeNode>,
  regions: ReadonlySet<string>,
  exports: ReadonlyMap<string, readonly string[]>,
): EstreeTemplateSymbol | undefined {
  if (node.type !== "VariableDeclarator" || !isEstreeNode(node.id)) return undefined;
  const name = identifier(node.id);
  const nameSpan = nodeRange(node.id);
  const { init } = node;
  if (!name || !nameSpan || !isEstreeNode(init) || init.type !== "TaggedTemplateExpression") {
    return undefined;
  }
  const kind = templateKind(init.tag);
  if (!kind || !isEstreeNode(init.quasi)) return undefined;
  const template = nodeRange(init.quasi);
  if (!template || !regions.has(`${template.start + 1}:${template.end - 1}`)) return undefined;
  const names = exportsForSymbol(node, parents, exports, name);
  return {
    name,
    kind,
    nameStart: nameSpan.start,
    nameEnd: nameSpan.end,
    start: template.start + 1,
    end: template.end - 1,
    exported: names.length > 0,
    exportedNames: names,
  };
}

/**
 * Discover named `styled` and `css` templates in scanner-recognized JavaScript regions.
 *
 * This reports syntactic host bindings, not linked records or evaluated JavaScript. The program
 * must be parsed from the same host source as the projection. Unrecognized or anonymous templates
 * are omitted.
 *
 * @param program - A parser-provided ESTree program with UTF-16 offsets.
 * @param projection - The scanner projection of that program's source.
 * @returns Named templates in source order.
 */
export function findEstreeTemplateSymbols(
  program: EstreeProgram,
  projection: CssProjection,
): EstreeTemplateSymbol[] {
  if (!projection.regions) {
    throw new TypeError("Template symbol discovery requires scanner regions.");
  }
  const regions = javascriptRegionKeys(projection);
  const exports = exportedNames(program);
  const parents = new WeakMap<EstreeNode, EstreeNode>();
  const symbols: EstreeTemplateSymbol[] = [];
  walkEstree(program, (node, parent) => {
    if (parent) parents.set(node, parent);
    const symbol = templateSymbol(node, parents, regions, exports);
    if (symbol) symbols.push(symbol);
  });
  return symbols.sort((a, b) => a.start - b.start);
}
