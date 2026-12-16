import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex, memberKey } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  applyDirectives,
  checkClassUsage,
  completeClasses,
  hoverForClass,
  hoverForCustomProperty,
  highlightDocComment,
  highlightDirectives,
  linkSyntax,
  lintModel,
  NAME_CASE_PRESETS,
  parseDirectives,
  resolveRuleSeverities,
} from "../src/index.ts";
import { index } from "./provider-fixture.ts";

test("reports unsupported functional modifier subjects instead of a missing selector", () => {
  const sourceIndex = createIndex(`/** @component card
 * @modifier :is(.card--x, .card--y) - Either.
 */
.card {}
.card--x {}
.card--y {}`);
  const diagnostics = lintModel(sourceIndex);

  expect(diagnostics.some((item) => item.rule === "invalid-surface-subject")).toBe(true);
  expect(diagnostics.some((item) => item.rule === "surface-not-found")).toBe(false);
  expect(sourceIndex.entries[0].prose?.find(({ tag }) => tag === "modifier")?.text).toBe("Either.");
});

test("directive highlights share diagnostic syntax and ignore strings and reasons", () => {
  const text = [
    '.x { content: "/* cssdoc-disable fake */"; }',
    "/* cssdoc-disable-line missing-summary,",
    "   undocumented-modifier - 😀 reason */",
  ].join("\r\n");

  expect(
    highlightDirectives(text).map((token) => [token.role, text.slice(token.start, token.end)]),
  ).toEqual([
    ["directive", "cssdoc-disable-line"],
    ["directiveRule", "missing-summary"],
    ["directiveRule", "undocumented-modifier"],
  ]);
  expect(parseDirectives(text)).toMatchObject([
    { kind: "disable-line", rules: ["missing-summary", "undocumented-modifier"] },
  ]);
});

test("directive-looking strings cannot suppress diagnostics", () => {
  const source = `.x { content: "/* cssdoc-disable missing-summary */"; }
/** @component button */
.button {}
/* cssdoc-disable missing-summary */
/** @component chip */
.chip {}`;
  const diagnostics = lintModel(
    createIndex(source),
    resolveRuleSeverities({ "missing-summary": "warn" }),
  );
  const filtered = applyDirectives(diagnostics, source);

  expect(
    filtered.filter((item) => item.rule === "missing-summary").map((item) => item.record),
  ).toEqual(["button"]);
});

test.each(["accessibility", "a11y", "compat", "usage", "see", "todo", "annotations"])(
  "the removed %s tag is diagnosed instead of parsed",
  (tag) => {
    const idx = createIndex(`/** @component card
 * @${tag} - Legacy guidance.
 */ .card {}`);

    expect(idx.entries[0]?.prose?.some((body) => body.tag === tag)).not.toBe(true);
    expect(lintModel(idx)).toContainEqual(
      expect.objectContaining({
        rule: "unknown-block-tag",
        message: `Unknown block tag "@${tag}".`,
      }),
    );
  },
);

test.each(["interaction", "alias"])("rejects standalone @%s", (tag) => {
  const idx = createIndex(`/** @component card
 * @${tag} - Legacy metadata.
 */ .card {}`);

  expect(lintModel(idx)).toContainEqual(
    expect.objectContaining({
      rule: "unknown-block-tag",
      message: `Unknown block tag "@${tag}".`,
    }),
  );
});

test.each([
  ["off", undefined],
  ["warn", "warning"],
  ["error", "error"],
] as const)("unknown block severity %s never registers the tag", (severity, expectedSeverity) => {
  const source = `/** @component button - A button.
 * @priority - high
 */ .button {}`;
  const unknown = createIndex(source);
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "priority", syntaxKind: "block" }),
  );
  const declared = createIndex(source, { configuration });
  const severities = resolveRuleSeverities({ "unknown-block-tag": severity });
  const unknownDiagnostics = lintModel(unknown, severities).filter(
    ({ rule }) => rule === "unknown-block-tag",
  );

  expect(unknown.entries[0].customBlocks).toBeUndefined();
  expect(unknownDiagnostics.map((diagnostic) => diagnostic.severity)).toEqual(
    expectedSeverity ? [expectedSeverity] : [],
  );
  expect(declared.entries[0].customBlocks).toEqual({ priority: ["- high"] });
  expect(lintModel(declared, severities).some(({ rule }) => rule === "unknown-block-tag")).toBe(
    false,
  );
});

test("reports typed custom-block value problems at their authored ranges", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "either",
        value: { kind: "enum", values: ["low", "high"] },
      },
    }),
  );
  const source = `/** @component button - A button.
 * @priority high - Main.
 * @priority - urgent
 */ .button {}`;
  const sourceIndex = createIndex(source, { configuration });
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "invalid-custom-block-value",
  );

  expect(diagnostics).toMatchObject([
    {
      severity: "error",
      span: { start: { line: 3, column: 16 }, end: { line: 3, column: 22 } },
    },
  ]);
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "invalid-custom-block-value": "off" })).some(
      ({ rule }) => rule === "invalid-custom-block-value",
    ),
  ).toBe(false);
});

