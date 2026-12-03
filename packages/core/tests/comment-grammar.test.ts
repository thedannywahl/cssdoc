import { parse as parsePostcss } from "postcss";
import { expect, test } from "vite-plus/test";

import { blockSourceRange, collectDocCommentBlocks, docCommentFenceRanges } from "../src/blocks.ts";
import { frameCommentLines } from "../src/framing.ts";
import { cssDocEntrySchema } from "../src/generated/model-schema.ts";
import {
  parsePlainDocComment as parseDocComment,
  recordNameOf,
  splitPartArg,
  stripCommentFraming,
} from "../src/grammar.ts";
import {
  CssDocConfiguration,
  CssDocTagDefinition,
  parseCssDocs,
  parseDocComment as parseFullDocComment,
  parseInlineLink,
  parseReference,
  resolveEntryDestination,
  scanInlineMetadata,
  scanInlineTags,
  scanInlineTagsOutsideCode,
  selectExamples,
  toJson,
} from "../src/index.ts";
import { inlineCodeRanges, parseDocComment as parseLiteDocComment } from "../src/lite.ts";
import { safeProseUrl } from "../src/prose-url.ts";
import { projectPrivateLinks } from "../src/prose.ts";
import { createModelJsonSchemas } from "../src/schema.ts";
import { scanStructureLine, type StructureBoundaryState } from "../src/structure-boundaries.ts";

test("destination keys distinguish source and provider scopes", () => {
  const destinations = {
    'source("src/a.css")::component:button': "source-a",
    'provider(ui, "src/a.css")::component:button': "provider-a",
    "component:button": "default",
  };
  const entry = { name: "button", kind: "component" as const, source: { file: "src/a.css" } };
  expect(resolveEntryDestination(entry, destinations)).toBe("source-a");
  expect(resolveEntryDestination({ ...entry, source: { file: "src/b.css" } }, destinations)).toBe(
    "default",
  );
  expect(resolveEntryDestination(entry, destinations, { providerId: "ui" })).toBe("provider-a");
  expect(resolveEntryDestination(entry, destinations, { providerId: "other" })).toBe("button");
  expect(resolveEntryDestination({ name: "button", kind: "component" }, destinations)).toBe(
    "default",
  );
});

test("destination lookup reflects changed mappings and insertion order across repeated calls", () => {
  const entry = { name: "button", kind: "component" as const };
  const destinations: Record<string, string> = {
    "component:button#part(.icon)": "not-a-record",
    "component:button": "first",
    button: "second",
  };
  expect(resolveEntryDestination(entry, destinations)).toBe("first");
  destinations["component:button"] = "updated";
  expect(resolveEntryDestination(entry, destinations)).toBe("updated");
  delete destinations["component:button"];
  expect(resolveEntryDestination(entry, destinations)).toBe("second");
  delete destinations.button;
  expect(resolveEntryDestination(entry, destinations)).toBe("button");
});

test("URL safety handles supplementary characters and rejects control characters", () => {
  expect(safeProseUrl("https://example.com/😀")).toBe(true);
  expect(safeProseUrl("https://example.com/😀\u007F")).toBe(false);
  expect(safeProseUrl("https://example.com/😀\u009F")).toBe(false);
});

test("URL safety allows safe relative destinations and restricts images to HTTP(S)", () => {
  expect(safeProseUrl("./image.png", true)).toBe(true);
  expect(safeProseUrl("mailto:author@example.com")).toBe(true);
  expect(safeProseUrl("mailto:author@example.com", true)).toBe(false);
  expect(safeProseUrl("//example.com/image.png", true)).toBe(false);
  expect(safeProseUrl(String.raw`\\example.com/image.png`, true)).toBe(false);
});

test("private-link projection preserves literal labels and protected code", () => {
  const text = [
    String.raw`😀 {@link private-record | *Label*\|safe\}} and {@link private-record}`,
    '{@link public-record} {@link unknown} {@link url("https://example.com") | External}',
    "`{@link private-record}`",
    "```css",
    "{@link private-record}",
    "```",
  ].join("\n\n");
  const projection = projectPrivateLinks(text, "markdown", (reference) =>
    reference.name === "private-record"
      ? "private"
      : reference.name === "public-record"
        ? "public"
        : "unavailable",
  );
  expect(projection.unavailable).toBe(true);
  expect(projection.fragments.filter((fragment) => fragment.kind === "literal")).toEqual([
    { kind: "literal", text: "*Label*|safe}" },
    { kind: "literal", text: "reference" },
  ]);
  expect(
    projection.fragments
      .filter((fragment) => fragment.kind === "prose")
      .map((f) => f.text)
      .join(""),
  ).toContain("`{@link private-record}`");
  expect(
    projection.fragments
      .filter((fragment) => fragment.kind === "prose")
      .map((f) => f.text)
      .join(""),
  ).toContain("```css\n\n{@link private-record}\n\n```");
  expect(text).toContain("{@link private-record |");
});

test("full and lite share prose spans while respecting mode precedence", () => {
  const raw = [
    "/**",
    " * @component button",
    " * @remarks usage - 😀 **important**",
    " * @remarks - ordinary text",
    " * @example docs -",
    " * ```css",
    " * @component hidden",
    " * ```",
    " */",
  ].join("\r\n");
  const config = new CssDocConfiguration();
  config.setProseSettings({
    mode: "auto",
    tags: { "@remarks": "plain" },
    remarkKinds: { usage: "markdown" },
  });
  const full = parseFullDocComment(raw, config);
  const lite = parseLiteDocComment(raw, config);
  expect(full.prose.map((body) => body.mode)).toEqual(["markdown", "plain", "markdown"]);
  expect(lite.prose.map((body) => body.mode)).toEqual(["plain", "plain", "plain"]);
  expect(full.prose.map(({ span }) => span)).toEqual(lite.prose.map(({ span }) => span));
  expect(raw.slice(full.prose[0].span.start, full.prose[0].span.end)).toBe("😀 **important**");
  expect(full.examples).toEqual(["```css\r\n@component hidden\r\n```"]);
  expect(full.prose[2].text).toBe(full.examples[0]);
  expect(full.blocks.map((block) => block.text)).toEqual(lite.blocks.map((block) => block.text));
});

test("auto ignores recognized inline metadata but detects real Markdown", () => {
  const config = new CssDocConfiguration();
  config.setProseSettings({ mode: "auto" });
  const parsed = parseFullDocComment(
    [
      "@remarks - {@link button | **plain label**}",
      "@remarks - ordinary text",
      "@remarks - **strong**",
      "@remarks - one",
      "",
      "two",
    ].join("\n"),
    config,
  );
  expect(parsed.prose.map((body) => body.mode)).toEqual(["plain", "plain", "markdown", "markdown"]);
});

