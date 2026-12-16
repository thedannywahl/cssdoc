import {
  literalMarkdownText,
  type CssDocConfiguration,
  type CssDocCustomValueDescriptor,
} from "@cssdoc/core/lite";

import { plainHoverProse } from "./aspects/hover-format.ts";
import { findTypedCustomBlock } from "./custom-block-completion.ts";
import type { Hover } from "./types.ts";

/** Describe the finite custom value vocabulary without interpreting authored values as Markdown. */
function valueType(descriptor: CssDocCustomValueDescriptor): string {
  if (descriptor.kind === "list") return `list of ${valueType(descriptor.items)}`;
  if (descriptor.kind === "enum") {
    return `enum: ${descriptor.values.map(literalMarkdownText).join(", ")}`;
  }
  return descriptor.kind;
}

/**
 * Show the declared type and description over a custom block tag or its value.
 *
 * @param comment - Complete or unfinished doc comment.
 * @param offset - Cursor offset relative to the comment.
 * @param configuration - Active tag vocabulary.
 * @returns A hover card, or undefined outside a typed custom block tag and value.
 */
export function hoverForCustomBlock(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration,
): Hover | undefined {
  const context = findTypedCustomBlock(comment, offset, configuration);
  if (!context) return undefined;
  const { block, occurrence } = context;
  const onTag = offset >= block.start && offset <= block.start + occurrence.tagName.length + 1;
  const onValue = offset >= occurrence.valueRange.start && offset < occurrence.valueRange.end;
  if (!onTag && !onValue) return undefined;
  const definition = configuration.tryGetTagDefinition(occurrence.tagName);
  const canonical = configuration.tryResolveTagDefinition(occurrence.canonicalName);
  const description = definition?.description ?? canonical?.description;
  return {
    contents: [
      `**${literalMarkdownText(`@${occurrence.tagName}`)}**`,
      `Type: ${valueType(occurrence.declaration.value)}`,
      ...(description ? [plainHoverProse(description)] : []),
    ].join("\n\n"),
  };
}