test("does not invent a diagnostic location for a typed occurrence without a source range", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
  );
  const sourceIndex = createIndex("/** @component button\n * @priority invalid\n */ .button {}", {
    configuration,
  });
  const occurrence = sourceIndex.records[0].entry.customBlockData!.occurrences[0];
  delete occurrence.range;

  expect(lintModel(sourceIndex).some(({ rule }) => rule === "invalid-custom-block-value")).toBe(
    false,
  );
});

test("checks custom-block inline metadata against its declared permissions", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const sourceIndex = createIndex(
    `/** @component button - A button.
 * @priority high {@private} - Secret.
 * @priority low {@global} - Invalid metadata.
 */ .button {}`,
    { configuration },
  );
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "invalid-inline-tag");

  expect(diagnostics).toMatchObject([{ span: { start: { line: 3 } } }]);
});

test("resolves chained custom-tag aliases in diagnostics", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high"] },
      },
    }),
    new CssDocTagDefinition({ tagName: "rank", syntaxKind: "block", aliasFor: "priority" }),
    new CssDocTagDefinition({ tagName: "order", syntaxKind: "block", aliasFor: "rank" }),
  ]);
  const sourceIndex = createIndex(
    "/** @component button - Button.\r\n * @order low\r\n */ .button {}",
    { configuration },
  );
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "invalid-custom-block-value",
  );

  expect(diagnostics).toMatchObject([
    {
      tag: "priority",
      span: { start: { line: 2, column: 11 }, end: { line: 2, column: 14 } },
    },
  ]);
});

test("accepts an undivided typed header value without a prose-divider diagnostic", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high"] },
      },
    }),
  );
  const sourceIndex = createIndex(
    "/** @component button - Button.\n * @priority high\n */ .button {}",
    { configuration },
  );

  expect(
    lintModel(sourceIndex).filter(
      ({ tag, rule }) => tag === "priority" && rule === "missing-prose-divider",
    ),
  ).toEqual([]);
});

test("accepts chained aliases for permitted private metadata", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["hidden"],
      },
    }),
    new CssDocTagDefinition({ tagName: "hidden", syntaxKind: "inline", aliasFor: "concealed" }),
    new CssDocTagDefinition({ tagName: "concealed", syntaxKind: "inline", aliasFor: "private" }),
  ]);
  const sourceIndex = createIndex(
    "/** @component button - Button.\n * @priority high {@hidden} - Secret.\n */ .button {}",
    { configuration },
  );

  expect(lintModel(sourceIndex).filter(({ rule }) => rule === "invalid-inline-tag")).toEqual([]);
});

test("reports an undivided example without corrupting subsequent example labels", () => {
  const idx = createIndex(`/** @component card
 * @example {@private} old example
 * @example demo - Public example.
 */ .card {}`);

  expect(lintModel(idx)).toContainEqual(
    expect.objectContaining({ rule: "missing-prose-divider", tag: "example" }),
  );
  expect(idx.entries[0].examples).toMatchObject([{ text: "Public example.", labels: ["demo"] }]);

  const examples = idx.records[0].authoredDocTags?.filter((tag) => tag.name === "example");

  expect(examples?.map((tag) => tag.exampleLabels)).toEqual([undefined, ["demo"]]);
});

test("authored tag diagnostics preserve source and don't alter parsed remarks", () => {
  const source = `/**
 * @component button - A button.
 * @since 1.0.0
 * @remarks custom - A custom note.
 * @remarks disabled - A disabled note.
 * @unknown - An unknown tag.
 */
.button {}`;
  const configuration = new CssDocConfiguration();
  configuration.setSupportForTag(configuration.tryGetTagDefinition("since")!, false);
  configuration.setRemarksSettings({ kinds: { disabled: { enabled: false } } });
  const sourceIndex = createIndex(source, { configuration });
  const { entry } = sourceIndex.records[0];

  expect(entry.remarks).toBeUndefined();
  expect(entry.prose?.filter(({ tag }) => tag === "remarks")).toHaveLength(2);

  const rules = new Set([
    "disabled-block-tag",
    "unknown-remark-kind",
    "disabled-remark-kind",
    "unknown-block-tag",
  ]);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rules.has(rule));

  expect(diagnostics.map(({ rule, span }) => [rule, span?.start.line, span?.start.column])).toEqual(
    [
      ["disabled-block-tag", 3, 4],
      ["unknown-remark-kind", 4, 4],
      ["disabled-remark-kind", 5, 4],
      ["unknown-block-tag", 6, 4],
    ],
  );

  const authored = JSON.stringify(entry);
  const suppressed = lintModel(
    sourceIndex,
    resolveRuleSeverities({
      "disabled-block-tag": "off",
      "unknown-remark-kind": "off",
      "disabled-remark-kind": "off",
      "unknown-block-tag": "off",
    }),
  );

  expect(suppressed.some(({ rule }) => rules.has(rule))).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0].entry)).toBe(authored);
});