test("auto detects resolved reference and image-reference Markdown", () => {
  const config = new CssDocConfiguration();
  config.setProseSettings({ mode: "auto" });
  const resolvedLink = parseFullDocComment(
    "@remarks - [Guide][ref]\n\n[ref]: https://example.test/guide",
    config,
  );
  const missingLink = parseFullDocComment("@remarks - [Guide][missing]", config);
  const resolvedImage = parseFullDocComment(
    "@remarks - ![Guide][image]\n\n[image]: https://example.test/image.png",
    config,
  );
  const missingImage = parseFullDocComment("@remarks - ![Guide][missing]", config);
  expect(resolvedLink.prose[0].mode).toBe("markdown");
  expect(missingLink.prose[0].mode).toBe("plain");
  expect(resolvedImage.prose[0].mode).toBe("markdown");
  expect(missingImage.prose[0].mode).toBe("plain");
});

test("inline scanner preserves UTF-16 ranges, escapes, nested targets, and incomplete tags", () => {
  const text = String.raw`😀 \{@link escaped} \\{@link source("a|b.css")::component:x | one\} two} {@link unfinished`;
  const tags = scanInlineTags(text);
  expect(tags.map((tag) => text.slice(tag.start, tag.end))).toEqual([
    String.raw`{@link source("a|b.css")::component:x | one\} two}`,
    "{@link unfinished",
  ]);
  expect(tags.map((tag) => tag.closed)).toEqual([true, false]);
  expect(tags.map((tag) => text.slice(tag.start + 1, tag.nameEnd))).toEqual(["@link", "@link"]);
});

test("inline scanner uses the active vocabulary and skips disabled tags", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "custom", syntaxKind: "inline", aliasFor: "link" }),
  );
  configuration.setSupportForTag(configuration.tryGetTagDefinition("link")!, false);
  expect(
    scanInlineTags("{@link disabled} {@custom value} {@unknown value}", configuration),
  ).toEqual([{ start: 17, end: 32, nameEnd: 25, tag: "link", closed: true }]);
});

test("header metadata scanning accepts scoped forms of block and inline tags", () => {
  const header = "@modifier .button--old {@deprecated} {@replacement .button--new} {@interaction}";
  expect(scanInlineTags(header)).toEqual([]);
  expect(scanInlineMetadata(header).map(({ tag }) => tag)).toEqual([
    "deprecated",
    "replacement",
    "interaction",
  ]);
});

test("custom inline metadata carries its argument rule through aliases", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "audience",
      syntaxKind: "inline",
      metadata: { parents: ["modifier"], argument: "required" },
    }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "aud", syntaxKind: "inline", aliasFor: "audience" }),
  );
  const [metadata] = scanInlineMetadata("@modifier .button--busy {@aud value}", configuration);
  expect(metadata).toMatchObject({
    tag: "audience",
    metadata: { parents: ["modifier"], argument: "required" },
  });
});

test("inline link labels treat quotes and brackets as plain text", () => {
  const text = '{@link source("a|b.css")::component:x | An "open [label} {@link next}';
  const tags = scanInlineTags(text);
  expect(tags.map((tag) => text.slice(tag.start, tag.end))).toEqual([
    '{@link source("a|b.css")::component:x | An "open [label}',
    "{@link next}",
  ]);
  expect(tags.every((tag) => tag.closed)).toBe(true);
});

test("inline links decode labels and JSON-quoted external URLs", () => {
  const text = String.raw`{@link source("a|b.css")::component:x | One\|two\} \\ three} {@link url("https://example.test/a?x=1") | Website}`;
  const [reference, url] = scanInlineTags(text);
  expect(parseInlineLink(text, reference)).toEqual({
    ok: true,
    target: { kind: "reference", value: 'source("a|b.css")::component:x' },
    label: String.raw`One|two} \ three`,
  });
  expect(parseInlineLink(text, url)).toEqual({
    ok: true,
    target: { kind: "url", value: "https://example.test/a?x=1" },
    label: "Website",
  });
});

test("inline links keep delimiters inside single-quoted CSS selector strings", () => {
  const text = "{@link component:card#part(:has(') | }')) | Label} {@link next}";
  const [first, second] = scanInlineTags(text);
  expect(parseInlineLink(text, first)).toEqual({
    ok: true,
    target: { kind: "reference", value: "component:card#part(:has(') | }'))" },
    label: "Label",
  });
  expect(text.slice(second.start, second.end)).toBe("{@link next}");
});

test("inline target comments can't terminate nested reference syntax", () => {
  const text = "{@link component:card#part(:is(.x /* ) | } */)) | Label}";
  const [tag] = scanInlineTags(text);
  expect(parseInlineLink(text, tag)).toMatchObject({
    ok: true,
    target: { value: "component:card#part(:is(.x /* ) | } */))" },
    label: "Label",
  });
});

test("inline and member scanners retain CSS escapes and literal label punctuation", () => {
  const target = String.raw`component:card#part(:is([data-x=")"], .x\) /* } ) */))`;
  const text = String.raw`😀 {@link ${target} | a /* " \} tail} {@link next}`;
  const [first, second] = scanInlineTags(text);
  expect(text.slice(first.start, first.end)).toBe(String.raw`{@link ${target} | a /* " \} tail}`);
  expect(text.slice(second.start, second.end)).toBe("{@link next}");
  expect(parseInlineLink(text, first)).toEqual({
    ok: true,
    target: { kind: "reference", value: target },
    label: 'a /* " } tail',
  });
  expect(parseReference(target)).toMatchObject({
    ok: true,
    reference: { member: { kind: "part", subject: String.raw`:is([data-x=")"], .x\) /* } ) */)` } },
  });
  expect(parseReference("card#part(.x /* unterminated )")).toEqual({
    ok: false,
    error: "invalid-reference",
  });
});

test("reference grammar retains scoped identities and nested member subjects", () => {
  expect(parseReference("button")).toEqual({
    ok: true,
    reference: { scope: { kind: "workspace" }, name: "button" },
  });
  expect(parseReference(String.raw`source("src/forms \"legacy\".css")::component:button`)).toEqual({
    ok: true,
    reference: {
      scope: { kind: "source", sourceKey: 'src/forms "legacy".css' },
      kind: "component",
      name: "button",
    },
  });
  expect(
    parseReference(
      `provider(ui, "src/forms.css")::component:button#part(:is([data-x=')'], .icon))`,
    ),
  ).toEqual({
    ok: true,
    reference: {
      scope: { kind: "provider", providerId: "ui", sourceKey: "src/forms.css" },
      kind: "component",
      name: "button",
      member: { kind: "part", subject: ":is([data-x=')'], .icon)" },
    },
  });
  expect(parseReference("component:button#slot()")).toMatchObject({
    ok: true,
    reference: { member: { kind: "slot", subject: "" } },
  });
  expect(parseReference(String.raw`button#part( .name\ )`)).toMatchObject({
    ok: true,
    reference: { member: { kind: "part", subject: String.raw` .name\ ` } },
  });
});

