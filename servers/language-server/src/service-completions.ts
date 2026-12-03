import type { CssDocConfiguration } from "@cssdoc/core";
import { detectEmbeddedHost, extractCssBlocks, projectCss } from "@cssdoc/embedded";
import { completeDirectiveTags, releaseStageCompletions } from "@cssdoc/providers";
import { COMMENT_END_TEXT, DOC_COMMENT_START_TEXT } from "@cssdoc/regex";

import { CSS_LANGUAGES, hostForLanguageId } from "./service-embedded-authoring.ts";
import { rangeOf } from "./service-position.ts";
import type { LspCompletion } from "./service-types.ts";

/** Recognizes a partially typed documentation tag at the cursor. */
const COMPLETION_TAG = /(?:^|[\s*])@[\w-]*$/u;
/** Recognizes a partially typed inline tag after its opening brace. */
const COMPLETION_INLINE_TAG = /\{@[\w-]*$/u;
/** Captures the typed suffix of a documentation tag name. */
const COMPLETION_TAG_SUFFIX = /^[\w-]*/u;
/** Recognizes a release-stage value at the cursor. */
const RELEASE_STAGE_VALUE = /@stage[ \t]+[\w-]*$/u;

/** Checks for a tag or stage value before projecting an embedded document. */
function isDocCompletionCandidate(before: string, open: number): boolean {
  return (
    RELEASE_STAGE_VALUE.test(before.slice(open)) ||
    COMPLETION_INLINE_TAG.test(before) ||
    COMPLETION_TAG.test(before)
  );
}

/** Complete canonical tag names inside an authoring directive. */
export function directiveTagCompletions(
  text: string,
  offset: number,
  path: string | undefined,
  languageId: string | undefined,
  configuration: () => CssDocConfiguration,
): LspCompletion[] | undefined {
  const before = text.slice(0, offset);
  if (before.lastIndexOf("/*") <= before.lastIndexOf(COMMENT_END_TEXT)) return undefined;
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  if (!host && (!languageId || !CSS_LANGUAGES.has(languageId))) return undefined;
  const projected = host ? projectCss(text, { host }) : text;
  const config = configuration();
  const context = completeDirectiveTags(projected, offset, config);
  if (!context) return undefined;
  const range = rangeOf(text, context.start, context.end);
  return context.tags.map((tag) => ({
    label: tag,
    kind: 14,
    detail: "directive tag",
    textEdit: { range, newText: tag },
  }));
}

/** Complete tags and stage values in authoring comments. */
export function docTagCompletions(
  text: string,
  offset: number,
  path: string | undefined,
  languageId: string | undefined,
  configuration: () => CssDocConfiguration,
): LspCompletion[] | undefined {
  const before = text.slice(0, offset);
  const open = before.lastIndexOf(DOC_COMMENT_START_TEXT);
  if (open === -1 || open <= before.lastIndexOf(COMMENT_END_TEXT)) {
    return undefined;
  }
  if (!isDocCompletionCandidate(before, open)) return undefined;
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  const authoring =
    (languageId && CSS_LANGUAGES.has(languageId)) ||
    (host !== undefined &&
      extractCssBlocks(text, { host }).some(
        (block) => offset >= block.start.offset && offset <= block.start.offset + block.css.length,
      ));
  if (!authoring) return undefined;
  const config = configuration();
  const stages = stageValueCompletions(text, before, open, offset, config);
  if (stages !== undefined) return stages;
  if (COMPLETION_INLINE_TAG.test(before)) {
    return tagCompletions(text, before, offset, config, true);
  }
  return tagCompletions(text, before, offset, config, false);
}

/** Complete a partially typed tag within its syntactic context. */
function tagCompletions(
  text: string,
  before: string,
  offset: number,
  configuration: CssDocConfiguration,
  inline: boolean,
): LspCompletion[] {
  const seen = new Set<string>();
  const tagStart = before.lastIndexOf("@");
  const tagEnd = offset + (COMPLETION_TAG_SUFFIX.exec(text.slice(offset))?.[0].length ?? 0);
  const range = rangeOf(text, tagStart, tagEnd);
  return configuration.supportedTagDefinitions
    .filter((tag) => {
      if ((tag.syntaxKind === "inline") !== inline || seen.has(tag.tagName)) return false;
      seen.add(tag.tagName);
      return true;
    })
    .map((tag) => ({
      label: tag.tagName,
      kind: 14,
      detail: `${tag.syntaxKind} tag`,
      documentation: tag.description,
      textEdit: { range, newText: tag.tagName },
    }));
}

/** Complete an `@stage` value without offering block-tag completions. */
function stageValueCompletions(
  text: string,
  before: string,
  commentStart: number,
  offset: number,
  configuration: CssDocConfiguration,
): LspCompletion[] | undefined {
  if (!RELEASE_STAGE_VALUE.test(before.slice(commentStart))) return undefined;
  const commentText = before.slice(commentStart);
  const valueStart =
    commentStart + Math.max(commentText.lastIndexOf(" "), commentText.lastIndexOf("\t")) + 1;
  const end = offset + (COMPLETION_TAG_SUFFIX.exec(text.slice(offset))?.[0].length ?? 0);
  return releaseStageCompletions(configuration).map((completion) => ({
    label: completion.label,
    kind: 14,
    detail: completion.detail,
    textEdit: { range: rangeOf(text, valueStart, end), newText: completion.label },
  }));
}
