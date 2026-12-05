import { CSSDOC_CUSTOM_PROPERTY_TAG_NAME } from "@cssdoc/regex";

/** A valid CSS custom-property spelling and its canonical form. */
export interface CssDocPropertyName {
  /** The authored spelling, including any optional leading `--` and escapes. */
  authoredName: string;
  /** The decoded canonical custom-property name, always prefixed with `--`. */
  canonicalName: string;
  /** Whether the authored spelling included the leading `--`. */
  prefixed: boolean;
}

/** CSS whitespace permitted between a subject and following tag syntax. */
const CSS_WHITESPACE: RegExp = /^[\t\n\f\r ]$/u;
/** A hexadecimal digit in a CSS identifier escape. */
const HEX_DIGIT: RegExp = /^[0-9a-f]$/iu;

/** One CSS escape decoded to text and the next input offset. */
interface DecodedEscape {
  /** The decoded escape value. */
  value: string;
  /** Offset immediately after the escape. */
  nextIndex: number;
}

/** Replaces code points CSS excludes from identifier escapes. */
function escapedCodePoint(codePoint: number): string {
  return codePoint === 0 || codePoint > 0x10_ff_ff || (codePoint >= 0xd8_00 && codePoint <= 0xdf_ff)
    ? "\uFFFD"
    : String.fromCodePoint(codePoint);
}

/** Decodes a hexadecimal escape at the supplied digit offset. */
function decodeHexEscape(value: string, start: number): DecodedEscape {
  let end = start;
  while (end < value.length && end - start < 6 && HEX_DIGIT.test(value[end])) end++;
  const codePoint = Number.parseInt(value.slice(start, end), 16);
  if (CSS_WHITESPACE.test(value[end] ?? "")) {
    end += value[end] === "\r" && value[end + 1] === "\n" ? 2 : 1;
  }
  return { value: escapedCodePoint(codePoint), nextIndex: end };
}

/** Decodes a simple escape at the supplied character offset. */
function decodeSimpleEscape(value: string, index: number): DecodedEscape | undefined {
  const codePoint = value.codePointAt(index);
  if (codePoint === undefined) return undefined;
  const character = String.fromCodePoint(codePoint);
  return { value: character, nextIndex: index + character.length };
}

/** Decodes a CSS escape immediately after its backslash. */
function decodeCssEscape(value: string, index: number): DecodedEscape | undefined {
  if (index >= value.length) return undefined;
  return HEX_DIGIT.test(value[index])
    ? decodeHexEscape(value, index)
    : decodeSimpleEscape(value, index);
}

/** Decodes CSS escapes in a valid identifier. */
function decodeCssIdentifier(value: string): string | undefined {
  let decoded = "";
  for (let index = 0; index < value.length;) {
    if (value[index] !== "\\") {
      const character = decodeSimpleEscape(value, index);
      if (!character) return undefined;
      decoded += character.value;
      index = character.nextIndex;
      continue;
    }

    const escape = decodeCssEscape(value, index + 1);
    if (!escape) return undefined;
    decoded += escape.value;
    index = escape.nextIndex;
  }
  return decoded;
}

/**
 * Parses a custom-property subject from a cssdoc tag argument.
 *
 * @param input - The argument beginning with the authored property name.
 * @returns The authored and canonical name, or `undefined` when the subject is invalid.
 */
export function parseCssDocPropertyName(input: string): CssDocPropertyName | undefined {
  const match = CSSDOC_CUSTOM_PROPERTY_TAG_NAME.exec(input);
  if (!match || match.index !== 0) return undefined;
  const authoredName = match[0];
  const following = input[authoredName.length];
  if (following !== undefined && !CSS_WHITESPACE.test(following)) return undefined;
  const prefixed = authoredName.startsWith("--");
  const decoded = decodeCssIdentifier(prefixed ? authoredName.slice(2) : authoredName);
  if (decoded === undefined) return undefined;
  return {
    authoredName,
    canonicalName: `--${decoded}`,
    prefixed,
  };
}
