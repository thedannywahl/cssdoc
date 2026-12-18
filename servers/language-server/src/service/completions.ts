import type { CssDocConfiguration } from "@cssdoc/core";
import { resolveParser } from "@cssdoc/dialects";
import { detectEmbeddedHost, extractCssBlocks, projectCss } from "@cssdoc/embedded";
import type { CssDocIndex } from "@cssdoc/index";
import {
  PART_SURFACE_TAGS,
  completePartModifierSubjects,
  completePartPseudoSubjects,
  completePartStateSubjects,
  completeCustomBlockMetadata,
  completeCustomBlockValue,
  completeDirectiveTags,
  partSurfaceCompletionAt,
  releaseStageCompletions,
} from "@cssdoc/providers";
import { COMMENT_END_TEXT, DOC_COMMENT_START_TEXT } from "@cssdoc/regex";

import { authoringRecordAt } from "./authoring-record.ts";
import {
  CSS_LANGUAGES,
  embeddedAuthoring,
  hostForLanguageId,
  stylesheetDialect,
} from "./embedded-authoring.ts";
import { tryCreateAuthoringIndex } from "./embedded-index.ts";
import type { EmbeddedOptionsCache } from "./embedded-options.ts";
import { rangeOf } from "./position.ts";
import type { ConfigScope, LspCompletion } from "./types.ts";

