/** A half-open UTF-16 source range. */
interface Range {
  start: number;
  end: number;
}

/** CSS context needed to distinguish a statement from a value. */
interface CssState {
  previous: string;
  quote: string;
  depth: number;
}

/** Recognizes either CSS line-break character. */
function isLineBreak(char: string): boolean {
  return char === "\n" || char === "\r";
}

/** Recognizes CSS whitespace. */
function isSpace(char: string): boolean {
  return char === " " || char === "\t" || char === "\f" || isLineBreak(char);
}

/** Finds a line break in a comment body. */
function commentHasLineBreak(source: string, start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    if (isLineBreak(source[i])) return true;
  }
  return false;
}

/** Returns the comment's end, or whether it ends the line or exceeds the region. */
function commentEnd(source: string, start: number, limit: number): number | "line" | "invalid" {
  const end = source.indexOf("*/", start + 2);
  if (end === -1 || end >= limit) return "invalid";
  return commentHasLineBreak(source, start + 2, end) ? "line" : end + 1;
}

/** Recognizes a token that terminates the current statement. */
function isStatementEnd(char: string): boolean {
  return isLineBreak(char) || char === ";" || char === "}";
}

/** Recognizes a declaration that begins after an interpolation. */
const NEW_DECLARATION_AFTER_INTERPOLATION = /^(?:\$\{[^}]*\})?[ \t]+[_a-zA-Z][\w-]*[ \t]*:/u;

/** Whether the remainder of an interpolation's line can end a CSS statement. */
function endsStatement(source: string, start: number, limit: number): boolean {
  const following = source.slice(start, limit).trimStart();
  if (NEW_DECLARATION_AFTER_INTERPOLATION.test(following)) return true;
  return remainderEndsStatement(source, start, limit);
}

/** Skips whitespace and comments while deciding whether interpolation ends a statement. */
function remainderEndsStatement(source: string, start: number, limit: number): boolean {
  for (let i = start; i < limit; i++) {
    const char = source[i];
    if (isStatementEnd(char)) return true;
    if (isSpace(char)) continue;
    if (char !== "/" || source[i + 1] !== "*") return false;
    const end = commentEnd(source, i, limit);
    if (typeof end === "string") return end === "line";
    i = end;
  }
  return true;
}

/** Tracks function and attribute nesting outside strings. */
function updateDepth(char: string, state: CssState): void {
  if (char === "(" || char === "[") state.depth++;
  else if (char === ")" || char === "]") state.depth = Math.max(0, state.depth - 1);
}

/** Checks whether the preceding CSS token starts a statement. */
function followsBoundary(state: CssState): boolean {
  return (
    !state.quote &&
    state.depth === 0 &&
    (state.previous === "" ||
      state.previous === "{" ||
      state.previous === ";" ||
      state.previous === "}")
  );
}

/** Advances through an unquoted CSS token. */
function advanceUnquoted(source: string, i: number, limit: number, state: CssState): number {
  const char = source[i];
  if (char === '"' || char === "'") {
    state.quote = char;
  } else if (char === "/" && source[i + 1] === "*") {
    const end = source.indexOf("*/", i + 2);
    return end === -1 ? limit : end + 1;
  } else updateDepth(char, state);
  if (!isSpace(char)) state.previous = char;
  return i;
}

/** Advances through CSS while respecting quoted strings and escapes. */
function advanceCss(source: string, i: number, limit: number, state: CssState): number {
  const char = source[i];
  if (char === "\\") {
    if (!state.quote) state.previous = char;
    return i + 1;
  }
  if (!state.quote) return advanceUnquoted(source, i, limit, state);
  if (char === state.quote) state.quote = "";
  return i;
}

/** Classifies interpolation masks within one CSS template. */
function statementsInRegion(
  source: string,
  region: Range,
  starts: ReadonlyMap<number, Range>,
  statements: Set<Range>,
): void {
  const state: CssState = { previous: "", quote: "", depth: 0 };
  for (let i = region.start; i < region.end; i++) {
    const mask = starts.get(i);
    if (!mask) {
      i = advanceCss(source, i, region.end, state);
      continue;
    }
    const statement = followsBoundary(state) && endsStatement(source, mask.end, region.end);
    if (statement) statements.add(mask);
    state.previous = statement ? ";" : "a";
    i = mask.end - 1;
  }
}

/** Finds standalone template interpolations without confusing CSS strings or functions for statements. */
export function statementInterpolations(
  source: string,
  regions: readonly Range[],
  masks: readonly Range[],
): ReadonlySet<Range> {
  if (masks.length === 0) return new Set();
  const starts = new Map(masks.map((mask) => [mask.start, mask]));
  const statements = new Set<Range>();
  for (const region of regions) {
    statementsInRegion(source, region, starts, statements);
  }
  return statements;
}

/** Blanks standalone interpolations while retaining every source line break. */
export function blankStatements(
  out: string[],
  source: string,
  statements: ReadonlySet<Range>,
): void {
  for (const range of statements) {
    for (let i = range.start; i < range.end; i++) {
      if (!isLineBreak(source[i])) out[i] = " ";
    }
  }
}