test.each([
  ['source("/etc/passwd")::component:x', "invalid-source-key"],
  ['source("C:/tmp/file.css")::component:x', "invalid-source-key"],
  ['source("src/../file.css")::component:x', "invalid-source-key"],
  ['source("src//file.css")::component:x', "invalid-source-key"],
  [String.raw`source("src/\\\\file.css")::component:x`, "invalid-source-key"],
  [String.raw`source("src/\u000a.css")::component:x`, "invalid-source-key"],
  ['provider(UI, "src/x.css")::component:x', "invalid-provider-id"],
  ['provider(ui, "src/x.css")::x', "invalid-reference"],
  ["component:button#part(:is(.x)", "invalid-reference"],
  ["component:button#part()", "invalid-reference"],
  ["component:button#unknown(x)", "invalid-reference"],
] as const)("rejects invalid structured reference %s", (text, error) => {
  expect(parseReference(text)).toEqual({ ok: false, error });
});

test("inline scanning respects protected ranges and maps label offsets", () => {
  const text = "😀 `{@link hidden}` {@link visible | Label}";
  const start = text.indexOf("`");
  const end = text.indexOf("`", start + 1) + 1;
  const [tag] = scanInlineTagsOutsideCode(text, [{ start, end }]);
  expect(text.slice(tag.start, tag.end)).toBe("{@link visible | Label}");
  expect(text[tag.separator!]).toBe("|");
  expect(parseInlineLink(text, tag)).toEqual({
    ok: true,
    target: { kind: "reference", value: "visible" },
    label: "Label",
  });
  expect(() => scanInlineTagsOutsideCode(text, [{ start: end, end: start }])).toThrow(RangeError);
});

test.each([
  ["{@link}", "missing-target"],
  ["{@link button | }", "invalid-label"],
  [String.raw`{@link button | bad\n}`, "invalid-label"],
  ['{@link url("javascript:alert(1)")}', "invalid-url"],
  ['{@link url("/relative")}', "invalid-url"],
  ['{@link url("//example.test")}', "invalid-url"],
  [String.raw`{@link url("https://example.test/\u000a")}`, "invalid-url"],
  ["{@link url(123)}", "invalid-url"],
  ["{@link unfinished", "incomplete"],
] as const)("inline links report invalid input: %s", (text, error) => {
  const [tag] = scanInlineTags(text);
  expect(parseInlineLink(text, tag)).toEqual({ ok: false, error });
});

test("remarks identify the effective prose occurrence without matching text", () => {
  const raw = `/** @component button
 * @remarks usage - **same**
 * @remarks note - **same**
 * @remarks todo - Private.
 */`;
  const config = new CssDocConfiguration();
  config.setProseSettings({
    mode: "plain",
    remarkKinds: { usage: "markdown" },
  });
  config.setRemarksSettings({ kinds: { note: { enabled: true } } });
  const full = parseFullDocComment(raw, config);
  const lite = parseLiteDocComment(raw, config);
  expect(full.remarks).toBe("**same**");
  expect(full.prose.map((body) => body.field)).toEqual([undefined, "remarks", undefined]);
  expect(full.prose.map((body) => body.field)).toEqual(lite.prose.map((body) => body.field));
  expect(full.prose.find((body) => body.field === "remarks")?.mode).toBe("plain");
  expect(full.prose.find((body) => body.remarkKind === "usage")?.mode).toBe("markdown");
});

test("mode settings resolve aliases and clear inherited overrides", () => {
  const config = new CssDocConfiguration();
  config.addTagDefinition(
    new CssDocTagDefinition({ tagName: "@custom-alias", syntaxKind: "block", aliasFor: "custom" }),
  );
  config.setProseSettings({
    mode: "plain",
    tags: { "@name": "auto", "@custom-alias": "markdown" },
    remarkKinds: { usage: "auto" },
  });
  expect(config.proseModeFor("component")).toBe("auto");
  expect(parseFullDocComment("@custom-alias - **test**", config).prose[0].mode).toBe("markdown");
  config.setProseSettings({ tags: { component: null }, remarkKinds: null });
  expect(config.proseModeFor("name")).toBe("plain");
  expect(config.proseModeFor("remarks", "usage")).toBe("plain");
  expect(() => config.setProseSettings({ tags: { "@not-registered": "plain" } })).toThrow(
    "Unknown prose block tag",
  );
});

test("remark-kind configuration controls accepted kinds and effective visibility", () => {
  const config = new CssDocConfiguration();
  config.setRemarksSettings({
    kinds: {
      todo: { visibility: "public" },
      troubleshooting: { enabled: true, visibility: "private" },
      compat: { enabled: false },
    },
  });

  const parsed = parseFullDocComment(
    `/** @component button
 * @remarks todo - Public follow-up.
 * @remarks troubleshooting - Private guidance.
 */`,
    config,
  );
  expect(config.isRemarkKindKnown("usage")).toBe(true);
  expect(config.isRemarkKindEnabled("usage")).toBe(true);
  expect(config.isRemarkKindEnabled("compat")).toBe(false);
  expect(config.isRemarkKindEnabled("deprecation")).toBe(true);
  expect(config.isRemarkKindKnown("troubleshooting")).toBe(true);
  expect(
    parsed.prose
      .filter(({ tag }) => tag === "remarks")
      .map(({ private: isPrivate }) => isPrivate ?? false),
  ).toEqual([false, true]);
  expect(config.remarkVisibilityFor("todo")).toBe("public");
  expect(config.remarkVisibilityFor("troubleshooting")).toBe("private");

  const disabled = parseFullDocComment(
    `/** @component button
 * @remarks compat - Disabled compatibility note.
 * @remarks troubleshooting - Custom note.
 * @remarks - Unlabeled note.
 */`,
    config,
  );
  expect(disabled.remarks).toBe("Unlabeled note.");
  expect(disabled.prose.filter(({ tag }) => tag === "remarks")).toHaveLength(3);

  config.setRemarksSettings({ kinds: { todo: { visibility: null } } });
  expect(config.remarkVisibilityFor("todo")).toBe("private");
  config.setRemarksSettings({ kinds: null });
  expect(config.isRemarkKindKnown("troubleshooting")).toBe(false);
});