test("documentation inheritance diagnoses missing and cyclic targets", () => {
  const missing = lintModel(
    createIndex(`/** @component child
 * @extends absent
 */
.child {}`),
  ).filter((diagnostic) => diagnostic.tag === "extends");

  expect(missing.map((diagnostic) => diagnostic.rule)).toContain("reference-not-found");

  const cycle = lintModel(
    createIndex(`/** @component a
 * @extends b
 */
.a {}
/** @component b
 * @extends a
 */
.b {}`),
  ).filter((diagnostic) => diagnostic.tag === "extends");

  expect(cycle.map((diagnostic) => diagnostic.rule)).toEqual(
    expect.arrayContaining(["inheritance-cycle", "inheritance-cycle"]),
  );
});

test("inheritance diagnostics resolve qualified references and respect incomplete scopes", () => {
  const child = createIndex(`/** @component child
 * @extends source("b.css")::component:base
 */
.child {}`);
  const a = createIndex("/** @component base */ .base {}");
  const b = createIndex("/** @component base */ .base {}");
  const workspace = {
    complete: true,
    sources: [
      { index: child, sourceKey: "child.css" },
      { index: a, sourceKey: "a.css" },
      { index: b, sourceKey: "b.css" },
    ],
  };
  const check = (complete: boolean) =>
    lintModel(child, undefined, undefined, undefined, undefined, undefined, undefined, {
      workspace: { ...workspace, complete },
    }).filter((diagnostic) => diagnostic.tag === "extends");

  expect(check(true)).toEqual([]);
  expect(check(false)).toEqual([]);

  const missing = createIndex(`/** @component child
 * @extends missing
 */
.child {}`);
  const unavailable = lintModel(
    missing,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    { workspace: { complete: false, sources: [{ index: missing }] } },
  );

  expect(unavailable.filter((diagnostic) => diagnostic.tag === "extends")).toEqual([]);
});

test("inheritance diagnostics don't follow ambiguous transitive edges", () => {
  const source = createIndex(`/** @component child
 * @extends base
 */
.child {}
/** @component base
 * @extends duplicate
 */
.base {}
/** @component duplicate
 * @extends child
 */
.duplicate {}
/** @component duplicate */
.duplicate {}`);
  const diagnostics = lintModel(source).filter(
    (diagnostic) => diagnostic.record === "child" && diagnostic.tag === "extends",
  );

  expect(diagnostics).toEqual([]);
});

test("inheritance diagnostics use provider scope availability", () => {
  const child = createIndex(`/** @component child
 * @extends provider(ui)::component:base
 */
.child {}`);
  const provider = createIndex("/** @component base */ .base {}");
  for (const complete of [true, false]) {
    const diagnostics = lintModel(
      child,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        workspace: { complete: true, sources: [{ index: child }] },
        providers: new Map([["ui", { complete, sources: [{ index: provider }] }]]),
      },
    );

    expect(diagnostics.filter((diagnostic) => diagnostic.tag === "extends")).toEqual([]);
  }
});

test("inheritance diagnostics reject member references as base records", () => {
  const childIndex = createIndex(`/** @component child
 * @extends button#part(.icon)
 */
.child {}`);
  const diagnostics = lintModel(childIndex).filter((diagnostic) => diagnostic.tag === "extends");

  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toContain("malformed-tag-header");
});

test("inheritance diagnostics detect a cycle across source-qualified records", () => {
  const first = createIndex(`/** @component a
 * @extends source("second.css")::component:b
 */
.a {}`);
  const second = createIndex(`/** @component b
 * @extends source("first.css")::component:a
 */
.b {}`);
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        { index: first, sourceKey: "first.css" },
        { index: second, sourceKey: "second.css" },
      ],
    },
  };
  const diagnostics = lintModel(
    first,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    lookup,
  );

  expect(
    diagnostics.filter((diagnostic) => diagnostic.tag === "extends").map((item) => item.rule),
  ).toContain("inheritance-cycle");
});

test("block highlighting follows scanner ownership and configuration", () => {
  const text = [
    "/**",
    " * @name 😀",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " * ```",
    " * @custom - Text",
    " * @deprecated - Disabled",
    " * @unknown - Unknown",
    " */",
  ].join("\r\n");
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  config.setSupportForTag(config.tryGetTagDefinition("deprecated")!, false);
  const tokens = highlightDocComment(text, config);

  expect(
    tokens
      .filter((token) => token.role === "blockTag")
      .map((token) => [text.slice(token.start, token.end), token.tag]),
  ).toEqual([
    ["@name", "component"],
    ["@example", "example"],
    ["@custom", "custom"],
  ]);
  expect(
    tokens.every((token, position) => position === 0 || tokens[position - 1].end <= token.start),
  ).toBe(true);
});

test("block highlighting retains incomplete fences and nested CSS scope ownership", () => {
  const text = [
    "/**",
    " * @structure",
    " * @scope (.card) { .card {} }",
    " * @scope (.card) - Scope",
    " * @example -",
    " * ```css",
    " * @remarks - still code",
  ].join("\n");
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "scope", syntaxKind: "block" }));

  expect(
    highlightDocComment(text, config)
      .filter((token) => token.role === "blockTag")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["@structure", "@scope", "@example"]);
});

