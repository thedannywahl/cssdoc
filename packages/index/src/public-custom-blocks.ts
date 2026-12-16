import {
  CssDocConfiguration,
  collectDocCommentBlocks,
  parseInlineLink,
  scanInlineTagCandidatesOutsideCode,
  scanInlineTagsOutsideCode,
  scanSelectorHeaderCandidates,
} from "@cssdoc/core/lite";
import { markdownCodeRanges } from "@cssdoc/core/prose";

/** Recheck authored header visibility rather than trusting a serialized privacy flag alone. */
export function hasPrivateOrAmbiguousCustomBlockHeader(
  occurrence: {
    rawText: string;
    private: boolean;
    issues?: ReadonlyArray<{ reason: string }>;
  },
  activeConfiguration?: CssDocConfiguration,
): boolean {
  if (occurrence.private || occurrence.issues?.some((issue) => issue.reason === "metadata")) {
    return true;
  }
  const configuration = activeConfiguration ?? new CssDocConfiguration();
  const block = collectDocCommentBlocks(`@custom ${occurrence.rawText}`, configuration).at(0);
  if (block === undefined) return true;
  const newline = block.text.indexOf("\n");
  const end = block.header?.dividerStart ?? (newline === -1 ? block.text.length : newline);
  const header = block.text.slice("@custom".length, end);
  return scanSelectorHeaderCandidates(header, configuration, true).some((candidate) => {
    const definition = configuration.tryGetTagDefinition(candidate.name);
    const resolved = definition && configuration.tryResolveTagDefinition(candidate.name);
    return (
      !candidate.closed ||
      !definition ||
      !configuration.isTagSupported(definition) ||
      !resolved ||
      resolved.canonicalName === "private"
    );
  });
}

/** An absent active vocabulary can't rule out a configured alias for a link. */
function hasIndeterminateMeaning(
  name: string,
  configuration: CssDocConfiguration,
  hasActiveConfiguration: boolean,
): boolean {
  const definition = configuration.tryGetTagDefinition(name);
  if (!definition) return !hasActiveConfiguration;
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