/** Recognizes a partially typed documentation tag at the cursor. */
const COMPLETION_TAG = /(?:^|[\s*])@[\w-]*$/u;
/** Recognizes a partially typed inline tag after its opening brace. */
const COMPLETION_INLINE_TAG = /\{@[\w-]*$/u;
/** Captures the typed suffix of a documentation tag name. */
const COMPLETION_TAG_SUFFIX = /^[\w-]*/u;
/** Recognizes a release-stage value at the cursor. */
const RELEASE_STAGE_VALUE = /@stage[ \t]+[\w-]*$/u;
/** Selects subject completions by part surface tag. */
const PART_COMPLETIONS = {
  pseudo: completePartPseudoSubjects,
  cssstate: completePartStateSubjects,
  modifier: completePartModifierSubjects,
};
/** Labels completion items by part surface tag. */
const PART_COMPLETION_DETAILS = {
  pseudo: "part pseudo-element",
  cssstate: "part CSS state",
  modifier: "part modifier",
};

/** Copies provider completion data into the LSP completion shape. */
export function toCompletion(c: {
  label: string;
  detail?: string;
  documentation?: string;
  deprecated?: boolean;
  sortText?: string;
}): LspCompletion {
  return {
    label: c.label,
    detail: c.detail,
    documentation: c.documentation,
    deprecated: c.deprecated,
    sortText: c.sortText,
  };
}

/** Checks for a tag or stage value before projecting an embedded document. */
function isDocCompletionCandidate(before: string, open: number): boolean {
  return (
    RELEASE_STAGE_VALUE.test(before.slice(open)) ||
    COMPLETION_INLINE_TAG.test(before) ||
    COMPLETION_TAG.test(before)
  );
}

/** Check whether the cursor is in a stylesheet or embedded CSS block. */
export function isAuthoringPosition(
  text: string,
  offset: number,
  path: string | undefined,
  languageId: string | undefined,
): boolean {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  return (
    (languageId !== undefined && CSS_LANGUAGES.has(languageId)) ||
    (host !== undefined &&
      extractCssBlocks(text, { host }).some(
        (block) => offset >= block.start.offset && offset <= block.start.offset + block.css.length,
      ))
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
  const tagCandidate = isDocCompletionCandidate(before, open);
  if (!tagCandidate && !before.slice(before.lastIndexOf("\n") + 1).includes("@")) return undefined;
  if (!isAuthoringPosition(text, offset, path, languageId)) return undefined;
  const config = configuration();
  const stages = stageValueCompletions(text, before, open, offset, config);
  if (stages !== undefined) return stages;
  if (COMPLETION_INLINE_TAG.test(before)) {
    return (
      customBlockCompletions(text, open, offset, config, true) ??
      tagCompletions(text, before, offset, config, true)
    );
  }
  const values = customBlockCompletions(text, open, offset, config, false);
  if (values !== undefined) return values;
  if (!tagCandidate) return undefined;
  return tagCompletions(text, before, offset, config, false);
}

/** Complete part pseudo subjects using the current document's CSS-backed surfaces. */
export function partPseudoCompletions(
  text: string,
  offset: number,
  path: string | undefined,
  languageId: string | undefined,
  scope: ConfigScope,
  options: EmbeddedOptionsCache,
): LspCompletion[] | undefined {
  if (!isPseudoCompletionCandidate(text, offset)) return undefined;
  if (!isAuthoringPosition(text, offset, path, languageId)) return undefined;
  const embedded = embeddedAuthoring(text, path, languageId, options);
  const css = embedded?.text ?? text;
  const index = tryCreateAuthoringIndex(
    css,
    {
      file: path,
      configuration: scope.configuration,
      parse: embedded?.parse ?? resolveParser(stylesheetDialect(path, languageId)),
      interpolations: embedded?.interpolations,
      recordEndOffsets: embedded?.recordEndOffsets,
    },
    embedded?.generatedRoots,
  );
  return index && partPseudoCompletionsInIndex(css, text, offset, index, scope.configuration);
}

/** Skip index construction outside an unfinished documentation header. */
function isPseudoCompletionCandidate(text: string, offset: number): boolean {
  const before = text.slice(0, offset);
  const open = before.lastIndexOf(DOC_COMMENT_START_TEXT);
  return (
    open !== -1 &&
    open > before.lastIndexOf(COMMENT_END_TEXT) &&
    before.slice(before.lastIndexOf("\n") + 1).includes("@")
  );
}

/** Translate a matching record's pseudo suggestions into editor completion items. */
function partPseudoCompletionsInIndex(
  css: string,
  text: string,
  offset: number,
  index: CssDocIndex,
  configuration: CssDocConfiguration | undefined,
): LspCompletion[] | undefined {
  const record = authoringRecordAt(css, offset, index);
  if (!record) return undefined;
  const { info, start, end } = record;
  for (const tag of PART_SURFACE_TAGS) {
    const context = partSurfaceCompletionAt(
      css.slice(start, end),
      offset - start,
      configuration,
      tag,
    );
    if (!context) continue;
    const range = rangeOf(text, start + context.start, start + context.end);
    const subjects = PART_COMPLETIONS[tag](info, context.prefix);
    if (tag === "modifier" && subjects.length === 0) return undefined;
    return subjects.map((label) => ({
      label,
      kind: 14,
      detail: PART_COMPLETION_DETAILS[tag],
      textEdit: { range, newText: label },
    }));
  }
  return undefined;
}

/** Translate shared custom-block suggestions into editor completion items. */
function customBlockCompletions(
  text: string,
  open: number,
  offset: number,
  configuration: CssDocConfiguration,
  inline: boolean,
): LspCompletion[] | undefined {
  const close = text.indexOf(COMMENT_END_TEXT, offset);
  const comment = text.slice(open, close === -1 ? text.length : close + COMMENT_END_TEXT.length);
  if (inline) {
    const metadata = completeCustomBlockMetadata(comment, offset - open, configuration);
    if (!metadata) return undefined;
    const range = rangeOf(text, open + metadata.start, open + metadata.end);
    return metadata.tags.map((tag) => ({
      label: tag.tagName,
      kind: 14,
      detail: "inline tag",
      documentation: tag.description,
      textEdit: { range, newText: tag.tagName },
    }));
  }
  const completion = completeCustomBlockValue(comment, offset - open, configuration);
  if (!completion) return undefined;
  const range = rangeOf(text, open + completion.start, open + completion.end);
  return completion.values.map((value) => ({
    label: value.label,
    kind: 14,
    detail: "custom block value",
    textEdit: { range, newText: value.text },
  }));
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