test("inline highlighting shares configured vocabulary and Markdown code boundaries", () => {
  const text = [
    "/**",
    " * @remarks - 😀 {@link button | Action} `{@link hidden}`",
    String.raw` * \{@link escaped} and {@note hello}`,
    " *",
    " *     {@link indented}",
    " *",
    " * ```css",
    " * {@link fenced}",
    " * ```",
    " * {@link unfinished",
    " */",
  ].join("\r\n");
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "note", syntaxKind: "inline" }));
  const tokens = highlightDocComment(text, config);

  expect(
    tokens
      .filter((token) => token.role === "inlineTag")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["@link", "@note", "@link"]);
  expect(
    tokens.some(
      (token) =>
        token.role === "inlineContent" && text.slice(token.start, token.end) === "button | Action",
    ),
  ).toBe(true);
  expect(tokens.every((token, i) => i === 0 || tokens[i - 1].end <= token.start)).toBe(true);
  expect(tokens.every((token) => !text.slice(token.start, token.end).includes("\n"))).toBe(true);

  config.setSupportForTag(config.tryGetTagDefinition("link")!, false);

  expect(
    highlightDocComment(text, config)
      .filter((token) => token.role === "inlineTag")
      .map((token) => token.tag),
  ).toEqual(["note"]);
});

test("plain prose highlights inline tags in backticks but not fences", () => {
  const text = "/** @remarks - `{@link live}`\n * ```\n * {@link hidden}\n * ```\n */";
  const config = new CssDocConfiguration();
  config.setProseSettings({ mode: "plain" });

  expect(
    highlightDocComment(text, config)
      .filter((token) => token.role === "inlineTag")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["@link"]);
});

test("Markdown syntax inside inline labels doesn't override the inline tag", () => {
  const text = "/** @remarks - {@link button | `plain` label} `{@link hidden}` */";
  const tokens = highlightDocComment(text);

  expect(
    tokens
      .filter((token) => token.role === "inlineContent")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["button | `plain` label"]);
  expect(
    tokens
      .filter((token) => token.role === "inlineTag")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["@link"]);
});

test("shared highlighting separates header arguments, metadata, and the prose divider", () => {
  const text = [
    "/**",
    " * @component button {@private} - 😀 Internal control.",
    ' * @part [data-slot="action"] - Action.',
    " * @remarks - **Markdown**",
    " */",
  ].join("\r\n");
  const tokens = highlightDocComment(text);

  expect(
    tokens
      .filter((token) => token.role === "argument")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["button", '[data-slot="action"]']);
  expect(
    tokens
      .filter((token) => token.role === "divider")
      .map((token) => text.slice(token.start, token.end)),
  ).toEqual(["-", "-", "-"]);
  expect(tokens.some((token) => token.tag === "private" && token.role === "inlineTag")).toBe(true);
  expect(tokens.every((token, i) => i === 0 || tokens[i - 1].end <= token.start)).toBe(true);
});

test("shared Markdown highlighting respects modes, nested syntax, inline tags, and code", () => {
  const text = "/** @remarks - **bold *inner* {@link button | `label`}** `{@link code}` */";
  const config = new CssDocConfiguration();
  config.setProseSettings({ mode: "markdown" });
  const tokens = highlightDocComment(text, config);
  const markdown = tokens.filter((token) => token.role === "markdown");

  expect(markdown.some((token) => token.markdownKind === "strong")).toBe(true);
  expect(markdown.some((token) => token.markdownKind === "emphasis")).toBe(true);
  expect(tokens.filter((token) => token.role === "inlineTag").map((token) => token.tag)).toEqual([
    "link",
  ]);
  expect(tokens.every((token, i) => i === 0 || tokens[i - 1].end <= token.start)).toBe(true);

  config.setProseSettings({ mode: "plain" });

  expect(highlightDocComment(text, config).some((token) => token.role === "markdown")).toBe(false);
});

test("structure highlights CSS tokens without coloring quoted or commented selectors", () => {
  const text = [
    "/**",
    " * @structure - Overview.",
    " * @scope (.card) {",
    ' *   .card[data-label=".fake {}"] { .real {} }',
    " * }",
    " */",
  ].join("\r\n");
  const tokens = highlightDocComment(text);

  expect(
    tokens
      .filter((token) => token.role.startsWith("structure"))
      .map((token) => [token.role, text.slice(token.start, token.end)]),
  ).toEqual([
    ["structureAtRule", "@scope"],
    ["structureSelector", ".card"],
    ["structurePunctuation", "{"],
    ["structureSelector", ".card"],
    ["structureSelector", '[data-label=".fake {}"]'],
    ["structurePunctuation", "{"],
    ["structureSelector", ".real"],
    ["structurePunctuation", "{"],
    ["structurePunctuation", "}"],
    ["structurePunctuation", "}"],
    ["structurePunctuation", "}"],
  ]);
  expect(tokens.every((token, i) => i === 0 || tokens[i - 1].end <= token.start)).toBe(true);
});

test("directive separators retain whitespace and comma handling", () => {
  expect(parseDirectives("/* cssdoc-disable alpha,\tbeta \t-\t reason - details */")).toMatchObject(
    [{ rules: ["alpha", "beta"], reason: "reason - details" }],
  );
});

