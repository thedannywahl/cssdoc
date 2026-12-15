import type { CssDocEntry, CssSource } from "@cssdoc/core";
import type { CssProjection, EmbeddedCssRegion } from "@cssdoc/embedded";

import { nodeRange, walkEstree, type EstreeNode, type EstreeProgram } from "./estree.ts";
import { findEstreeTemplateSymbols, type EstreeTemplateSymbol } from "./template-symbols.ts";

/** A parsed record associated with its syntactic host template. */
export interface EstreeRecordOwner {
  /** Record parsed from the same projected host source. */
  entry: CssDocEntry;
  /** Named host template containing or immediately following the record comment. */
  template: EstreeTemplateSymbol;
}

/** Records line starts in UTF-16 offsets, as used by the CSS parser. */
export function lineStarts(source: string): number[] {
  const starts = [0];
  for (let index = 0; index < source.length; index++) {
    if (source[index] === "\n") starts.push(index + 1);
  }
  return starts;
}

/** Resolves a parser position and rejects missing or invalid record locations. */
export function recordOffset(
  source: string,
  starts: readonly number[],
  position: CssSource | undefined,
): number {
  const { line, column } = position ?? {};
  if (
    line === undefined ||
    column === undefined ||
    !Number.isSafeInteger(line) ||
    !Number.isSafeInteger(column) ||
    line < 1 ||
    column < 1 ||
    line > starts.length
  ) {
    throw new TypeError("Record ownership requires valid source line and column positions.");
  }
  const offset = starts[line - 1] + column - 1;
  const end = starts[line] ?? source.length;
  if (offset >= end || !source.startsWith("/**", offset)) {
    throw new TypeError("Record source position must identify a doc comment in the host source.");
  }
  return offset;
}

/** Selects a containing region or the region whose preserved outer comment begins at the offset. */
function regionForRecord(
  offset: number,
  projection: CssProjection,
  regions: readonly EmbeddedCssRegion[],
): EmbeddedCssRegion | undefined {
  const containing = regions.find(({ start, end }) => start <= offset && offset < end);
  if (containing) return containing;
  const commentEnd = projection.css.indexOf("*/", offset);
  if (commentEnd === -1) return undefined;
  const next = regions.find(({ start }) => start >= commentEnd + 2);
  if (!next || projection.css.slice(commentEnd + 2, next.start).trim() !== "") return undefined;
  return next;
}

/** Finds unambiguous declarations that an outer doc comment can document. */
function declarationStarts(program: EstreeProgram): Map<number, number> {
  const parents = new WeakMap<EstreeNode, EstreeNode>();
  const starts = new Map<number, number>();
  walkEstree(program, (node, parent) => {
    if (parent) parents.set(node, parent);
    if (node.type !== "VariableDeclarator" || parent?.type !== "VariableDeclaration") return;
    if (!Array.isArray(parent.declarations) || parent.declarations.length !== 1) return;
    const binding = nodeRange(node);
    const declarationParent = parents.get(parent);
    const declaration =
      declarationParent?.type === "ExportNamedDeclaration" ? declarationParent : parent;
    const declarationRange = nodeRange(declaration);
    if (binding && declarationRange) starts.set(binding.start, declarationRange.start);
  });
  return starts;
}

/** Requires only whitespace between the comment and the declaration. */
function directlyDocumentsDeclaration(
  source: string,
  offset: number,
  declarationStart: number | undefined,
): boolean {
  const commentEnd = source.indexOf("*/", offset);
  return (
    declarationStart !== undefined &&
    commentEnd !== -1 &&
    declarationStart >= commentEnd + 2 &&
    source.slice(commentEnd + 2, declarationStart).trim() === ""
  );
}

/**
 * Associate parsed records with their named host templates without modifying the model.
 *
 * A record must come from this same source and projection. Anonymous or unrecognized templates
 * have no host binding and are omitted. Records retain their existing privacy and identity.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @returns Associated records in input order.
 */
export function findEstreeRecordOwners(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): EstreeRecordOwner[] {
  if (source.length !== projection.css.length || !projection.regions) {
    throw new TypeError("Record ownership requires scanner regions and a same-length projection.");
  }
  const regions = projection.regions
    .filter(({ host }) => host === "js")
    .toSorted((a, b) => a.start - b.start);
  const symbols = findEstreeTemplateSymbols(program, projection);
  const declarations = declarationStarts(program);
  const byRegion = new Map(symbols.map((symbol) => [`${symbol.start}:${symbol.end}`, symbol]));
  const starts = lineStarts(source);
  return entries.flatMap((entry): EstreeRecordOwner[] => {
    const offset = recordOffset(source, starts, entry.source);
    if (!projection.css.startsWith("/**", offset)) {
      throw new TypeError("Record doc comment must be present in the scanner projection.");
    }
    const region = regionForRecord(offset, projection, regions);
    const template = region && byRegion.get(`${region.start}:${region.end}`);
    if (!region || !template) return [];
    if (
      offset < region.start &&
      !directlyDocumentsDeclaration(source, offset, declarations.get(template.nameStart))
    ) {
      return [];
    }
    return [{ entry, template }];
  });
}
