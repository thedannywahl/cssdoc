import {
  type parseDocComment,
  type CssDocConfiguration,
  type CssDocTagDefinition,
  type DocCommentBlock,
  type InlineTag,
  fencedProseRanges,
  inlineCodeRanges,
  scanInlineMetadata,
  scanSelectorHeaderCandidates,
  scanSelectorHeaderMetadata,
  scanInlineTagCandidatesOutsideCode,
  resolveCustomBlockMetadata,
  splitModifierArg,
  splitAstPartArg,
} from "@cssdoc/core";
import { COMMENT_LINE_PREFIX, LINE_ENDING, type NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { AuthoredDocTag, Position, SourceSpan } from "./model-types.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures modifier and part tags with their remaining authored text. */
const AUTHORED_MEMBER = /^@(?<kind>modifier|part)\s(?<text>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["authored.AUTHORED_MEMBER"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Stores the first source span associated with an authored member name. */
function recordFirstTagLine(lines: Map<string, SourceSpan>, name: string, span: SourceSpan): void {
  if (!lines.has(name)) lines.set(name, span);
}

/** Parses an authored modifier or part name and records its tag span. */
function recordAuthoredTagLine(
  kind: string,
  argument: string,
  span: SourceSpan,
  modifierLines: Map<string, SourceSpan>,
  partLines: Map<string, SourceSpan>,
): void {
  if (kind === "modifier") {
    const { name } = splitModifierArg(argument.trimStart());
    recordFirstTagLine(modifierLines, name, span);
    return;
  }
  const { name } = splitAstPartArg(argument.trimStart());
  recordFirstTagLine(partLines, name, span);
}

/** Reads the first tag token from a scanner-owned block without reinterpreting its boundaries. */
function authoredDocTagName(text: string): { name: string; tagEnd: number } {
  let tagEnd = text.startsWith("@") ? 1 : 0;
  while (tagEnd < text.length) {
    const code = text.codePointAt(tagEnd);
    if (code === undefined) break;
    if (
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      (code >= 48 && code <= 57) ||
      code === 45
    ) {
      tagEnd++;
      continue;
    }
    break;
  }
  return { name: text.slice(1, tagEnd), tagEnd };
}

/**
 * Map a UTF-16 source offset to its original position.
 *
 * @param text - Source-preserved text, including its original line endings.
 * @param offset - Offset within the text.
 * @param base - Original one-based position of the text.
 * @returns The position after accounting for LF, CRLF, and CR line endings.
 */
export function sourcePositionAt(text: string, offset: number, base: Position): Position {
  let { line } = base;
  let { column } = base;
  for (let index = 0; index < offset; index++) {
    if (text[index] === "\r") {
      if (text[index + 1] === "\n" && index + 1 < offset) index++;
      line++;
      column = 1;
    } else if (text[index] === "\n") {
      line++;
      column = 1;
    } else {
      column++;
    }
  }
  return { line, column };
}

/** Finds the first line boundary in a tag block. */
function firstLineEnd(text: string): number {
  let end = text.length;
  for (const ending of ["\r", "\n"]) {
    const offset = text.indexOf(ending);
    if (offset !== -1 && offset < end) end = offset;
  }
  return end;
}

/** Returns the first-line argument after a tag name, excluding prose after a divider. */
function authoredTagArgument(block: DocCommentBlock, tagEnd: number): string {
  const end = firstLineEnd(block.text);
  return block.text.slice(tagEnd, block.header?.argumentEnd ?? end).trim();
}

/** Returns the first-line header through its argument and inline metadata. */
function authoredTagHeaderText(block: DocCommentBlock): string {
  const end = block.header?.dividerStart ?? firstLineEnd(block.text);
  return block.text.slice(0, end);
}

/** Returns prose after the first-line divider or any continuation lines. */
function authoredTagProseText(block: DocCommentBlock): string {
  const end = firstLineEnd(block.text);
  if (block.header) return block.text.slice(block.header.proseStart);
  const lineEndingLength =
    block.text[end] === "\r" && block.text[end + 1] === "\n" ? 2 : block.text[end] ? 1 : 0;
  return block.text.slice(end + lineEndingLength);
}

/** Merges overlapping inline-code and fenced-code ranges for the candidate scanner. */
function protectedAuthoredCodeRanges(text: string): Array<{ start: number; end: number }> {
  const ranges = [...inlineCodeRanges(text), ...fencedProseRanges(text)].sort(
    (left, right) => left.start - right.start || left.end - right.end,
  );
  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/** Finds the optional first-word kind of an `@remarks` header. */
function authoredRemarkKind(block: DocCommentBlock, tagEnd: number): string | undefined {
  const argument = authoredTagArgument(block, tagEnd);
  let firstWordEnd = argument.length;
  for (let index = 0; index < argument.length; index++) {
    if (argument[index] === " " || argument[index] === "\t") {
      firstWordEnd = index;
      break;
    }
  }
  const firstWord = argument.slice(0, firstWordEnd);
  return firstWord && !firstWord.startsWith("{@") ? firstWord : undefined;
}

/** Computes tag support and parsed remark-kind metadata. */
function authoredTagSupport(
  definition: CssDocTagDefinition | undefined,
  configuration: CssDocConfiguration,
  remarkKind: string | undefined,
): Pick<
  AuthoredDocTag,
  "known" | "enabled" | "allowMultiple" | "remarkKindKnown" | "remarkKindEnabled"
> {
  const known = definition !== undefined && definition.syntaxKind !== "inline";
  const enabled = known && configuration.isTagSupported(definition);
  return {
    known,
    enabled,
    ...(definition === undefined ? {} : { allowMultiple: definition.allowMultiple }),
    ...(remarkKind === undefined
      ? {}
      : {
          remarkKindKnown: configuration.isRemarkKindKnown(remarkKind),
          remarkKindEnabled: configuration.isRemarkKindEnabled(remarkKind),
        }),
  };
}

/** Reads the current example labels and advances only for an enabled example tag. */
function authoredExampleLabels(
  canonicalName: string | undefined,
  enabled: boolean,
  hasDivider: boolean,
  doc: ReturnType<typeof parseDocComment>,
  exampleIndex: { value: number },
): readonly string[] | undefined {
  if (canonicalName !== "example" || !enabled || !hasDivider) return undefined;
  const labels = doc.exampleLabels?.[exampleIndex.value];
  exampleIndex.value++;
  return labels;
}

/** Adds the matching effective prose body and its source range to one authored tag. */
function authoredTagProse(
  block: DocCommentBlock,
  canonicalName: string | undefined,
  raw: string,
  base: Position | undefined,
  doc: ReturnType<typeof parseDocComment>,
): AuthoredDocTag["prose"] | undefined {
  const body = doc.prose.find(
    (candidate) =>
      candidate.tag === canonicalName &&
      candidate.span.start >= block.start &&
      candidate.span.start <= block.end,
  );
  if (!body) return undefined;
  const text = canonicalName === "example" ? (body.text.split(LINE_ENDING, 1)[0] ?? "") : body.text;
  const start = base ? sourcePositionAt(raw, body.span.start, base) : undefined;
  const end = base ? sourcePositionAt(raw, body.span.start + text.length, base) : undefined;
  return {
    text,
    mode: body.mode,
    ...(start === undefined || end === undefined ? {} : { span: { start, end } }),
  };
}

/** Selects CSS-aware scanning for selector-backed tag headers. */
function authoredHeaderMetadata(
  header: string,
  canonicalName: string | undefined,
  configuration: CssDocConfiguration,
): InlineTag[] {
  const metadata = ["modifier", "part", "wrapper"].includes(canonicalName ?? "")
    ? scanSelectorHeaderMetadata(header, configuration)
    : scanInlineMetadata(header, configuration);
  return metadata.map((tag) => {
    const resolved = configuration.tryResolveTagDefinition(tag.tag);
    if (!resolved) return tag;
    const { metadata: _metadata, ...rest } = tag;
    return {
      ...rest,
      tag: resolved.canonicalName,
      ...(resolved.metadata ? { metadata: resolved.metadata } : {}),
    };
  });
}

/** Collects inline candidates while respecting CSS selector-header boundaries. */
function authoredInlineCandidates(
  text: string,
  header: string,
  canonicalName: string | undefined,
  configuration: CssDocConfiguration,
): AuthoredDocTag["inlineTagCandidates"] {
  const selectorHeader = ["modifier", "part", "wrapper"].includes(canonicalName ?? "");
  const bodyStart = selectorHeader ? header.length : 0;
  const body = text.slice(bodyStart);
  const candidates = [
    ...(selectorHeader ? scanSelectorHeaderCandidates(header, configuration) : []),
    ...scanInlineTagCandidatesOutsideCode(
      body,
      protectedAuthoredCodeRanges(body),
      configuration,
    ).map((candidate) => ({
      ...candidate,
      start: candidate.start + bodyStart,
      end: candidate.end + bodyStart,
    })),
  ];
  return candidates.map(({ name, start, end }) => ({
    name,
    start,
    end,
    known: configuration.tryGetTagDefinition(name) !== undefined,
  }));
}

/** Resolves canonical identity and typed-block metadata permissions. */
function authoredTagContract(
  name: string,
  configuration: CssDocConfiguration,
): Pick<AuthoredDocTag, "canonicalName" | "customBlockMetadata"> {
  const definition = configuration.tryGetTagDefinition(name);
  const resolved = configuration.tryResolveTagDefinition(name);
  const canonicalName = resolved?.canonicalName ?? definition?.canonicalName;
  return {
    ...(canonicalName === undefined ? {} : { canonicalName }),
    ...(resolved?.customBlock
      ? { customBlockMetadata: resolveCustomBlockMetadata(resolved, configuration).tags }
      : {}),
  };
}

/** Collects source-preserving syntax and support state for one authored tag. */
function authoredDocTag(
  block: DocCommentBlock,
  raw: string,
  base: Position | undefined,
  configuration: CssDocConfiguration,
  doc: ReturnType<typeof parseDocComment>,
  exampleIndex: { value: number },
): AuthoredDocTag {
  const { name, tagEnd } = authoredDocTagName(block.text);
  const definition = configuration.tryGetTagDefinition(name);
  const contract = authoredTagContract(name, configuration);
  const { canonicalName } = contract;
  const remarkKind = canonicalName === "remarks" ? authoredRemarkKind(block, tagEnd) : undefined;
  const support = authoredTagSupport(definition, configuration, remarkKind);
  const exampleLabels = authoredExampleLabels(
    canonicalName,
    support.enabled,
    block.header !== undefined,
    doc,
    exampleIndex,
  );
  const headerText = authoredTagHeaderText(block);
  const start = base ? sourcePositionAt(raw, block.start, base) : undefined;
  const end = base ? sourcePositionAt(raw, block.end, base) : undefined;
  const prose = authoredTagProse(block, canonicalName, raw, base, doc);
  return {
    name,
    ...contract,
    text: block.text,
    headerText,
    headerMetadata: authoredHeaderMetadata(headerText, canonicalName, configuration),
    argument: authoredTagArgument(block, tagEnd),
    proseText: authoredTagProseText(block),
    ...(prose === undefined ? {} : { prose }),
    hasDivider: block.header !== undefined,
    inlineTagCandidates: authoredInlineCandidates(
      block.text,
      headerText,
      canonicalName,
      configuration,
    ),
    ...support,
    ...(remarkKind === undefined ? {} : { remarkKind }),
    ...(exampleLabels === undefined ? {} : { exampleLabels }),
    ...(start === undefined || end === undefined ? {} : { span: { start, end } }),
  };
}

/** Collects tag syntax, configured support, and source ranges for author-side diagnostics. */
export function authoredDocTags(
  doc: ReturnType<typeof parseDocComment>,
  raw: string,
  base: Position | undefined,
  configuration: CssDocConfiguration,
): AuthoredDocTag[] {
  const exampleIndex = { value: 0 };
  return doc.blocks.map((block) =>
    authoredDocTag(block, raw, base, configuration, doc, exampleIndex),
  );
}

/**
 * Scan a doc comment's raw text (PostCSS `Comment.text`, still `*`-line-prefixed) for `@modifier`/
 * `@part` tag-opening lines, deriving each one's name via the same grammar used to parse its
 * description. Uses the *raw* text (not `stripCommentFraming`'s trimmed output) so line index `i`
 * stays aligned 1:1 with `startLine + i` — trimming can drop leading blank lines and shift the offset.
 */
export function scanAuthoredTagLines(
  text: string,
  startLine: number,
): { modifierLines: Map<string, SourceSpan>; partLines: Map<string, SourceSpan> } {
  const modifierLines = new Map<string, SourceSpan>();
  const partLines = new Map<string, SourceSpan>();
  const lines = text.split("\n");
  for (const [i, line] of lines.entries()) {
    const stripped = line.replace(COMMENT_LINE_PREFIX, "");
    const m = AUTHORED_MEMBER.exec(stripped);
    if (!m) continue;
    const lineNumber = startLine + i;
    const span: SourceSpan = {
      start: { line: lineNumber, column: 1 },
      end: { line: lineNumber, column: line.length + 1 },
    };
    recordAuthoredTagLine(m[1], m[2], span, modifierLines, partLines);
  }
  return { modifierLines, partLines };
}
