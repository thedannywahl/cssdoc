import {
  CARRIAGE_RETURN_CHAR,
  LINE_FEED_CHAR,
  LINE_ENDING as FIRST_LINE_END,
  type NamedRegExp,
} from "@cssdoc/regex";

import { blockSourceRange, type DocCommentBlock } from "../blocks.ts";
import type { CssDocConfiguration } from "../configuration.ts";
import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { privateHeaderMarkers, scanInlineMetadata } from "../inline.ts";
import type { ParsedDoc } from "./model.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses an example header with labels and privacy metadata. */
const HEADER =
  /^[ \t]*(?:(?:(?<labels>[a-z0-9]+(?:-[a-z0-9]+)*(?:[ \t]*,[ \t]*[a-z0-9]+(?:-[a-z0-9]+)*)*)(?:[ \t]+\{@private\})?|\{@private\})[ \t]*)?$/u as NamedRegExp<
    LocalCaptureNames["grammar/examples.HEADER"]
  >;
/**
 * Check whether an example header contains valid labels and privacy metadata.
 *
 * @param header - The text between `@example` and its divider.
 * @returns Whether the header conforms to the example grammar.
 */
export function isExampleHeader(header: string): boolean {
  return HEADER.test(header);
}
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Associates parsed labels with the next example entry. */
function storeExampleLabels(doc: ParsedDoc, labels: string): void {
  (doc.exampleLabels ??= {})[doc.examples.length] = [
    ...new Set(labels.split(",").map((label) => label.trim())),
  ];
}

/** Stores an example body and its source span. */
function appendStructuredExample(
  doc: ParsedDoc,
  block: DocCommentBlock,
  raw: string,
  proseStart: number,
  firstLineLength: number,
  firstLineEnd: number,
): void {
  let bodyEnd = block.text.length;
  if (block.text.endsWith(CARRIAGE_RETURN_CHAR)) {
    const last = blockSourceRange(block, bodyEnd - 1, bodyEnd);
    if (raw[last.end] === LINE_FEED_CHAR) bodyEnd--;
  }
  let bodyStart = proseStart;
  if (bodyStart === firstLineLength && firstLineEnd >= 0 && bodyStart < bodyEnd) {
    const ending = FIRST_LINE_END.exec(block.text.slice(bodyStart));
    if (ending?.index === 0) bodyStart += Math.min(ending[0].length, bodyEnd - bodyStart);
  }
  (doc.exampleSpans ??= {})[doc.examples.length] = blockSourceRange(block, bodyStart, bodyEnd);
  doc.examples.push(block.text.slice(bodyStart, bodyEnd));
}

/** Parses labels and privacy metadata from an example header. */
function exampleHeaderLabels(
  header: string,
  configuration: CssDocConfiguration,
): string | undefined {
  let labelHeader = header;
  for (const metadata of scanInlineMetadata(header, configuration).toReversed()) {
    if (!metadata.metadata?.parents.includes("example") || !metadata.closed) continue;
    labelHeader = `${labelHeader.slice(0, metadata.start)} ${labelHeader.slice(metadata.end)}`;
  }
  return HEADER.exec(labelHeader)?.groups?.labels;
}

/** Parses labels and privacy metadata from an example header. */
function parseExampleHeader(
  block: DocCommentBlock,
  tagName: string,
  configuration: CssDocConfiguration,
): {
  firstLine: string;
  firstLineEnd: number;
  proseStart: number | undefined;
  header: string;
  labels?: string;
} {
  const firstLineEnd = block.text.search(FIRST_LINE_END);
  let firstLine = block.text.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  if (firstLineEnd >= 0 && firstLine.endsWith(CARRIAGE_RETURN_CHAR)) {
    firstLine = firstLine.slice(0, -1);
  }
  const proseStart = block.header?.proseStart;
  const header = firstLine.slice(tagName.length + 1, block.header?.dividerStart);
  const labels = exampleHeaderLabels(header, configuration);
  return {
    firstLine,
    firstLineEnd,
    proseStart,
    header,
    ...(labels ? { labels } : {}),
  };
}

/** Parses and stores an example block and its metadata. */
export function applyExampleBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tagName: string,
  raw: string,
  configuration: CssDocConfiguration,
): void {
  const parsed = parseExampleHeader(block, tagName, configuration);
  if (parsed.proseStart === undefined) return;
  if (privateHeaderMarkers(parsed.header, configuration).length > 0) {
    (doc.privateExamples ??= []).push(doc.examples.length);
  }
  if (parsed.labels) storeExampleLabels(doc, parsed.labels);
  appendStructuredExample(
    doc,
    block,
    raw,
    parsed.proseStart,
    parsed.firstLine.length,
    parsed.firstLineEnd,
  );
}