test("name presets and syntax links retain their character boundaries", () => {
  expect(NAME_CASE_PRESETS.pascalCase.test("Card2")).toBe(true);
  expect(NAME_CASE_PRESETS.pascalCase.test("card-2")).toBe(false);
  expect(NAME_CASE_PRESETS.camelCase.test("card2")).toBe(true);
  expect(NAME_CASE_PRESETS.lowercase.test("card-2")).toBe(true);
  expect(NAME_CASE_PRESETS.lowercase.test("card_2")).toBe(false);
  expect(linkSyntax("<foo_bar-2> | <Color>", (type) => `[${type}]`)).toBe("[foo_bar-2] | <Color>");
});

test("lintModel reports author-side hygiene (chip missing summary, -size-sm undocumented)", () => {
  const diagnostics = lintModel(index, resolveRuleSeverities({ "missing-summary": "warn" }));
  const rules = diagnostics.map((d) => `${String(d.record)}:${d.rule}`);

  expect(rules).toContain("chip:missing-summary");
  expect(rules).toContain("button:undocumented-surface"); // -size-sm

  const missingSummary = diagnostics.find(
    (d) => d.record === "chip" && d.rule === "missing-summary",
  );

  expect(missingSummary?.message).toContain("description in its header");
  expect(missingSummary?.fix).toEqual({
    edits: [
      {
        span: { start: { line: 13, column: 19 }, end: { line: 13, column: 19 } },
        text: " - TODO.",
      },
    ],
  });
});

test("missing-summary is disabled by default", () => {
  const rules = lintModel(index).map((d) => d.rule);

  expect(rules).not.toContain("missing-summary");
});

test("record deprecation replacement requirements are opt-in and use the authored argument", () => {
  const deprecatedRecords = createIndex(`/** @component legacy
 * @deprecated
 */
.legacy {}
/** @component current
 * @deprecated current-next - Replaces the old record.
 */
.current {}`);

  expect(lintModel(deprecatedRecords).map((diagnostic) => diagnostic.rule)).not.toContain(
    "record-deprecation-requires-replacement",
  );

  const diagnostics = lintModel(
    deprecatedRecords,
    resolveRuleSeverities({ "record-deprecation-requires-replacement": "error" }),
  );

  expect(
    diagnostics
      .filter((diagnostic) => diagnostic.rule === "record-deprecation-requires-replacement")
      .map(({ record, tag }) => ({ record, tag })),
  ).toEqual([{ record: "legacy", tag: "deprecated" }]);
});

test("unclosed Markdown fences are opt-in and point to the authored prose block", () => {
  const unclosedFence = createIndex(`/** @component example - Component.
 * @remarks - Supporting details.
 * \`\`\`css
 * .example {}
 */
.example {}`);

  expect(lintModel(unclosedFence).map((diagnostic) => diagnostic.rule)).not.toContain(
    "markdown-unclosed-fence",
  );
  expect(
    lintModel(unclosedFence, resolveRuleSeverities({ "markdown-unclosed-fence": "error" }))
      .filter((diagnostic) => diagnostic.rule === "markdown-unclosed-fence")
      .map(({ span }) => span?.start),
  ).toEqual([{ line: 2, column: 4 }]);
});

test("Markdown syntax in plain prose is opt-in and respects the effective prose mode", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const plainProse = createIndex(
    `/** @component example - Component.
 * @remarks - **Formatted** details.
 */
.example {}`,
    { configuration },
  );

  expect(lintModel(plainProse).map((diagnostic) => diagnostic.rule)).not.toContain(
    "markdown-in-plain-prose",
  );

  const markdownDiagnostics = lintModel(
    plainProse,
    resolveRuleSeverities({ "markdown-in-plain-prose": "error" }),
  ).filter(({ rule }) => rule === "markdown-in-plain-prose");

  expect(markdownDiagnostics.map(({ span }) => span?.start)).toEqual([{ line: 2, column: 15 }]);

  const markdownConfiguration = new CssDocConfiguration();
  markdownConfiguration.setProseSettings({ mode: "markdown" });

  expect(
    lintModel(
      createIndex(
        `/** @component example - Component.
 * @remarks - **Formatted** details.
 */
.example {}`,
        { configuration: markdownConfiguration },
      ),
      resolveRuleSeverities({ "markdown-in-plain-prose": "error" }),
    ).map(({ rule }) => rule),
  ).not.toContain("markdown-in-plain-prose");
});