test("invalid prose settings do not partially update the configuration", () => {
  const config = new CssDocConfiguration();
  config.setProseSettings({ mode: "plain" });

  expect(() =>
    config.setProseSettings({
      mode: "auto",
      tags: { component: "markdown" },
      remarkKinds: { "invalid kind": "plain" },
    }),
  ).toThrow("Invalid remark kind");

  expect(config.proseModeFor("component")).toBe("plain");
});

test.each(["plain", "markdown", "auto"] as const)(
  "unclosed fenced examples retain ownership and spans in %s mode",
  (mode) => {
    const raw = [
      "/**",
      " * @component card",
      " * @example docs -",
      " * ```css",
      " * 😀 @remarks - example content",
      " * {@link missing}",
      " */",
    ].join("\r\n");
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const full = parseFullDocComment(raw, configuration);
    const lite = parseLiteDocComment(raw, configuration);
    expect(full.blocks.map((block) => block.text)).toEqual(lite.blocks.map((block) => block.text));
    expect(full.blocks).toHaveLength(2);
    expect(full.examples).toEqual(["```css\r\n😀 @remarks - example content\r\n{@link missing}"]);
    expect(full.exampleSpans).toEqual(lite.exampleSpans);
    const span = full.exampleSpans![0];
    expect(raw.slice(span.start, span.end)).toBe(
      "```css\r\n * 😀 @remarks - example content\r\n * {@link missing}",
    );
    expect(full.prose[0].span).toEqual(span);
    expect(lite.prose[0].span).toEqual(span);
  },
);

test.each(["plain", "markdown", "auto"] as const)(
  "nested CSS scopes and following documentation scopes retain boundaries in %s mode",
  (mode) => {
    const raw = [
      "/**",
      " * @component card",
      " * @structure - Overview.",
      " * @scope (.card) {",
      " *   .card { .label {} }",
      " * }",
      " * @scope (.card) - Documents the CSS scope.",
      " */",
    ].join("\r\n");
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const full = parseFullDocComment(raw, configuration, parsePostcss);
    const lite = parseLiteDocComment(raw, configuration, parsePostcss);
    expect(full.blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
      "@component card",
      "@structure - Overview.\r\n * @scope (.card) {\r\n *   .card { .label {} }\r\n * }",
      "@scope (.card) - Documents the CSS scope.",
    ]);
    expect(full.blocks).toEqual(lite.blocks);
    expect(full.prose.map((body) => body.span)).toEqual(lite.prose.map((body) => body.span));
  },
);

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

test("full and lite expose the same authored blocks and UTF-16 ranges", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @example docs, demo {@private} -",
    " * ```css",
    " * 😀 @component example",
    " * @remarks - code",
    " * ```",
    " * @unknown - preserved",
    " */",
  ].join("\r\n");
  const config = new CssDocConfiguration();
  const enabled = parseLiteDocComment(raw, config).blocks;
  config.setSupportForTag(config.tryGetTagDefinition("example")!, false);
  const lite = parseLiteDocComment(raw, config).blocks;
  const full = parseFullDocComment(raw, config).blocks;

  expect(full).toEqual(lite);
  expect(lite).toEqual(enabled);
  expect(lite.map((block) => raw.slice(block.start, block.end))).toEqual([
    "@component card",
    "@example docs, demo {@private} -\r\n * ```css\r\n * 😀 @component example\r\n * @remarks - code\r\n * ```",
    "@unknown - preserved",
  ]);
  const example = lite[1];
  const start = example.text.indexOf("😀");
  const end = example.text.indexOf("@remarks") + "@remarks".length;
  const span = blockSourceRange(example, start, end);
  expect(raw.slice(span.start, span.end)).toBe("😀 @component example\r\n * @remarks");
});

test("1.0 example bodies, labels, privacy, and spans are shared by lite and full", () => {
  const raw = [
    "/**",
    " * @example docs, demo {@private} -",
    " * 😀 first  ",
    " *   second",
    " *",
    " * @example - Public.",
    " */",
  ].join("\r\n");
  const lite = parseLiteDocComment(raw);
  const full = parseFullDocComment(raw);
  expect(lite.examples).toEqual(["😀 first  \r\n  second\r\n", "Public."]);
  expect(lite.exampleLabels).toEqual({ 0: ["docs", "demo"] });
  expect(lite.privateExamples).toEqual([0]);
  expect(full.examples).toEqual(lite.examples);
  expect(full.exampleSpans).toEqual(lite.exampleSpans);
  expect(full.privateExamples).toEqual(lite.privateExamples);
  const span = lite.exampleSpans![0];
  expect(raw.slice(span.start, span.end)).toBe("😀 first  \r\n *   second\r\n");
});

test.each(["Docs", "docs_demo", "-docs", "docs-", "docs--demo"])(
  "example headers don't accept the invalid label %s",
  (label) => {
    const raw = `/** @example ${label} - Example. */`;
    expect(parseLiteDocComment(raw).exampleLabels).toBeUndefined();
    expect(parseFullDocComment(raw).exampleLabels).toBeUndefined();
  },
);

test("malformed example headers preserve bodies and their source spans", () => {
  const raw = "/**\r\n * @example a,,b - First.\r\n * @example Primary {@private} - Second.\r\n */";
  for (const parsed of [parseLiteDocComment(raw), parseFullDocComment(raw)]) {
    expect(parsed.examples).toEqual(["First.", "Second."]);
    expect(parsed.exampleLabels).toBeUndefined();
    expect(parsed.privateExamples).toEqual([1]);
    expect(
      parsed.examples.map((_, index) => {
        const span = parsed.exampleSpans![index];
        return raw.slice(span.start, span.end);
      }),
    ).toEqual(["First.", "Second."]);
  }
});

test("undivided examples do not become bodies or mark later examples private", () => {
  const raw = `/** @component card
 * @example {@private} old example
 * @example demo - Public example.
 */`;
  for (const parsed of [parseLiteDocComment(raw), parseFullDocComment(raw)]) {
    expect(parsed.examples).toEqual(["Public example."]);
    expect(parsed.exampleLabels).toEqual({ 0: ["demo"] });
    expect(parsed.privateExamples ?? []).toEqual([]);
  }
});

