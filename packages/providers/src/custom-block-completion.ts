import {
  blockSourceRange,
  parseDocComment,
  resolveCustomBlockMetadata,
  scanSelectorHeaderCandidates,
  type CssDocConfiguration,
  type CssDocTagDefinition,
  type DocCommentBlock,
  type ParsedDoc,
} from "@cssdoc/core/lite";

/** Metadata suggestions and their comment-relative replacement range. */
export interface CustomBlockMetadataCompletion {
  /** Inclusive offset of the inline tag's at sign. */
  start: number;
  /** Exclusive offset of the inline tag name. */
  end: number;
  /** Permitted inline tag definitions. */
  tags: CssDocTagDefinition[];
}

/** Whether a character can continue a cssdoc tag name. */
function tagCharacter(char: string): boolean {
  const code = char.codePointAt(0) ?? -1;
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    (code >= 48 && code <= 57) ||
    char === "-"
  );
}

/** Finds an inline tag name at the cursor. */
function inlineRange(comment: string, offset: number): { start: number; end: number } | undefined {
  const start = comment.lastIndexOf("@", offset - 1);
  if (start < 1 || comment[start - 1] !== "{") return undefined;
  for (const char of comment.slice(start + 1, offset)) {
    if (!tagCharacter(char)) return undefined;
  }
  let end = offset;
  while (end < comment.length && tagCharacter(comment[end])) end++;
  return { start, end };
}

/** Finds the typed block owning a header position. */
export function findTypedCustomBlock(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration,
):
  | { block: DocCommentBlock; occurrence: NonNullable<ParsedDoc["typedCustomBlocks"]>[number] }
  | undefined {
  const parsed = parseDocComment(comment, configuration);
  const block = parsed.blocks.findLast((candidate) => candidate.start <= offset);
  const occurrence = parsed.typedCustomBlocks?.find((item) => item.range.start === block?.start);
  if (!block || !occurrence) return undefined;
  return { block, occurrence };
}

/** Returns the end of the comment line containing a block. */
export function customBlockLineEnd(comment: string, block: DocCommentBlock): number {
  const newline = comment.indexOf("\n", block.start);
  return newline === -1 ? comment.length : newline;
}

/** Finds the typed block owning a header position. */
function metadataContext(
  comment: string,
  start: number,
  offset: number,
  configuration: CssDocConfiguration,
) {
  const context = findTypedCustomBlock(comment, start, configuration);
  if (!context) return undefined;
  const { block } = context;
  const lineEnd = customBlockLineEnd(comment, block);
  const headerEnd = block.header
    ? blockSourceRange(block, block.header.dividerStart, block.header.dividerStart).start
    : lineEnd;
  if (start >= headerEnd || offset > headerEnd) return undefined;
  return context;
}

/** Selects metadata allowed by the contract and not already present. */
function permittedTags(
  block: DocCommentBlock,
  occurrence: NonNullable<ParsedDoc["typedCustomBlocks"]>[number],
  start: number,
  configuration: CssDocConfiguration,
): CssDocTagDefinition[] {
  const definition = configuration.tryResolveTagDefinition(occurrence.canonicalName);
  if (!definition?.customBlock) return [];
  const allowed = resolveCustomBlockMetadata(definition, configuration);
  if (allowed.messages.length > 0) throw new Error(allowed.messages.join("\n"));
  const headerStart = occurrence.tagName.length + 1;
  const newlineInBlock = block.text.indexOf("\n");
  const headerText = block.text.slice(
    headerStart,
    block.header?.dividerStart ?? (newlineInBlock === -1 ? block.text.length : newlineInBlock),
  );
  const candidates = scanSelectorHeaderCandidates(headerText, configuration, true);
  const sourceStart = (offset: number) =>
    blockSourceRange(block, headerStart + offset, headerStart + offset).start;
  if (!candidates.some((candidate) => sourceStart(candidate.start) === start - 1)) return [];
  const existing = new Set(
    candidates
      .filter((candidate) => candidate.closed && sourceStart(candidate.start) !== start - 1)
      .map((candidate) => configuration.tryResolveTagDefinition(candidate.name)?.canonicalName),
  );
  return configuration.supportedTagDefinitions.filter((tag) => {
    const canonical = configuration.tryResolveTagDefinition(tag.tagName);
    return (
      tag.syntaxKind === "inline" &&
      canonical !== undefined &&
      allowed.tags.includes(canonical.canonicalName) &&
      (!existing.has(canonical.canonicalName) || canonical.allowMultiple)
    );
  });
}

/**
 * Complete permitted inline metadata on a typed custom block's header.
 *
 * @param comment - Complete or unfinished doc comment.
 * @param offset - Cursor offset relative to the comment.
 * @param configuration - Active tag vocabulary.
 * @returns Suggestions, or undefined outside a typed custom block header.
 */
export function completeCustomBlockMetadata(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration,
): CustomBlockMetadataCompletion | undefined {
  const range = inlineRange(comment, offset);
  if (!range) return undefined;
  const context = metadataContext(comment, range.start, offset, configuration);
  if (!context) return undefined;
  return {
    ...range,
    tags: permittedTags(context.block, context.occurrence, range.start, configuration),
  };
}
