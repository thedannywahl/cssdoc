import { expect, test } from "vite-plus/test";

import { blockSourceRange, collectDocCommentBlocks } from "../src/blocks.ts";
import { CssDocConfiguration } from "../src/configuration.ts";
import { frameCommentLines } from "../src/framing.ts";
import {
  parsePlainDocComment as parseDocComment,
  recordNameOf,
  stripCommentFraming,
} from "../src/grammar.ts";

test("comment framing preserves source ranges through CRLF and non-BMP text", () => {
  const raw = "/**\r\n * @remarks - 😀 First\r\n *   second\r\n *\r\n */";
  const lines = frameCommentLines(raw, "framed");

  expect(lines.map((line) => line.text)).toEqual([
    "\r",
    "@remarks - 😀 First\r",
    "  second\r",
    "\r",
    " ",
  ]);

  for (const line of lines) {
    expect(raw.slice(line.start, line.end)).toBe(line.text);
  }
  const remark = lines[1];

  expect(remark.start).toBe(raw.indexOf("@remarks"));
  expect(
    raw.slice(
      remark.start + remark.text.indexOf("😀"),
      remark.start + remark.text.indexOf("😀") + 2,
    ),
  ).toBe("😀");
  expect(stripCommentFraming(raw)).toBe("@remarks - 😀 First\r\n  second");
});

test("tag block ranges map multiline framed text back to UTF-16 source offsets", () => {
  const raw = [
    "/**",
    " * @component button",
    " * @remarks - 😀 First",
    " *   second",
    " * @example",
    " *   content",
    " */",
  ].join("\r\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());

  expect(blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
    "@component button",
    "@remarks - 😀 First\r\n *   second",
    "@example\r\n *   content",
  ]);
  expect(blocks.map((block) => block.text)).toEqual([
    "@component button\r",
    "@remarks - 😀 First\r\n  second\r",
    "@example\r\n  content",
  ]);
});

test("block text ranges map through CRLF framing and UTF-16 characters", () => {
  const raw = "/**\r\n * @remarks 😀 first\r\n *   second\r\n */";
  const [block] = collectDocCommentBlocks(raw, new CssDocConfiguration());
  for (const segment of block.segments) {
    expect(raw.slice(segment.sourceStart, segment.sourceStart + segment.length)).toBe(
      block.text.slice(segment.textStart, segment.textStart + segment.length),
    );
  }
  const emoji = block.text.indexOf("😀");
  const second = block.text.indexOf("second");
  const newline = block.text.indexOf("\r\n");
  const lineBreak = blockSourceRange(block, newline, newline + 2);

  expect(raw.slice(lineBreak.start, lineBreak.end)).toBe("\r\n");

  const span = blockSourceRange(block, emoji, second + "second".length);

  expect(raw.slice(span.start, span.end)).toBe("😀 first\r\n *   second");

  const nextLine = blockSourceRange(block, second, second + "second".length);

  expect(raw.slice(nextLine.start, nextLine.end)).toBe("second");
  expect(blockSourceRange(block, second, second)).toEqual({
    start: raw.indexOf("second"),
    end: raw.indexOf("second"),
  });
  expect(() => blockSourceRange(block, -1, 0)).toThrow(RangeError);
  expect(() => blockSourceRange(block, 0, block.text.length + 1)).toThrow(RangeError);
});

test("block range boundaries select the correct side of removed comment framing", () => {
  const raw = "/**\n * @remarks - first\n * second\n *\n * third\n */";
  const [block] = collectDocCommentBlocks(raw);
  for (const word of ["first", "second", "third"]) {
    const start = block.text.indexOf(word);
    const range = blockSourceRange(block, start, start + word.length);

    expect(raw.slice(range.start, range.end)).toBe(word);

    const next = blockSourceRange(block, start, start);

    expect(next.start).toBe(raw.indexOf(word));
  }
  const firstLineEnd = block.text.indexOf("\n") + 1;

  expect(blockSourceRange(block, 0, firstLineEnd).end).toBe(raw.indexOf("\n * second") + 1);
});

test("CR-only comment lines retain tag boundaries and exact UTF-16 source mappings", () => {
  const raw = [
    "/**",
    " * @example -",
    " * ```css",
    " * 😀 @component hidden",
    " * ```",
    " * @component actual",
    " */",
  ].join("\r");
  const blocks = collectDocCommentBlocks(raw);

  expect(blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
    "@example -\r * ```css\r * 😀 @component hidden\r * ```",
    "@component actual",
  ]);
  expect(blocks[0].text).toBe("@example -\r```css\r😀 @component hidden\r```");

  for (const block of blocks) {
    for (const segment of block.segments) {
      expect(raw.slice(segment.sourceStart, segment.sourceStart + segment.length)).toBe(
        block.text.slice(segment.textStart, segment.textStart + segment.length),
      );
    }
  }
  const start = blocks[0].text.indexOf("😀");
  const end = blocks[0].text.indexOf("@component") + "@component".length;
  const range = blockSourceRange(blocks[0], start, end);

  expect(raw.slice(range.start, range.end)).toBe("😀 @component");

  const acrossLines = blockSourceRange(blocks[0], start, blocks[0].text.length);

  expect(raw.slice(acrossLines.start, acrossLines.end)).toBe("😀 @component hidden\r * ```");
  expect(recordNameOf(raw)).toBe("actual");
});

test("CR-only prose and labeled examples parse across lines", () => {
  const raw = "/**\r * @remarks First\r *   second\r * @example docs -\r * Example\r */";
  const parsed = parseDocComment(raw);

  expect(stripCommentFraming(raw)).toBe("@remarks First\r  second\r@example docs -\rExample");
  expect(parsed.remarks).toBe("First\r  second");
  expect(parsed.exampleLabels).toEqual({ 0: ["docs"] });
  expect(parsed.examples).toEqual(["Example"]);
});
