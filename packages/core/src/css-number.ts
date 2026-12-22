/** Splits a valid CSS number token without converting its precision-sensitive digits. */
export function cssNumberParts(text: string): {
  negative: boolean;
  digits: string;
  fractionLength: number;
  exponent: string;
} {
  const negative = text.startsWith("-");
  const unsigned = negative || text.startsWith("+") ? text.slice(1) : text;
  const exponentAt = unsigned.toLowerCase().indexOf("e");
  const mantissa = exponentAt === -1 ? unsigned : unsigned.slice(0, exponentAt);
  const exponent = exponentAt === -1 ? "0" : unsigned.slice(exponentAt + 1);
  const dot = mantissa.indexOf(".");
  return {
    negative,
    digits: mantissa.replace(".", ""),
    fractionLength: dot === -1 ? 0 : mantissa.length - dot - 1,
    exponent,
  };
}