test("private example metadata is scoped to the header, including malformed headers", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @example docs, {@private} - malformed but private
 * @example - {@private} is prose here
 * @example {@private} - hidden
 */
.card {}`);
  expect(entry.examples.map((example) => example.private ?? false)).toEqual([true, false, true]);
  expect(selectExamples(entry)).toEqual(["{@private} is prose here"]);
  expect(selectExamples(entry, { labels: [] })).toEqual(["{@private} is prose here"]);
  expect(toJson([entry])).not.toContain("malformed but private");
  expect(toJson([entry])).not.toContain("hidden");
  expect(toJson([entry], { includePrivate: true })).toContain("hidden");
});

test.each(["\n", "\r\n", "\r"])(
  "empty and inline example bodies retain accurate ranges with %j endings",
  (ending) => {
    const raw = ["/**", " * @example -", " * @example demo - inline  ", " */"].join(ending);
    const doc = parseLiteDocComment(raw);
    expect(doc.examples).toEqual(["", "inline  "]);
    for (const [index, body] of doc.examples.entries()) {
      const span = doc.exampleSpans![index];
      expect(raw.slice(span.start, span.end)).toBe(body);
    }
  },
);

test("block collection preserves header whitespace before a continuation", () => {
  const raw = "/**\r\n * @remarks - First  \r\n *   second\r\n */";
  const [block] = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(block.text).toBe("@remarks - First  \r\n  second");
  const start = block.text.indexOf("First");
  const end = block.text.indexOf("second");
  const range = blockSourceRange(block, start, end);
  expect(raw.slice(range.start, range.end)).toBe("First  \r\n *   ");
});

test("block text preserves authored trailing whitespace and blank example lines", () => {
  const raw = ["/**", " * @example -", " * ```", " * example  ", " * ```", " *", " *", " */"].join(
    "\r\n",
  );
  const [block] = collectDocCommentBlocks(raw);
  expect(block.text).toBe("@example -\r\n```\r\nexample  \r\n```\r\n\r\n");
  const start = block.text.indexOf("example  ");
  const range = blockSourceRange(block, start, block.text.length);
  expect(raw.slice(range.start, range.end)).toBe("example  \r\n * ```\r\n *\r\n");
});

test("unframed and inline comments retain trailing spaces and line endings", () => {
  const body = "@example - example  \r\n\r\n";
  const [unframed] = collectDocCommentBlocks(body);
  expect(unframed.text).toBe(body);
  const range = blockSourceRange(unframed, 0, unframed.text.length);
  expect(body.slice(range.start, range.end)).toBe(body);
  expect(collectDocCommentBlocks("/** @example - example  */")[0]?.text).toBe(
    "@example - example  ",
  );
  const incomplete = "/**\n * @example -\n * ```\n * @component hidden  \n *\n";
  const [block] = collectDocCommentBlocks(incomplete);
  expect(block.text).toBe("@example -\n```\n@component hidden  \n\n");
  expect(recordNameOf(incomplete)).toBeUndefined();
});

test("unfinished doc comments retain their authored records while typing", () => {
  const raw = "/** @component card - Still editing.";
  const doc = parseDocComment(raw);
  expect(recordNameOf(raw)).toBe("card");
  expect(doc.component).toBe("card");
  expect(doc.summary).toBe("Still editing.");
});

test("a blank list continuation doesn't hide a following tag as indented code", () => {
  const raw = "/**\n * @remarks -\n * - item\n *\n *     @component actual\n */";
  expect(recordNameOf(raw)).toBe("actual");
  expect(collectDocCommentBlocks(raw).map((block) => raw.slice(block.start, block.end))).toEqual([
    "@remarks -\n * - item",
    "@component actual",
  ]);
});

test("structure lexical state ignores braces in selectors, strings, escapes, and comments", () => {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  expect(scanStructureLine('.card[data-x="}"] {', state)).toBe(true);
  expect(scanStructureLine('  content: "}"; /* { */', state)).toBe(false);
  expect(scanStructureLine(String.raw`  .escaped\{name {`, state)).toBe(false);
  expect(state.stack).toEqual(["{", "{"]);
  scanStructureLine("  }", state);
  scanStructureLine("}", state);
  expect(state.stack).toEqual([]);
});

test("structure comments retain state across lines and recover after their closer", () => {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  expect(scanStructureLine(".card { /* }", state)).toBe(true);
  expect(state.comment).toBe(true);
  expect(scanStructureLine(String.raw` \ } */ .child {`, state)).toBe(false);
  expect(state.comment).toBe(false);
  expect(state.stack).toEqual(["{", "{"]);
  scanStructureLine("} }", state);
  expect(state.stack).toEqual([]);
});

test("structure lexical state preserves escaped CRLF inside a CSS string", () => {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  scanStructureLine('.card { content: "a\\\r', state);
  scanStructureLine('}b";', state);
  expect(state.stack).toEqual(["{"]);
  scanStructureLine("}", state);
  expect(state.stack).toEqual([]);
});

test("nested structure at-rules remain inside the structure regardless of indentation", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @structure",
    " * .card[data-text='}'] {",
    " * @component child {}",
    " * }",
    " * @remarks - Card.",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks.map((block) => block.text)).toEqual([
    "@component card",
    "@structure\n.card[data-text='}'] {\n@component child {}\n}",
    "@remarks - Card.",
  ]);
  expect(raw.slice(blocks[1].start, blocks[1].end)).toBe(
    "@structure\n * .card[data-text='}'] {\n * @component child {}\n * }",
  );
  expect(parseDocComment(raw, undefined, parsePostcss).component).toBe("card");
});

test("unfinished punctuation in a structure description does not hide the next tag", () => {
  const raw = "/**\n * @structure An unfinished note (\n * @remarks - Card.\n */";
  expect(parseDocComment(raw).remarks).toBe("Card.");
});

test("top-level documentation dividers end structures without splitting nested CSS at-rules", () => {
  const raw = [
    "/**",
    " * @structure",
    ' * @scope ([data-label=" - "]) {',
    " *   .card { .label {} }",
    " * }",
    " * @scope (.card) - Documents the CSS scope.",
    " * @remarks - Summary.",
    " */",
  ].join("\r\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
    '@structure\r\n * @scope ([data-label=" - "]) {\r\n *   .card { .label {} }\r\n * }',
    "@scope (.card) - Documents the CSS scope.",
    "@remarks - Summary.",
  ]);
});

