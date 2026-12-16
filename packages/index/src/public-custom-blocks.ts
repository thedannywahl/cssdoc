import {
  CssDocConfiguration,
  parseInlineLink,
  scanInlineTagCandidatesOutsideCode,
  scanInlineTagsOutsideCode,
} from "@cssdoc/core/lite";
import { markdownCodeRanges } from "@cssdoc/core/prose";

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