test("a concrete instance of a documented `*` family is exempt from undocumented-surface", () => {
  // `-transition-fade-exiting` is AST-extracted as its own concrete modifier, but `-transition-*` (a
  // pattern family) already documents the whole family — the concrete instance shouldn't also need its
  // own description.
  const css = `
/**
 * @utility transition
 * @modifier -transition-* — Transition type/state class toggled by runtime.
 */
@scope (.pfx-transition) {
  & {}
  &.-transition-fade-exiting {}
}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const rules = lintModel(idx).map((d) => `${String(d.record)}:${d.rule}:${d.message}`);

  expect(rules.some((r) => r.includes("undocumented-surface"))).toBe(false);
});

test("an interaction modifier without a CSS selector is reported", () => {
  const css = `
/**
 * @component progress-circle - A circular progress indicator.
 * @modifier -should-animate {@interaction} — Toggled by JS while the ring grows.
 */
.progress-circle {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const rules = lintModel(idx).map((d) => d.rule);

  expect(rules).toContain("surface-not-found");
});

test("an aliased modifier without a CSS selector is reported", () => {
  const css = `
/**
 * @component breadcrumb - Breadcrumb navigation.
 * @modifier -size-small {@alias -size-sm}
 */
.breadcrumb {}
.breadcrumb.-size-sm {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const rules = lintModel(idx).map((d) => d.rule);

  expect(rules).toContain("surface-not-found");
});

test("deprecated modifier metadata does not exempt missing selectors", () => {
  const sourceIndex = createIndex(`/** @component button - Button.
 * @modifier .button--old {@deprecated} {@replacement .button--new} - Use the new variant.
 */
.button {}
.button--new {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule, tag }) => rule === "surface-not-found" && tag === "modifier",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].span?.start.line).toBe(2);
});