test("a top-level divider in a nested CSS construct does not split a structure", () => {
  const raw = [
    "/**",
    " * @structure",
    " * .card {",
    " * @media (width > 20px) {",
    " * @unknown - Still nested.",
    " * }",
    " * }",
    " * @custom {@private} — Documented.",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(blocks[0]?.text).toContain("@unknown - Still nested.");
  expect(blocks[1]?.text).toBe("@custom {@private} — Documented.");
});

test("top-level CSS at-rules with doc-tag names remain part of the structure", () => {
  const raw = [
    "/**",
    " * @structure",
    " * @media (width > 30rem) {",
    " *   .card {}",
    " * }",
    ' * @media (selector([data-text="{@private}"])) {@supports (display: grid) {.card {}}}',
    " * @component child {}",
    " * @component next {@private}",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(blocks[0]?.text).toContain("@media (width > 30rem) {");
  expect(blocks[0]?.text).toContain('@media (selector([data-text="{@private}"]))');
  expect(blocks[0]?.text).toContain("@component child {}");
  expect(blocks[1]?.text).toBe("@component next {@private}");
});

test("multiline top-level CSS at-rules stay inside structure before documentation tags", () => {
  const raw = [
    "/**",
    " * @structure",
    " * @media (",
    " *   min-width: 20rem",
    " * )",
    " * {",
    " *   .card { .label {} }",
    " * }",
    " * @media (min-width: 20rem) - Documents the condition.",
    " * @component actual",
    " */",
  ].join("\r\n");
  const blocks = collectDocCommentBlocks(raw);
  expect(blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
    "@structure\r\n * @media (\r\n *   min-width: 20rem\r\n * )\r\n * {\r\n *   .card { .label {} }\r\n * }",
    "@media (min-width: 20rem) - Documents the condition.",
    "@component actual",
  ]);
  expect(recordNameOf(raw)).toBe("actual");
});

test("nested structure parentheses retain tag-shaped lines without swallowing later tags", () => {
  const raw = [
    "/**",
    " * @structure",
    " * @media (",
    " * @component incomplete-css",
    " * ) { .card {} }",
    " * @component actual",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw);
  expect(blocks).toHaveLength(2);
  expect(blocks[0]?.text).toContain("@component incomplete-css");
  expect(blocks[1]?.text).toBe("@component actual");
  expect(recordNameOf(raw)).toBe("actual");
});

test("a documentation at-rule without a CSS block doesn't swallow the next tag", () => {
  const raw = "/**\n * @structure\n * @media (min-width: 20rem)\n * @component actual\n */";
  expect(collectDocCommentBlocks(raw).map((block) => block.text)).toEqual([
    "@structure",
    "@media (min-width: 20rem)",
    "@component actual",
  ]);
});

test("top-level CSS statements stay in structures while documentation dividers start tags", () => {
  const raw = [
    "/**",
    " * @structure",
    " * @layer base;",
    ' * @media (feature: "a;b");',
    " * @property --size;",
    ' * @property --other { syntax: "<length>"; inherits: false; }',
    " * @property --size - Documented property.",
    " * @layer theme - Documented layer.",
    " */",
  ].join("\n");
  expect(collectDocCommentBlocks(raw).map((block) => block.text)).toEqual([
    '@structure\n@layer base;\n@media (feature: "a;b");\n@property --size;\n@property --other { syntax: "<length>"; inherits: false; }',
    "@property --size - Documented property.",
    "@layer theme - Documented layer.",
  ]);
  expect(
    collectDocCommentBlocks('/**\n * @structure\n * @media (feature: "a;b")\n */').map(
      (block) => block.text,
    ),
  ).toEqual(["@structure", '@media (feature: "a;b")']);
});

test("fences protect tag boundaries and record discovery until a matching closer", () => {
  const raw = [
    "/**",
    " * @example - ````css",
    " * @component false-record",
    " * ```",
    " * @remarks - Still code.",
    " * ````",
    " * @component real-record",
    " */",
  ].join("\r\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(raw.slice(blocks[0].start, blocks[0].end)).toContain("@remarks - Still code.");
  expect(raw.slice(blocks[1].start, blocks[1].end)).toBe("@component real-record");
  expect(recordNameOf(raw)).toBe("real-record");
});

test("fence ranges retain original CRLF source offsets and exclude structure blocks", () => {
  const raw = [
    "/**",
    " * @example - ```css",
    " * .button { color: red; }",
    " * ```",
    " * @structure - .button",
    " */",
  ].join("\r\n");
  const ranges = docCommentFenceRanges(collectDocCommentBlocks(raw));
  expect(ranges.map(({ start, end }) => raw.slice(start, end))).toEqual([
    "```css",
    ".button { color: red; }",
    "```",
  ]);
});

test("runtime entry schema generation agrees with the published static schema", () => {
  expect(createModelJsonSchemas().entry).toEqual(cssDocEntrySchema);
});

test("an unclosed nested fence ends when its container ends", () => {
  const raw = [
    "/**",
    " * @example -",
    " * > - ~~~css",
    " * >   @remarks - Code.",
    " * @component not-a-record",
    " * }",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(blocks[0]?.text).toContain("@remarks - Code.");
  expect(recordNameOf(raw)).toBe("not-a-record");
});

test("nested fenced and indented code retain their boundaries", () => {
  const raw = [
    "/**",
    " * @remarks -",
    " * > - ```",
    " * >   @component example",
    " * >   ```",
    " *",
    " *     @component indented",
    " *",
    " * @component actual",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(blocks[0]?.text).toContain("@component indented");
  expect(recordNameOf(raw)).toBe("actual");
});

test("headings and lazy blockquote continuations classify indented tag lines correctly", () => {
  const raw = [
    "/**",
    " * @remarks - # Heading",
    " *     @component example",
    " *",
    " * @remarks - > Paragraph",
    " *     @component actual",
    " */",
  ].join("\r\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks.map((block) => raw.slice(block.start, block.end))).toEqual([
    "@remarks - # Heading\r\n *     @component example",
    "@remarks - > Paragraph",
    "@component actual",
  ]);
  expect(recordNameOf(raw)).toBe("actual");
});

test("invalid backtick info strings do not open fenced code", () => {
  const raw = "/**\n * @example -\n * ```bad`info\n * @component real\n */";
  expect(recordNameOf(raw)).toBe("real");
});

test("escaped backticks in authored CSS do not open fences or rewrite example text", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @example docs -",
    " * \\`\\`\\`html",
    " * @remarks - escaped fence content",
    " * \\`\\`\\`",
    " * @component phantom",
    " */",
  ].join("\n");
  const configuration = new CssDocConfiguration();
  const full = parseFullDocComment(raw, configuration);
  const lite = parseLiteDocComment(raw, configuration);
  expect(full.blocks.map((block) => block.text)).toEqual(lite.blocks.map((block) => block.text));
  expect(full.examples[0]).toContain("\\`\\`\\`html");
  expect(full.blocks.map((block) => block.text)).toMatchInlineSnapshot(`
    [
      "@component card",
      "@example docs -
    \\\`\\\`\\\`html",
      "@remarks - escaped fence content
    \\\`\\\`\\\`",
      "@component phantom",
    ]
  `);
  expect(full.examples).toEqual(lite.examples);
  expect(recordNameOf(raw)).toBe("card");
});

test("closed inline backticks do not swallow later tag-shaped lines", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @remarks - Use `@component phantom` literally.",
    " * @remarks usage - Still outside code.",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw);
  expect(blocks.map((block) => block.text)).toEqual([
    "@component card",
    "@remarks - Use `@component phantom` literally.",
    "@remarks usage - Still outside code.",
  ]);
  expect(recordNameOf(raw)).toBe("card");
});

