import { resolveParser, type CssDialect, type CssParse } from "@cssdoc/dialects";

/** Source range and parser for one embedded region. */
interface DialectRegion {
  start: number;
  end: number;
  dialect: CssDialect;
}

/** Builds one offset-preserving projection for each stylesheet dialect. */
function dialectProjections(
  source: string,
  regions: readonly DialectRegion[],
): Map<CssDialect, string> {
  const groups = new Map<CssDialect, string[]>();
  const sorted = regions.toSorted((a, b) => a.start - b.start);
  let previousEnd = 0;
  for (const region of sorted) {
    if (region.end <= previousEnd) continue;
    if (region.start < previousEnd) throw new TypeError("Embedded CSS regions overlap.");
    let output = groups.get(region.dialect);
    if (!output) {
      output = Array.from({ length: source.length }, (_, i) =>
        source[i] === "\n" || source[i] === "\r" ? source[i] : " ",
      );
      groups.set(region.dialect, output);
    }
    for (let i = previousEnd; i < region.end; i++) output[i] = source[i];
    previousEnd = region.end;
  }
  return new Map([...groups].map(([dialect, chars]) => [dialect, chars.join("")]));
}

/** Returns a parser that keeps each mixed-dialect region in its own parser's input. */
export function createDialectProjectionParser(
  projection: string,
  regions: readonly DialectRegion[],
  fallback: CssDialect,
): CssParse {
  const dialects = new Set(regions.map((region) => region.dialect));
  const parseFallback = resolveParser(fallback);
  if (dialects.size < 2) return resolveParser(regions[0]?.dialect ?? fallback);
  const groups = dialectProjections(projection, regions);
  return (css) => {
    if (css !== projection) return parseFallback(css);
    const roots = [...groups].map(([dialect, content]) => resolveParser(dialect)(content));
    const root = roots[0];
    for (const next of roots.slice(1)) root.append(next.nodes);
    root.nodes.sort((left, right) => {
      const a = left.source?.start?.offset;
      const b = right.source?.start?.offset;
      if (a === undefined || b === undefined) {
        throw new Error("A mixed-dialect CSS node has no source offset.");
      }
      return a - b;
    });
    return root;
  };
}
