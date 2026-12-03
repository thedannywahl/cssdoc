import { LINE_ENDING as FIRST_LINE_END, type NamedRegExp } from "@cssdoc/regex";

import type { CssDocConfiguration } from "./configuration.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { requiredCapture } from "./grammar-captures.ts";
import { DESCRIPTION_MARKER } from "./grammar-headers.ts";
import type { ParsedDoc } from "./grammar-model.ts";
import { scanInlineMetadata } from "./inline.ts";
import { parseCssDocPropertyName } from "./property-name.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses syntax and description after a custom-property subject. */
const PROPERTY_TAIL = /^(?:\s*(?<syntax><[^>]+>))?(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar-property.PROPERTY_TAIL"]
>;
/** Captures the content of a quoted property syntax descriptor. */
const QUOTED_PROPERTY_SYNTAX: RegExp = /^(['"])(?<value>[\s\S]*)\1$/u;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** One descriptor value and source range from a property header. */
interface ParsedPropertyMetadata {
  tag: "syntax" | "inherits" | "initial";
  value: string;
  start: number;
  end: number;
}

/** Extracts a property descriptor value from a scanned inline metadata tag. */
function parsedPropertyMetadata(
  tag: ReturnType<typeof scanInlineMetadata>[number],
  header: string,
): ParsedPropertyMetadata | undefined {
  if (tag.tag !== "syntax" && tag.tag !== "inherits" && tag.tag !== "initial") return undefined;
  const end = tag.end - (tag.closed ? 1 : 0);
  return {
    tag: tag.tag,
    value: header.slice(tag.nameEnd, end).trim(),
    start: tag.start,
    end: tag.end,
  };
}

/** Applies one parsed metadata value to the property descriptor accumulator. */
function applyPropertyMetadata(
  metadata: ParsedPropertyMetadata,
  values: { syntax?: string; inherits?: boolean; initialValue?: string },
): void {
  if (metadata.tag === "syntax" && metadata.value) {
    const quoted = QUOTED_PROPERTY_SYNTAX.exec(metadata.value);
    values.syntax = quoted?.groups?.value ?? metadata.value;
    return;
  }
  if (metadata.tag === "initial" && metadata.value) {
    values.initialValue = metadata.value;
    return;
  }
  if (metadata.tag !== "inherits") return;
  const value = metadata.value.toLowerCase();
  if (!value || value === "true") values.inherits = true;
  else if (value === "false") values.inherits = false;
}

/** Reads property descriptor metadata from a `@property` header. */
function cssPropertyMetadata(
  rest: string,
  configuration: CssDocConfiguration,
): { header: string; syntax?: string; inherits?: boolean; initialValue?: string } {
  const firstLineEnd = rest.search(FIRST_LINE_END);
  const header = rest.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const values: { syntax?: string; inherits?: boolean; initialValue?: string } = {};
  const ranges: Array<{ start: number; end: number }> = [];
  for (const tag of scanInlineMetadata(header, configuration)) {
    const metadata = parsedPropertyMetadata(tag, header);
    if (!metadata) continue;
    ranges.push({ start: metadata.start, end: metadata.end });
    applyPropertyMetadata(metadata, values);
  }
  let cleanHeader = header;
  for (const { start, end } of ranges.toReversed()) {
    cleanHeader = `${cleanHeader.slice(0, start)} ${cleanHeader.slice(end)}`;
  }
  const bodyStart = firstLineEnd < 0 ? rest.length : firstLineEnd;
  return { header: `${cleanHeader}${rest.slice(bodyStart)}`, ...values };
}

/** Stores an authored custom-property description and its descriptors. */
export function applyCssProperty(
  doc: ParsedDoc,
  rest: string,
  configuration: CssDocConfiguration,
): void {
  const propertyName = parseCssDocPropertyName(rest);
  if (!propertyName) return;
  const metadata = cssPropertyMetadata(rest, configuration);
  const propMatch = PROPERTY_TAIL.exec(metadata.header.slice(propertyName.authoredName.length));
  if (!propMatch) return;
  const authoredDescription = requiredCapture(propMatch.groups.description).trim();
  const description = DESCRIPTION_MARKER.test(authoredDescription)
    ? authoredDescription.replace(DESCRIPTION_MARKER, "").trim()
    : "";
  doc.cssProperties.push({
    name: propertyName.canonicalName,
    syntax: metadata.syntax ?? propMatch.groups.syntax,
    ...(metadata.inherits === undefined ? {} : { inherits: metadata.inherits }),
    ...(metadata.initialValue === undefined ? {} : { initialValue: metadata.initialValue }),
    description: description ? description.trim() : undefined,
  });
}