test("attribute modifiers match equivalent CSS spacing and quoting", () => {
  const indexed = createIndex(
    `/** @component card
 * @modifier [data-variant=ghost] - Ghost variant.
 */
.card {}
.card[data-variant = "ghost"] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );
  const info = indexed.records[0];

  expect(info?.entry.modifiers).toHaveLength(1);
  expect(info?.entry.modifiers[0]).toMatchObject({
    name: 'data-variant="ghost"',
    description: "Ghost variant.",
  });
  expect(info?.memberSpans.has(memberKey("modifier", 'data-variant="ghost"'))).toBe(true);
  expect(lintModel(indexed).map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("unbacked attribute modifier diagnostics preserve the authored selector", () => {
  const indexed = createIndex(`/** @component card
 * @modifier [data-variant=ghost] - Ghost variant.
 */
.card {}`);
  const diagnostic = lintModel(indexed).find(
    ({ rule, tag }) => rule === "surface-not-found" && tag === "modifier",
  );

  expect(diagnostic?.message).toContain("[data-variant=ghost]");
  expect(diagnostic?.span?.start.line).toBe(2);
});

test("renamed modifiers remain addressable by their CSS class", () => {
  const indexed = createIndex(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Loading.
 * @part .button__icon {@as glyph} - Icon.
 */
.button {}
.button--busy {}
.button__icon {}`);

  expect(indexed.isModifier("button", "button--busy")).toBe(true);
  expect(indexed.isModifier("button", "loading")).toBe(false);
  expect(completeClasses("button", indexed).map(({ label }) => label)).toContain("button--busy");
  expect(hoverForClass("button", "button--busy", indexed)?.contents).toContain("Loading.");
  expect(
    checkClassUsage(
      [{ base: "button", tokens: ["button", "button__icon"], token: "button__icon" }],
      indexed,
    ).map(({ rule }) => rule),
  ).not.toContain("unknown-part");
  expect(lintModel(indexed).map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("reports each CSS-backed selector that shares a documentation name", () => {
  const indexed = createIndex(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @modifier .button--waiting {@as loading} - Waiting.
 * @part .button__icon {@as glyph} - Icon.
 * @part .button__image {@as glyph} - Image.
 */
.button {}
.button--busy {}
.button--waiting {}
.button__icon {}
.button__image {}`);
  const collisions = lintModel(indexed).filter(
    ({ rule, message }) => rule === "ambiguous-surface" && message.includes("documentation name"),
  );

  expect(collisions.map(({ span }) => span?.start.line)).toEqual([2, 3, 4, 5]);
});

test("reports the unbacked tag when repeated documentation names include a backed selector", () => {
  const indexed = createIndex(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @modifier .button--absent {@as loading} - Missing.
 * @part .button__icon {@as glyph} - Icon.
 * @part .button__absent {@as glyph} - Missing.
 */
.button {}
.button--busy {}
.button__icon {}`);
  const missing = lintModel(indexed).filter(
    ({ rule, tag }) => rule === "surface-not-found" && (tag === "modifier" || tag === "part"),
  );

  expect(missing.map(({ span }) => span?.start.line)).toEqual([3, 5]);
});

test("reports a rename that collides with an existing derived surface name", () => {
  const indexed = createIndex(`/** @component button - Button.
 * @modifier .button--busy {@as button--waiting} - Busy.
 * @part .button__icon {@as button__image} - Icon.
 */
.button {}
.button--busy {}
.button--waiting {}
.button__icon {}
.button__image {}`);
  const collisions = lintModel(indexed).filter(
    ({ rule, message }) => rule === "ambiguous-surface" && message.includes("documentation name"),
  );

  expect(collisions.map(({ span }) => span?.start.line)).toEqual([2, 3]);
});

test("reports wrapper name collisions but coalesces equivalent selector spellings", () => {
  const indexed = createIndex(`/** @component card - Card.
 * @wrapper .body {@as content} - Body.
 * @wrapper .footer {@as content} - Footer.
 * @part [data-slot=icon] {@as glyph} - First.
 * @part [data-slot="icon"] {@as glyph} - Second.
 * @structure
 * .card { .body {} .footer {} }
 */
.card {}
.card .body {}
.card .footer {}
.card [data-slot=icon] {}`);
  const collisions = lintModel(indexed).filter(
    ({ rule, message }) => rule === "ambiguous-surface" && message.includes("documentation name"),
  );

  expect(collisions.map(({ span }) => span?.start.line)).toEqual([2, 3]);
});

test("reports a wrapper rename that conflicts with a structure node's derived name", () => {
  const indexed = createIndex(`/** @component card - Card.
 * @wrapper .body {@as footer} - Body.
 * @structure
 * .card { .body {} .footer {} }
 */
.card {}
.card .body {}
.card .footer {}`);
  const collisions = lintModel(indexed).filter(
    ({ rule, message }) => rule === "ambiguous-surface" && message.includes("documentation name"),
  );

  expect(collisions.map(({ span }) => span?.start.line)).toEqual([2]);
});

test("a same-named class does not satisfy an authored attribute modifier", () => {
  const indexed = createIndex(`/** @component card
 * @modifier [data-mode] {@as card--grid} - Grid mode.
 */
.card {}
.card--grid {}`);
  const diagnostic = lintModel(indexed).find(
    ({ rule, tag }) => rule === "surface-not-found" && tag === "modifier",
  );

  expect(diagnostic?.message).toContain("[data-mode]");
});

test("surface-not-found points at the @modifier tag's own line, not the whole doc-comment block", () => {
  const css = `
/**
 * @component chip - A small labelled tag.
 * @modifier -color-nope — Doesn't exist in any selector.
 */
.chip { color: green; }
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const diag = lintModel(idx).find((d) => d.rule === "surface-not-found");

  expect(diag?.tag).toBe("modifier");
  expect(diag?.span?.start.line).toBe(4); // the `@modifier -color-nope` line
  expect(diag?.span?.end.line).toBe(4);
});

test("hover Structure section labels each @variant block when @variant is authored", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component progress - An upload progress control.",
      " * @structure",
      " * @variant wrapped {",
      " *   label { progress {} }",
      " * }",
      " * @variant labelled {",
      " *   label {}",
      " *   progress {}",
      " * }",
      " */",
      ".progress {}",
    ].join("\n"),
  );
  const card = hoverForClass("progress", "progress", idx, "full")?.contents ?? "";

  expect(card).toContain("/* Variant: wrapped */");
  expect(card).toContain("/* Variant: labelled */");
});

test("hover Structure section re-serializes a nested @variant group as @variant blocks", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component action-row - A single action, or a small group of them.",
      " * @structure",
      " * .action-row {",
      " *   @variant single {",
      " *     .action:optional {}",
      " *   }",
      " *   @variant group {",
      " *     .action-group:optional {}",
      " *   }",
      " * }",
      " */",
      ".action-row {}",
    ].join("\n"),
  );
  const card = hoverForClass("action-row", "action-row", idx, "full")?.contents ?? "";

  expect(card).toContain("@variant single {");
  expect(card).toContain("@variant group {");
  expect(card).toContain(".action");
  expect(card).toContain(".action-group");
});

test("the hover Structure block carries @wrapper prose as a trailing comment", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component badge - A badge.",
      " * @slot — target",
      " * @wrapper .badge-wrapper — Optional; anchors the badge over a target.",
      " * @structure",
      " * .badge-wrapper:opt { slot {} .badge {} }",
      " */",
      ".badge {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const card = hoverForClass("badge", "badge", idx, "full")?.contents ?? "";

  expect(card).toContain(".badge-wrapper { /* Optional; anchors the badge over a target. */");
});

test("structure-unknown-selector accepts an optional-ancestor wrapper root (self below it), else flags", () => {
  const rule = (css: string) =>
    lintModel(createIndex(css, { modifierConvention: "rscss" }))
      .filter((d) => d.rule === "structure-unknown-selector")
      .map((d) => d.message);
  // Rooted at an ancestor wrapper with the component's own class beneath it → the wrapper is valid.
  const ok = [
    "/**",
    " * @component badge - A badge.",
    " * @slot — target",
    " * @structure",
    " * .badge-wrapper:opt { slot {} .badge {} }",
    " */",
    ".badge {}",
  ].join("\n");

  expect(rule(ok)).toEqual([]);

  // A non-self root with no self beneath it is still an unknown selector.
  const bad = [
    "/**",
    " * @component badge - A badge.",
    " * @structure",
    " * .mystery-wrapper { .thing {} }",
    " */",
    ".badge {}",
  ].join("\n");

  expect(rule(bad).join(" ")).toContain(".mystery-wrapper");
});

test("hover shows private to-do remarks and an inline-comment modifier description", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component alert - An alert.",
      " * @remarks todo - drop the legacy fallback",
      " */",
      ".alert {}",
      "/* Removes the elevation shadow. */",
      ".alert.-without-shadow {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const card =
    hoverForClass("alert", "alert", idx, "full", undefined, undefined, undefined, undefined, {
      baseHref: "/",
      extension: ".md",
      view: "author",
    })?.contents ?? "";

  expect(card).toContain("drop the legacy fallback");
  expect(card).toContain("Private, not published");

  // The inline `/* … */` comment reaches the modifier's own hover.
  const mod = hoverForClass("alert", "-without-shadow", idx)?.contents ?? "";

  expect(mod).toContain("Removes the elevation shadow.");
});

test("hoverForCustomProperty resolves the var() chain and shows the terminal value", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component c - s",
      " */",
      ".c { color: var(--info-border); }",
      ":root { --info-border: var(--stroke-info); --stroke-info: #0770a3; }",
    ].join("\n"),
  );
  const h = hoverForCustomProperty("--info-border", idx)?.contents ?? "";

  expect(h).toContain("`var(--stroke-info)`"); // the declared value
  expect(h).toContain("Resolves to: `#0770a3`"); // followed through to a literal
});

test("hoverForClass: a fenced @example renders as Markdown verbatim (prose + code)", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component alert - An alert.",
      " * @example -",
      " * Prose before.",
      " * ```html",
      ' * <div class="alert"></div>',
      " * ```",
      " */",
      ".alert {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const h = hoverForClass("alert", "alert", idx, "full")?.contents ?? "";

  expect(h).toContain("Prose before.");
  expect(h).toContain("```html");
  expect(h).not.toContain("```html\nProse before."); // prose isn't swallowed into a code fence
});

test("hoverForClass: an empty sectionOrder falls back to the default order (not a blank card)", () => {
  // The `cssdoc.hover.sectionOrder` setting defaults to `[]`; empty must mean "default order", not
  // "drop every section" (which collapsed the card to just its header line).
  const full = hoverForClass("button", "button", index, "full", {}, undefined)?.contents ?? "";
  const empty = hoverForClass("button", "button", index, "full", {}, [])?.contents ?? "";

  expect(empty).toBe(full);
  expect(empty).toContain("Modifiers"); // sections render, not just `.button · component`
});

test("structure-unknown-selector resolves a cross-file sibling via siblingIndex, across prefixes", () => {
  // The linted file only knows `alert` (masked prefix `aaaa`, as an embedded `${p}` projects). The
  // sibling `close-button` lives in another file and carries a *different* prefix (`vendor-`).
  const alert = createIndex(
    [
      "/**",
      " * @component alert - An alert.",
      " * @structure",
      " * .aaaaalert {",
      " *   .aaaaclose-button {}",
      " *   .aaaabogus {}",
      " * }",
      " */",
      ".aaaaalert {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const project = createIndex(
    "/**\n * @component close-button - A dismiss control.\n */\n.vendor-close-button {}",
    { modifierConvention: "rscss" },
  );

  // Without the project index, the per-file lint can't see the sibling → both classes flag.
  const alone = lintModel(alert)
    .filter((d) => d.rule === "structure-unknown-selector")
    .map((d) => d.data?.maskedName);

  expect(alone).toEqual(["aaaaclose-button", "aaaabogus"]);

  // With it, `.aaaaclose-button` resolves (prefix `aaaa` stripped → `close-button`, a known component
  // name); `.aaaabogus` still flags and carries the masked class for the editor to restore.
  const withProject = lintModel(alert, undefined, undefined, undefined, project).filter(
    (d) => d.rule === "structure-unknown-selector",
  );

  expect(withProject).toHaveLength(1);
  expect(withProject[0].data?.maskedName).toBe("aaaabogus");
});

test("structure-unknown-selector is order-independent, checks inner :has() targets, and honors structureIgnore", () => {
  const doc = (nodeSelector: string) => `/**
 * @component tabs - Tabs.
 * @part .list — The row.
 * @part .tab — A tab.
 * @structure
 * .tabs {
 *   ${nodeSelector} {}
 * }
 */
.tabs {}
@scope (.tabs) { :scope .list, :scope .tab {} }`;
  const flags = (nodeSelector: string, structureIgnore?: string[]) =>
    lintModel(createIndex(doc(nodeSelector)), undefined, undefined, structureIgnore)
      .map((d) => d.rule)
      .filter((r) => r === "structure-unknown-selector");

  // A documented compound is clean regardless of class order (a sorter may reorder them).
  expect(flags(".list.tab")).toEqual([]);
  expect(flags(".tab.list")).toEqual([]);
  // An inner :has() target is validated too.
  expect(flags(".list:has(.bogus)")).toEqual(["structure-unknown-selector"]);
  // structureIgnore exempts an external class (literal or glob).
  expect(flags(".list.util-grid")).toEqual(["structure-unknown-selector"]);
  expect(flags(".list.util-grid", ["util-*"])).toEqual([]);

  const externalIndex = createIndex(doc(".list.util-grid"));
  const byRule = (structureIgnore?: string[]) =>
    lintModel(externalIndex, undefined, undefined, structureIgnore, undefined, {
      structureIgnore: ["util-*"],
    }).filter((diagnostic) => diagnostic.rule === "structure-unknown-selector");

  expect(byRule()).toEqual([]);
  expect(byRule([])).toHaveLength(1);
});