test.each(["plain", "markdown", "auto"] as const)(
  "top-level block tags end prose before inline backticks are paired in %s mode",
  (mode) => {
    const raw = [
      "/**",
      " * @component card",
      " * @remarks - 😀 Use `unfinished literal",
      " * @remarks usage - A `label` here.",
      " */",
    ].join("\r\n");
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const full = parseFullDocComment(raw, configuration);
    const lite = parseLiteDocComment(raw, configuration);
    expect(full.component).toBe("card");
    expect(lite.component).toBe("card");
    expect(full.blocks.map((block) => block.text)).toEqual([
      "@component card\r",
      "@remarks - 😀 Use `unfinished literal\r",
      "@remarks usage - A `label` here.",
    ]);
    expect(lite.blocks).toEqual(full.blocks);
    expect(full.prose.map((body) => body.text)).toEqual([
      "😀 Use `unfinished literal",
      "A `label` here.",
    ]);
    const usage = raw.indexOf("@remarks usage");
    expect(blockSourceRange(full.blocks[2], 0, 14)).toEqual({
      start: usage,
      end: usage + 14,
    });
  },
);

test("top-level block tags remain tags between multiline inline backticks", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @remarks - Use `literal",
    " * @component phantom",
    " * end` here.",
    " */",
  ].join("\n");
  expect(collectDocCommentBlocks(raw).map((block) => block.text)).toEqual([
    "@component card",
    "@remarks - Use `literal",
    "@component phantom\nend` here.",
  ]);
});

test("unmatched inline backticks do not own or swallow later tag-shaped lines", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @remarks - Use `unfinished literal",
    " * @remarks usage - A `label` here.",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw);
  expect(blocks.map((block) => block.text)).toEqual([
    "@component card",
    "@remarks - Use `unfinished literal",
    "@remarks usage - A `label` here.",
  ]);
  expect(recordNameOf(raw)).toBe("card");
});

test("inline code ranges leave unmatched backticks unowned", () => {
  expect(inlineCodeRanges("Use `closed`")).toEqual([{ start: 4, end: 12 }]);
  expect(inlineCodeRanges("Use `unfinished")).toEqual([]);
});

test("inline code ranges ignore escaped openers and keep UTF-16 offsets", () => {
  const text = "😀 \\`literal\\` and `code`";
  expect(inlineCodeRanges(text)).toEqual([
    { start: text.indexOf("`code`"), end: text.indexOf("`code`") + 6 },
  ]);
  expect(inlineCodeRanges(String.raw`\\` + "`code`")).toEqual([{ start: 2, end: 8 }]);
  expect(inlineCodeRanges("`a\\` tail")).toEqual([{ start: 0, end: 4 }]);
});

test("collected block headers carry shared argument and prose ranges", () => {
  const raw = "/**\n * @modifier .button--busy {interaction} - Indicates ongoing work.\n */";
  const [block] = collectDocCommentBlocks(raw);
  expect(block.text.slice(block.header!.argumentStart, block.header!.argumentEnd)).toBe(
    ".button--busy {interaction} ",
  );
  expect(block.text.slice(block.header!.dividerStart, block.header!.dividerEnd)).toBe("-");
  expect(block.text.slice(block.header!.proseStart)).toBe("Indicates ongoing work.");
});

test("shared header ranges preserve prose and example metadata across CRLF lines", () => {
  const raw = [
    "/**",
    " * @component card",
    " * @remarks a11y {@private} — Guidance.",
    " * @example docs {@private} - Example.",
    " */",
  ].join("\r\n");
  const doc = parseDocComment(raw);
  expect(
    doc.prose.map(({ header, text, private: isPrivate }) => ({ header, text, isPrivate })),
  ).toEqual([
    { header: "@remarks a11y {@private} ", text: "Guidance.", isPrivate: true },
    { header: "@example docs {@private} ", text: "Example.", isPrivate: true },
  ]);
  expect(doc.examples).toEqual(["Example."]);
  expect(doc.privateExamples).toEqual([0]);
  expect(doc.exampleLabels?.[0]).toEqual(["docs"]);
});

test("a partially consumed tab can close a fence in a list", () => {
  const raw = [
    "/**",
    " * @example -",
    " * - ~~~",
    " * \t@component example",
    " * \t~~~",
    " * @component actual",
    " */",
  ].join("\n");
  const blocks = collectDocCommentBlocks(raw, new CssDocConfiguration());
  expect(blocks).toHaveLength(2);
  expect(raw.slice(blocks[1].start, blocks[1].end)).toBe("@component actual");
  expect(recordNameOf(raw)).toBe("actual");
});

test("record boundaries ignore record-shaped text in prose and nested structure", () => {
  const raw = [
    "/**",
    " * @remarks This mentions @component fake.",
    " * @structure",
    " * .card {",
    " * @component child {}",
    " * }",
    " */",
  ].join("\n");
  expect(recordNameOf(raw)).toBeUndefined();
  expect(parseCssDocs(`${raw}\n.card {}`).map((entry) => entry.name)).toEqual([]);
  expect(recordNameOf("/**\n * @component actual\n */")).toBe("actual");
});

test("unframed text retains a leading Markdown list marker when framing is disabled", () => {
  const raw = "* First\n  * Second";
  const lines = frameCommentLines(raw, "none");
  expect(lines.map((line) => line.text)).toEqual(["* First", "  * Second"]);
  expect(lines.map((line) => raw.slice(line.start, line.end))).toEqual(["* First", "  * Second"]);
});

test("the parser preserves list markers in framed and unframed examples", () => {
  const body = "@example -\n* First\n  * Second";
  expect(parseDocComment(body).examples).toEqual(["* First\n  * Second"]);
  const css = "/**\n * @component list\n * @example -\n * * First\n *   * Second\n */\n.list {}";
  expect(parseCssDocs(css)[0]?.examples.map((example) => example.text)).toEqual([
    "* First\n  * Second",
  ]);
});

test("framing removes only one space after a marker and preserves tabs", () => {
  const raw = "/**\n\t*   spaced\n *\ttabbed\n */";
  const lines = frameCommentLines(raw, "framed");
  expect(lines[1]?.text).toBe("  spaced");
  expect(lines[2]?.text).toBe("\ttabbed");
});

test("the parser preserves tabs and CRLF on framed example lines", () => {
  const raw = "/**\r\n * @example -\r\n * First\r\n *\tTabbed\r\n *\r\n *  Spaced\r\n */";
  expect(parseDocComment(raw).examples).toEqual(["First\r\n\tTabbed\r\n\r\n Spaced"]);
});

