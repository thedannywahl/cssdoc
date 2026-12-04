import { isCssIdentifier, parseCssString } from "@cssdoc/core/lite";
import { PROPERTY_SYNTAX_COMPONENT_NAMES } from "@cssdoc/spec";
import { ident, tokenize, tokenTypes } from "css-tree";

/** Recognized property syntax component names. */
const COMPONENTS: ReadonlySet<string> = new Set(PROPERTY_SYNTAX_COMPONENT_NAMES);
/** CSS-wide keywords forbidden as custom identifiers. */
const RESERVED: ReadonlySet<string> = new Set([
  "initial",
  "inherit",
  "unset",
  "revert",
  "revert-layer",
  "default",
]);

/** Reads the single CSS string required by a registration's syntax descriptor. */
export const registrationSyntax: typeof parseCssString = parseCssString;

/** Whether two names differ by one insertion, deletion, or substitution. */
function oneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (++edits > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
  }
  return edits + Number(i < a.length || j < b.length) === 1;
}

/** Returns the reason an @property syntax string is invalid, if any. */
function componentError(part: string): string | undefined {
  if (part === "*") return 'The universal syntax "*" must appear alone.';
  let multiplier: string | undefined;
  tokenize(part, (kind, from, to) => {
    const token = part.slice(from, to);
    if (kind === tokenTypes.Delim && to === part.length && (token === "+" || token === "#")) {
      multiplier = token;
    }
  });
  const component = multiplier ? part.slice(0, -1) : part;
  if (component.startsWith("<") && component.endsWith(">")) {
    const name = component.slice(1, -1);
    if (!COMPONENTS.has(name)) {
      const suggestion = PROPERTY_SYNTAX_COMPONENT_NAMES.find((candidate) =>
        oneEditAway(name, candidate),
      );
      return `Unknown syntax component <${name}>.${suggestion ? ` Did you mean <${suggestion}>?` : ""}`;
    }
    if (name === "transform-list" && multiplier) {
      return "<transform-list> cannot have a multiplier.";
    }
  } else if (!isCssIdentifier(component)) {
    return `Invalid syntax component ${JSON.stringify(part)}.`;
  } else if (RESERVED.has(ident.decode(component).toLowerCase())) {
    return `Reserved keyword ${JSON.stringify(component)} cannot be a syntax component.`;
  }
  return undefined;
}

/** Returns the reason an @property syntax string is invalid, if any. */
export function propertySyntaxError(input: string): string | undefined {
  const syntax = input.trim();
  if (syntax === "*") return undefined;
  if (!syntax) return "The syntax string is empty.";
  const parts: string[] = [];
  let start = 0;
  tokenize(syntax, (kind, from, to) => {
    if (kind === tokenTypes.Delim && syntax.slice(from, to) === "|") {
      parts.push(syntax.slice(start, from).trim());
      start = to;
    }
  });
  parts.push(syntax.slice(start).trim());
  for (const part of parts) {
    const error = componentError(part);
    if (error) return error;
  }
  return undefined;
}
