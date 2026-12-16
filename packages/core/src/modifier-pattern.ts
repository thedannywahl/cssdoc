import { ALPHANUMERIC_EXTENDED, ASTERISK_CHAR } from "@cssdoc/regex";

/** Matches a modifier wildcard against one member name. */
export function matchesModifierPattern(name: string, used: string): boolean {
  if (!name.includes(ASTERISK_CHAR)) return false;
  const pattern = new RegExp(
    `^${name
      .split(ASTERISK_CHAR)
      .map((part) => RegExp.escape(part))
      .join(`${ALPHANUMERIC_EXTENDED.source}*`)}$`,
    "u",
  );
  return pattern.test(used);
}
