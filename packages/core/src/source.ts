/**
 * Masks a leading UTF-8 byte-order mark without shifting UTF-16 source offsets.
 *
 * @param source - Original source text.
 * @returns Source text with a leading BOM replaced by one space.
 */
export function maskLeadingBom(source: string): string {
  return source.startsWith("\uFEFF") ? ` ${source.slice(1)}` : source;
}
