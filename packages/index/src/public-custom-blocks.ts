import {
  CssDocConfiguration,
  collectDocCommentBlocks,
  parseInlineLink,
  scanInlineTagCandidatesOutsideCode,
  scanInlineTagsOutsideCode,
  scanSelectorHeaderCandidates,
} from "@cssdoc/core/lite";
import { markdownCodeRanges } from "@cssdoc/core/prose";

/** Reports whether a source offset falls inside a quoted CSS or Markdown fragment. */
function isInsideQuote(text: string, offset: number): boolean {
  let quote: '"' | "'" | undefined;
  for (let index = 0; index < offset; index++) {
    const char = text[index];
    if (!quote && (char === '"' || char === "'")) quote = char;
    else if (quote === char) quote = undefined;
  }
  return quote !== undefined;
}

/** Finds an inline private alias outside quoted or code text. */
function hasPrivateInlineTag(text: string, configuration: CssDocConfiguration): boolean {
  const protectedRanges = markdownCodeRanges(text, configuration);
  return scanInlineTagCandidatesOutsideCode(text, protectedRanges, configuration).some(
    (candidate) => {
      if (isInsideQuote(text, candidate.start)) return false;
      const definition = configuration.tryGetTagDefinition(candidate.name);
      const resolved = definition && configuration.tryResolveTagDefinition(candidate.name);
      return resolved?.canonicalName === "private";
    },
  );
}

/** Finds a private alias in the custom-block header. */
function hasPrivateHeaderAlias(text: string, configuration: CssDocConfiguration): boolean {
  const block = collectDocCommentBlocks(`@custom ${text}`, configuration).at(0);
  if (block === undefined) return true;
  const newline = block.text.indexOf("\n");
  const end = block.header?.dividerStart ?? (newline === -1 ? block.text.length : newline);
  const headerText = block.text.slice("@custom".length, end);
  const header = headerText.split("");
  for (const range of markdownCodeRanges(headerText, configuration)) {
    for (let index = range.start; index < range.end; index++) header[index] = " ";
  }
  return scanSelectorHeaderCandidates(header.join(""), configuration, true).some((candidate) => {
    if (isInsideQuote(header.join(""), candidate.start)) return false;
    const definition = configuration.tryGetTagDefinition(candidate.name);
    const resolved = definition && configuration.tryResolveTagDefinition(candidate.name);
    return Boolean(
      candidate.closed &&
      definition &&
      configuration.isTagSupported(definition) &&
      resolved &&
      resolved.canonicalName === "private",
    );
  });
}

/** Recheck authored header visibility rather than trusting a serialized privacy flag alone. */
export function hasPrivateOrAmbiguousCustomBlockHeader(
  occurrence: {
    rawText: string;
    private: boolean;
    issues?: ReadonlyArray<{ reason: string }>;
  },
  activeConfiguration?: CssDocConfiguration,
  checkInlinePrivate = false,
): boolean {
  if (occurrence.private || occurrence.issues?.some((issue) => issue.reason === "metadata")) {
    return true;
  }
  const configuration = activeConfiguration ?? new CssDocConfiguration();
  if (checkInlinePrivate && hasPrivateInlineTag(occurrence.rawText, configuration)) return true;
  return hasPrivateHeaderAlias(occurrence.rawText, configuration);
}

/** An absent active vocabulary can't rule out a configured alias for a link. */
function hasIndeterminateMeaning(
  name: string,
  configuration: CssDocConfiguration,
  hasActiveConfiguration: boolean,
): boolean {
  if (!hasActiveConfiguration) return true;
  const definition = configuration.tryGetTagDefinition(name);
  if (!definition || definition.syntaxKind !== "inline") return false;
  return configuration.isTagSupported(definition) && !configuration.tryResolveTagDefinition(name);
}

/** Reject inline tags whose meaning cannot be determined before publishing custom-block text. */
export function assertKnownCustomBlockInlineTags(
  text: string,
  activeConfiguration?: CssDocConfiguration,
): void {
  const configuration = activeConfiguration ?? new CssDocConfiguration();
  const protectedRanges = markdownCodeRanges(text, configuration);
  for (const candidate of scanInlineTagCandidatesOutsideCode(
    text,
    protectedRanges,
    configuration,
  )) {
    if (
      !candidate.closed ||
      hasIndeterminateMeaning(candidate.name, configuration, activeConfiguration !== undefined)
    ) {
      throw new Error(
        `Cannot safely project custom block inline tag @${candidate.name}; supply its active configuration and correct its syntax.`,
      );
    }
  }
  for (const tag of scanInlineTagsOutsideCode(text, protectedRanges, configuration)) {
    if (tag.tag === "link" && !parseInlineLink(text, tag).ok) {
      throw new Error("Cannot safely project a malformed custom block link.");
    }
  }
}