test("the parser reads example labels from CRLF-framed comments", () => {
  const raw = "/**\r\n * @example docs -\r\n * Example\r\n */";
  const parsed = parseDocComment(raw);
  expect(parsed.exampleLabels).toEqual({ 0: ["docs"] });
  expect(parsed.examples).toEqual(["Example"]);
});

test.each(["/* text */", "/** text */", " text "])(
  "comment delimiters preserve the source range of %s",
  (raw) => {
    const [line] = frameCommentLines(raw, "none");
    expect(line?.text).toBe(" text ");
    expect(raw.slice(line?.start, line?.end)).toBe(" text ");
  },
);

test("a comment terminator before a final newline is not stripped", () => {
  expect(frameCommentLines("text*/\n", "none").map((line) => line.text)).toEqual(["text*/", ""]);
});

test.each(["—", "-"])("parses %s description separators across tag kinds", (separator) => {
  const doc = parseDocComment(`/**
 * @slot action ${separator} Slot description
 * @media (min-width: 20px) ${separator} Media description
 * @part .label ${separator} Part description
 * @modifier -active ${separator} Modifier description
 * @property --color <color> ${separator} Property description
 * @cssstate [aria-selected] ${separator} State description
 */`);
  expect(doc.slots.get("action")).toBe("Slot description");
  expect(doc.conditions).toContainEqual({
    type: "media",
    query: "(min-width: 20px)",
    description: "Media description",
  });
  expect(doc.parts.get("label")).toBe("Part description");
  expect(doc.modifiers.get("-active")?.description).toBe("Modifier description");
  expect(doc.cssProperties[0]?.description).toBe("Property description");
  expect(doc.cssStates.get("[aria-selected]")).toBe("State description");
});

test("does not accept the legacy double-hyphen description divider", () => {
  const doc = parseDocComment("/**\n * @slot action -- not a separator\n */");
  expect(doc.slots.get("action -- not a separator")).toBe("");
});

test("does not split a slot description on three hyphens", () => {
  const doc = parseDocComment("/**\n * @slot action --- not a separator\n */");
  expect(doc.slots.get("action --- not a separator")).toBe("");
});

test("unknown block tags with underscores and digits don't become summary text", () => {
  const doc = parseDocComment(`/**
 * @component card - First.
 * @unknown_tag2 Ignored.
 * Also ignored.
 * @remarks Remaining.
 */`);
  expect(doc.summary).toBe("First.");
  expect(doc.remarks).toBe("Remaining.");
});

test("parses quoted selector tokens and permissive custom-property names in tags", () => {
  const doc = parseDocComment(`/**
 * @selector [data-name="a b"].control
 * @cssstate [data-value='a]b'] — State description.
 * @property --123 <number> — Property description.
 * @function --_helper — Function description.
 */`);
  expect(doc.className).toBe('[data-name="a b"].control');
  expect(doc.cssStates.get("[data-value='a]b']")).toBe("State description.");
  expect(doc.cssProperties[0]).toEqual({
    name: "--123",
    syntax: "<number>",
    description: "Property description.",
  });
  expect(doc.functions.get("--_helper")).toBe("Function description.");
});

test("parses a functional custom-state selector in a cssstate tag", () => {
  const doc = parseDocComment("/**\n * @cssstate :state(open) — Open state.\n */");
  expect(doc.cssStates.get(":state(open)")).toBe("Open state.");
});

test("custom-property prose requires a description divider", () => {
  const doc = parseDocComment("/** @property --button-color Button color. */");
  expect(doc.cssProperties).toEqual([
    { name: "--button-color", syntax: undefined, description: undefined },
  ]);
});

test("custom-property doc subjects normalize bare names and decode CSS escapes", () => {
  const doc = parseDocComment(String.raw`/**
 * @property button-color — Button color.
 * @property --a\63 me-accent <color> — Accent color.
 * @property a\63 me-space <length> — Spacing.
 */`);
  expect(doc.cssProperties).toEqual([
    { name: "--button-color", syntax: undefined, description: "Button color." },
    { name: "--acme-accent", syntax: "<color>", description: "Accent color." },
    { name: "--acme-space", syntax: "<length>", description: "Spacing." },
  ]);
});

test("part parsing handles a long whitespace run without a description separator", () => {
  const selector = `.part${" ".repeat(100_000)}!`;
  const start = performance.now();
  expect(splitPartArg(selector).selector).toBe(selector);
  expect(performance.now() - start).toBeLessThan(1000);
});

test("part parsing handles a long compound ending in a combinator without rescanning", () => {
  const selector = `.part${"a".repeat(100_000)}>`;
  const start = performance.now();
  expect(splitPartArg(selector).selector).toBe(selector);
  expect(performance.now() - start).toBeLessThan(1000);
});

test("parses canonical modifier references and annotation punctuation", () => {
  const doc = parseDocComment(`/**
 * @modifier -old {@deprecated} {@replacement .replacement} — Use instead.
 * @modifier -legacy {@alias [aria-selected=true]} — Preferred.
 * @modifier -marked {@alias .active} — Alias note.
 * @modifier -global {@global} — Shared.
 */`);
  expect(doc.modifiers.get("-old")).toMatchObject({
    deprecatedCanonical: "replacement",
    description: "Use instead.",
  });
  expect(doc.modifiers.get("-legacy")).toMatchObject({
    aliasCanonical: "aria-selected=true",
    description: "Preferred.",
  });
  expect(doc.modifiers.get("-marked")).toMatchObject({
    aliasCanonical: "active",
    description: "Alias note.",
  });
  expect(doc.modifiers.get("-global")).toMatchObject({ global: true, description: "Shared." });
});

test("example labels are metadata only when explicitly declared on the tag line", () => {
  const doc = parseDocComment(`/**
 * @example - [docs](./docs)
 * @example docs, interactive-demo -
 * ### Primary action
 * \\\`\\\`\\\`html
 * <button>Continue</button>
 * \\\`\\\`\\\`
 * @example docs -
 * Another example.
 * @example -
 * labels=[literal]
 */`);
  expect(doc.exampleLabels).toEqual({ 1: ["docs", "interactive-demo"], 2: ["docs"] });
  expect(doc.examples).toEqual([
    "[docs](./docs)",
    ["### Primary action", "\\`\\`\\`html", "<button>Continue</button>", "\\`\\`\\`"].join("\n"),
    "Another example.",
    "labels=[literal]",
  ]);
});

test("legacy labels=[...] example headers are not parsed as 1.0 metadata", () => {
  const doc = parseDocComment("/**\n * @example labels=[docs]\n * Example.\n */");
  expect(doc.exampleLabels).toBeUndefined();
  expect(doc.examples).toEqual([]);
});
