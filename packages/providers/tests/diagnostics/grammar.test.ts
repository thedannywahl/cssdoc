import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { applyDirectives, lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("validates well-formed element names without rejecting groups or custom elements", () => {
  const index = createIndex(`/** @component card - A card.
 * @element buton, !marquee, my-widget, svg, text-content, ?, div
 */
.card {}`);
  const diagnostics = lintModel(index).filter(
    ({ rule }) => rule === "unknown-element" || rule === "obsolete-element",
  );

  expect(diagnostics).toMatchObject([
    { rule: "unknown-element", tag: "element", span: { start: { line: 2, column: 13 } } },
    { rule: "obsolete-element", tag: "element", span: { start: { line: 2, column: 20 } } },
  ]);
  expect(lintModel(index).some(({ rule }) => rule === "invalid-surface-subject")).toBe(true);

  const scoped = lintModel(index, undefined, undefined, undefined, undefined, undefined, {
    element: { "unknown-element": "off", "obsolete-element": "error" },
  });

  expect(scoped.some(({ rule }) => rule === "unknown-element")).toBe(false);
  expect(scoped.find(({ rule }) => rule === "obsolete-element")?.severity).toBe("error");
});

test("element-scoped directives suppress only the requested element rule", () => {
  const source = `/* cssdoc-disable unknown-element(element) */
/** @component card - A card.
 * @element buton, marquee
 */
.card {}
/* cssdoc-enable unknown-element(element) */`;
  const diagnostics = applyDirectives(lintModel(createIndex(source)), source);

  expect(diagnostics.some(({ rule }) => rule === "unknown-element")).toBe(false);
  expect(diagnostics.some(({ rule }) => rule === "obsolete-element")).toBe(true);
});

test("selector tags reject prose and invalid CSS selector subjects", () => {
  const index = createIndex(`/** @component first - First.
 * @selector :host - Invalid prose.
 */
:host {}
/** @component second - Second.
 * @selector .card,
 */
.card {}`);
  const diagnostics = lintModel(index).filter(({ tag }) => tag === "selector");

  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "malformed-tag-header",
    "invalid-surface-subject",
  ]);
  expect(diagnostics[0].message).toContain("does not accept prose");
  expect(index.records[0].entry.className).toBe(":host");
});

test("duplicate singleton tags share canonical identity while repeatable tags remain valid", () => {
  const indexWithDuplicates = createIndex(`/**
 * @component button - A button.
 * @since - 1.0.0
 * @since - 2.0.0
 * @remarks usage - First note.
 * @remarks usage - Second note.
 */
.button {}`);
  const duplicates = lintModel(indexWithDuplicates).filter(
    ({ rule }) => rule === "duplicate-singleton-tag",
  );

  expect(duplicates).toHaveLength(1);
  expect(duplicates[0]).toMatchObject({
    message: 'Block tag "@since" repeats singleton "@since".',
    span: { start: { line: 4, column: 4 } },
  });
});

test("membership tags require the explicit restriction marker", () => {
  const membershipIndex = createIndex(`/**
 * @component tabs
 * @member panel private
 */
.tabs {}
/**
 * @component panel
 * @memberOf tabs private
 */
.panel {}`);
  const diagnostics = lintModel(membershipIndex).filter(
    ({ rule }) => rule === "malformed-tag-header",
  );

  expect(membershipIndex.records[0]?.entry.members).toBeUndefined();
  expect(membershipIndex.records[1]?.entry.memberOf).toBeUndefined();
  expect(diagnostics.map(({ tag }) => tag)).toEqual(["member", "memberOf"]);
  expect(diagnostics.every(({ message }) => message.includes("{@restricted}"))).toBe(true);

  const canonical = createIndex(`/**
 * @component tabs
 * @member panel, private
 */
.tabs {}`);

  expect(canonical.records[0]?.entry.members).toEqual(["panel", "private"]);
  expect(
    lintModel(canonical).some(
      ({ rule, tag }) => rule === "malformed-tag-header" && tag === "member",
    ),
  ).toBe(false);
});

test("configured tag order and since formats diagnose without changing the model", () => {
  const source = `/**
 * @component button - A button.
 * @remarks - General note.
 * @remarks usage - First usage note.
 * @example docs - Documentation example.
 * @remarks compat - Compatibility note.
 * @example docs, demo - Matches two configured positions.
 * @since v1.2 - Introduced with the redesign.
 * @remarks usage - Out of order usage note.
 */
.button {}`;
  const sourceIndex = createIndex(source);
  const entryBefore = JSON.stringify(sourceIndex.records[0].entry);
  const ruleOptions = {
    tagOrder: ["remarks", "remarks.usage", "example.docs", "remarks.compat", "example.demo"],
    sinceFormat: "semver" as const,
  };
  const defaultOrderDiagnostics = lintModel(
    sourceIndex,
    resolveRuleSeverities(),
    undefined,
    undefined,
    undefined,
    ruleOptions,
  ).filter(({ rule }) => rule === "tag-order");

  expect(defaultOrderDiagnostics).toHaveLength(2);
  expect(defaultOrderDiagnostics.every(({ severity }) => severity === "warning")).toBe(true);

  const diagnostics = lintModel(
    sourceIndex,
    resolveRuleSeverities({ "tag-order": "error", "since-format": "error" }),
    undefined,
    undefined,
    undefined,
    ruleOptions,
  ).filter(({ rule }) => rule === "tag-order" || rule === "since-format");

  expect(diagnostics.map(({ rule, span }) => [rule, span?.start.line, span?.start.column])).toEqual(
    [
      ["since-format", 8, 11],
      ["tag-order", 7, 13],
      ["tag-order", 9, 4],
    ],
  );
  expect(diagnostics[1].message).toContain('"docs", "demo"');
  expect(diagnostics.map(({ tag }) => tag)).toEqual(["since", "example", "remarks"]);
  expect(diagnostics[2].message).toContain('after "@remarks compat"');

  const suppressed = lintModel(
    sourceIndex,
    resolveRuleSeverities({ "tag-order": "off", "since-format": "off" }),
    undefined,
    undefined,
    undefined,
    ruleOptions,
  );

  expect(suppressed.some(({ rule }) => rule === "tag-order" || rule === "since-format")).toBe(
    false,
  );
  expect(JSON.stringify(sourceIndex.records[0].entry)).toBe(entryBefore);

  const malformedOrder = createIndex(`/**
 * @component button - A button.
 * @remarks usage Missing divider.
 * @remarks compat - Compatibility note.
 */
.button {}`);
  const malformedOrderDiagnostics = lintModel(
    malformedOrder,
    resolveRuleSeverities({ "tag-order": "error" }),
    undefined,
    undefined,
    undefined,
    { tagOrder: ["remarks.compat", "remarks.usage"] },
  );

  expect(malformedOrderDiagnostics.map(({ rule }) => rule)).toEqual(["missing-prose-divider"]);
});

test("legacy summary tags are diagnosed and don't change the record summary", () => {
  const sourceIndex = createIndex(`/**
 * @component button - Header summary.
 * @summary - Legacy summary.
 */
.button {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "unknown-block-tag");

  expect(sourceIndex.records[0]?.entry.summary).toBe("Header summary.");
  expect(diagnostics).toMatchObject([
    {
      span: { start: { line: 3, column: 4 } },
    },
  ]);
  expect(
    createIndex("/** @component button\n * @summary Legacy only.\n */ .button {}").records[0]?.entry
      .summary,
  ).toBeUndefined();
});

test("custom-property policy validates authored form and decoded namespaces", () => {
  const source = String.raw`/**
 * @component button - A button.
 * @property acme-color - Bare spelling.
 * @property --a\63 me-space {@syntax "<length>"} - Escaped namespace.
 * @property --other-color - Wrong namespace.
 * @property -- - Invalid subject.
 */
.button {}`;
  const sourceIndex = createIndex(source);
  const diagnostics = lintModel(sourceIndex, undefined, undefined, undefined, undefined, {
    propertyNameForm: "prefixed",
    propertyNamespaces: ["acme"],
  }).filter(({ rule }) => rule === "invalid-surface-subject");

  expect(diagnostics).toHaveLength(3);
  expect(diagnostics.map(({ message }) => message)).toEqual([
    'Custom-property subject "acme-color" must include the leading "--".',
    'Custom-property subject "--other-color" must use one of the configured namespaces: acme.',
    'Invalid custom-property subject "--".',
  ]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([3, 5, 6]);
  expect(sourceIndex.records[0]?.entry.cssPropertiesDeclared.map(({ name }) => name)).toEqual([
    "--acme-color",
    "--acme-space",
    "--other-color",
  ]);
});

test("authoring grammar diagnostics report malformed, undivided, duplicate, and empty headers", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "privateAlias",
      syntaxKind: "inline",
      aliasFor: "private",
    }),
  );
  const source = `/**
 * @component button A button.
 * @property --button-color Button color.
 * @property - Missing subject.
 * @remarks usage
 * @remarks usage Missing divider.
 * @remarks useage Missing divider takes precedence.
 * @example -
 * @example {@private} {@privateAlias} - Private example.
 * @modifier .button--busy {@interaction} {@interaction} - Busy.
 * @modifier .button--other {@profile compact} - Other.
 * @modifier {@interaction} - Missing subject.
 * @example {@private - Unclosed metadata.
 */
.button {}`;
  const sourceIndex = createIndex(source, { configuration });
  const entryBefore = JSON.stringify(sourceIndex.records[0]?.entry);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) =>
    [
      "malformed-tag-header",
      "missing-prose-divider",
      "duplicate-singleton-metadata",
      "invalid-inline-tag",
      "empty-prose",
      "unknown-remark-kind",
      "invalid-surface-subject",
    ].includes(rule),
  );

  expect(diagnostics.map(({ rule, span }) => [rule, span?.start.line])).toEqual([
    ["missing-prose-divider", 2],
    ["missing-prose-divider", 3],
    ["malformed-tag-header", 4],
    ["empty-prose", 5],
    ["missing-prose-divider", 6],
    ["missing-prose-divider", 7],
    ["empty-prose", 8],
    ["duplicate-singleton-metadata", 9],
    ["duplicate-singleton-metadata", 10],
    ["invalid-inline-tag", 11],
    ["malformed-tag-header", 12],
    ["malformed-tag-header", 13],
  ]);

  const withUnknownKindDisabled = lintModel(
    sourceIndex,
    resolveRuleSeverities({ "unknown-remark-kind": "off" }),
  ).filter(({ rule }) => rule === "missing-prose-divider");

  expect(withUnknownKindDisabled.map(({ span }) => span?.start.line)).toEqual([2, 3, 6, 7]);
  expect(JSON.stringify(sourceIndex.records[0]?.entry)).toBe(entryBefore);
});

test("annotation prose without a divider receives a missing-divider diagnostic", () => {
  const sourceIndex = createIndex(`/** @component card
 * @annotation detail Missing divider.
 * @annotation secret {@private} Also missing.
 * @annotation valid - Has a divider.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ tag, rule }) =>
      tag === "annotation" && (rule === "missing-prose-divider" || rule === "empty-prose"),
  );

  expect(diagnostics.map(({ rule, span }) => [rule, span?.start.line])).toEqual([
    ["missing-prose-divider", 2],
    ["missing-prose-divider", 3],
  ]);
});

test("missing remark dividers take precedence over unknown kinds", () => {
  const sourceIndex = createIndex(`/**
 * @component card
 * @remarks no divider
 * @remarks mystery - Description.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) =>
    ["missing-prose-divider", "unknown-remark-kind"].includes(rule),
  );

  expect(diagnostics.map(({ rule, span }) => [rule, span?.start.line])).toEqual([
    ["missing-prose-divider", 3],
    ["unknown-remark-kind", 4],
  ]);
});

test("invalid example headers are diagnosed without losing example bodies", () => {
  const sourceIndex = createIndex(`/**
 * @component card
 * @example a,,b - First.
 * @example Primary {@private} - Hidden.
 * @example docs, demo - Valid.
 * @example docs{@private} - Missing whitespace.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "malformed-tag-header");

  expect(diagnostics.map(({ span, tag }) => [span?.start.line, tag])).toEqual([
    [3, "example"],
    [4, "example"],
    [6, "example"],
  ]);
  expect(sourceIndex.records[0].entry.examples.map((example) => example.text)).toEqual([
    "First.",
    "Hidden.",
    "Valid.",
    "Missing whitespace.",
  ]);
  expect(sourceIndex.records[0].entry.examples.map((example) => example.private ?? false)).toEqual([
    false,
    true,
    false,
    false,
  ]);
});

test("empty prose diagnostics respect their tag-scoped severities at tag boundaries", () => {
  const sourceIndex = createIndex(`/** @component button - Button.
 * @remarks -
 * @example -
 */
.button {}`);
  const diagnostics = lintModel(
    sourceIndex,
    resolveRuleSeverities({ "empty-prose": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { remarks: { "empty-prose": "off" }, example: { "empty-prose": "error" } },
  ).filter(({ rule }) => rule === "empty-prose");

  expect(diagnostics).toMatchObject([{ tag: "example", severity: "error" }]);
});

test("authored grammar and surface diagnostics retain their canonical tag without severity overrides", () => {
  const sourceIndex = createIndex(`/** @name button - Button.
 * @remarks usage Missing divider.
 * @media (min-width: 40rem) - Wide.
 */
.button {}`);
  const diagnostics = lintModel(sourceIndex);

  expect(diagnostics.filter(({ rule }) => rule === "missing-prose-divider")).toMatchObject([
    { tag: "remarks" },
  ]);
  expect(diagnostics.filter(({ rule }) => rule === "surface-not-found")).toMatchObject([
    { tag: "media" },
  ]);
});

test("reports prose before the first block tag with its source location", () => {
  const sourceIndex = createIndex(
    "/**\r\n * Introductory text.\r\n * @component card - Card.\r\n */\r\n.card {}",
  );
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "unattached-prose");

  expect(diagnostics).toMatchObject([
    {
      span: { start: { line: 2, column: 4 }, end: { line: 2, column: 22 } },
    },
  ]);
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "unattached-prose": "off" })).filter(
      ({ rule }) => rule === "unattached-prose",
    ),
  ).toEqual([]);
  expect(
    lintModel(createIndex("/** @component card - Card. */\n.card {}")).filter(
      ({ rule }) => rule === "unattached-prose",
    ),
  ).toEqual([]);
  expect(
    lintModel(createIndex("/** First line.\n * @component card - Card.\n */\n.card {}")).filter(
      ({ rule }) => rule === "unattached-prose",
    ),
  ).toMatchObject([{ span: { start: { line: 1, column: 5 }, end: { line: 1, column: 16 } } }]);
  expect(
    lintModel(createIndex("/**\n *\n * @component card - Card.\n */\n.card {}")).filter(
      ({ rule }) => rule === "unattached-prose",
    ),
  ).toEqual([]);
});

test("modifier header metadata requires appropriate arguments and a deprecation marker", () => {
  const sourceIndex = createIndex(`/** @component button - Button.
 * @modifier .button--a {@interaction unexpected} - A.
 * @modifier .button--b {@alias} - B.
 * @modifier .button--c {@replacement .button--a} - C.
 */
.button {}
.button--a {}
.button--b {}
.button--c {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "invalid-inline-tag");

  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([2, 3, 4]);
});

test.each(["component", "utility", "declaration", "name"])(
  "requires @%s private metadata after the record name without exposing the record",
  (kind) => {
    const invalid = createIndex(`/** @${kind} {@private} card - Internal. */
.card {}`);
    const diagnostics = lintModel(invalid).filter(({ rule }) => rule === "invalid-inline-tag");

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].message).toContain("must follow the record name");
    expect(diagnostics[0].span?.start.column).toBe(`/** @${kind} `.length + 1);
    expect(invalid.entries[0].visibility).toBe("internal");

    const valid = createIndex(`/** @${kind} card {@private} - Internal. */
.card {}`);

    expect(lintModel(valid).filter(({ rule }) => rule === "invalid-inline-tag")).toEqual([]);
    expect(valid.entries[0].visibility).toBe("internal");
  },
);

test("checks private record metadata after other header metadata", () => {
  const misplaced = createIndex(`/** @component {@private} {@private} card - Internal. */
.card {}`);
  const valid = createIndex(`/** @component card {@private} {@private} - Internal. */
.card {}`);

  expect(
    lintModel(misplaced).filter(({ message }) => message.includes("must follow the record name")),
  ).toHaveLength(2);
  expect(
    lintModel(valid).filter(({ message }) => message.includes("must follow the record name")),
  ).toEqual([]);
});

test("accepts private remarks with and without a kind", () => {
  const privateIndex = createIndex(`/** @component card - Card.
 * @remarks {@private} - Secret.
 * @remarks usage {@private} - Private usage.
 */
.card {}`);

  expect(lintModel(privateIndex).filter(({ rule }) => rule === "invalid-inline-tag")).toEqual([]);
  expect(privateIndex.entries[0].prose?.filter((body) => body.tag === "remarks")).toMatchObject([
    { private: true, text: "Secret." },
    { private: true, text: "Private usage." },
  ]);
});

test("unclosed modifier metadata retains its final argument character for diagnostics", () => {
  const source = `/**
 * @component button
 * @modifier .button--busy {@interaction x
 * @modifier .button--old {@alias x
 */
.button {}
.button--busy {}
.button--old {}`;
  const diagnostics = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "invalid-inline-tag",
  );

  expect(diagnostics.map(({ message }) => message)).toContain(
    'Inline metadata "{@interaction}" doesn\'t accept an argument.',
  );
  expect(diagnostics.map(({ message }) => message)).not.toContain(
    'Inline metadata "{@alias}" requires a target.',
  );
});

test("element profile metadata requires an identifier", () => {
  const sourceIndex = createIndex(`/** @component button - Button.
 * @element button {@profile} - Invalid profile.
 * @element input {@profile compact mode} - Invalid profile.
 * @element select {@profile unfinished
 */
.button {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "invalid-inline-tag");

  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([2, 3]);
  expect(sourceIndex.records[0].entry.elements?.default.include).toEqual([
    "button",
    "input",
    "select",
  ]);
});

test("an unclosed profile before an element reports only the malformed header", () => {
  const index = createIndex(`/** @component button - Button.
 * @element {@profile compact span
 */
.button {}`);
  const diagnostics = lintModel(index);

  expect(diagnostics.filter(({ tag }) => tag === "element").map(({ rule }) => rule)).toEqual([
    "malformed-tag-header",
  ]);
  expect(index.entries[0].elements?.default.include ?? []).toEqual([]);
  expect(index.entries[0].elements?.profiles ?? {}).toEqual({});
});

test("reports invalid element selections without interpreting them as profiles", () => {
  const sourceIndex = createIndex(`/** @component card - Card.
 * @element compact: span, button - Controls.
 * @element span, button {@profile compact} - Controls.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "invalid-surface-subject",
  );

  expect(diagnostics).toMatchObject([
    { tag: "element", message: 'Invalid @element selection "compact: span".' },
  ]);
  expect(sourceIndex.entries[0].elements?.profiles.compact.allowed).toContain("span");
});

test("accepts CSS identifier escapes and reports invalid metadata values", () => {
  const sourceIndex = createIndex(String.raw`/** @component button - Button.
 * @element a {@profile -compact} - Compact.
 * @element button {@profile \63 ompact} - Escaped.
 * @element select {@profile 1bad} - Invalid.
 */
.button {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "invalid-inline-tag");

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].message).toContain('"1bad"');
});

test("unsafe prose links are diagnosed with source ranges, excluding code", () => {
  const source = `/**
 * @component button - Button.
 * @remarks - [bad](javascript:alert) [good](https://example.test) \`[code](javascript:alert)\`
 * @example docs - Description [bad](javascript:alert)
 *   [example code](javascript:alert)
 */
.button {}`;
  const diagnostics = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "unsafe-prose-link",
  );

  expect(diagnostics).toHaveLength(2);
  expect(
    diagnostics.map(({ span }) => {
      const line = source.split("\n")[span!.start.line - 1] ?? "";
      return [span?.start.line, line.slice(span!.start.column - 1, span!.end.column - 1)];
    }),
  ).toEqual([
    [3, "[bad](javascript:alert)"],
    [4, "[bad](javascript:alert)"],
  ]);
});

test("unsafe link diagnostics follow effective prose mode", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const source = `/**
 * @component button - [literal](javascript:alert)
 */
.button {}`;

  expect(
    lintModel(createIndex(source, { configuration })).filter(
      ({ rule }) => rule === "unsafe-prose-link",
    ),
  ).toEqual([]);
});

test("unknown inline tags exclude registered tags and Markdown code", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "customInline", syntaxKind: "inline" }),
  );
  const source = `/**
 * @component button
 * @remarks - See {@link button}, {@customInline value}, {@typo value}, {@label demo}, and \`{@code}\`.
 * @example demo - Code example.
 * \`\`\`ts
 * {@fenced}
 * \`\`\`
 */
.button {}`;
  const diagnostics = lintModel(createIndex(source, { configuration })).filter(
    ({ rule }) => rule === "unknown-inline-tag",
  );

  expect(diagnostics).toHaveLength(2);
  expect(diagnostics.map(({ message }) => message)).toEqual([
    'Unknown inline tag "{@typo}".',
    'Unknown inline tag "{@label}".',
  ]);
  expect(diagnostics.map(({ span }) => span?.start)).toEqual([
    { line: 3, column: source.split("\n")[2].indexOf("{@typo") + 1 },
    { line: 3, column: source.split("\n")[2].indexOf("{@label") + 1 },
  ]);
});

test("custom inline metadata enforces configured parent scopes and argument presence", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "audience",
      syntaxKind: "inline",
      metadata: { parents: ["modifier", "example"], argument: "required" },
    }),
    new CssDocTagDefinition({
      tagName: "reviewed",
      syntaxKind: "inline",
      metadata: { parents: ["modifier"], argument: "none" },
    }),
    new CssDocTagDefinition({
      tagName: "source",
      syntaxKind: "inline",
      metadata: { parents: ["modifier"], argument: "optional" },
    }),
  ]);
  const metadataIndex = createIndex(
    `/**
 * @component button - Button.
 * @modifier .button--busy {@audience internal} {@reviewed} - Busy.
 * @modifier .button--missing {@audience} - Missing audience argument.
 * @modifier .button--extra {@reviewed yes} - Unexpected flag argument.
 * @part .icon {@audience internal} - Not an allowed metadata parent.
 * @modifier .button--optional-empty {@source} - Optional argument omitted.
 * @modifier .button--optional-value {@source design-system} - Optional argument provided.
 * @example docs {@audience public} {@private} - Private example.
 * @remarks - Prose usage remains unaffected: {@audience}.
 */
.button {}`,
    { configuration },
  );
  const diagnostics = lintModel(metadataIndex).filter(({ rule }) => rule === "invalid-inline-tag");

  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([4, 5, 6]);
  expect(lintModel(metadataIndex).filter(({ rule }) => rule === "malformed-tag-header")).toEqual(
    [],
  );
  expect(metadataIndex.records[0].entry.examples[0]).toMatchObject({
    labels: ["docs"],
    private: true,
  });
});

test("tag-scoped severities override general rules for the matching authored tag", () => {
  const source = `/**
 * @component button - Button.
 * @remarks usage Summary without a divider.
 * @deprecated Legacy text without a divider.
 */
.button {}`;
  const diagnostics = lintModel(
    createIndex(source),
    resolveRuleSeverities({ "missing-prose-divider": "error" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { remarks: { "missing-prose-divider": "off" } },
  );

  expect(diagnostics.filter(({ rule }) => rule === "missing-prose-divider")).toMatchObject([
    {
      message: 'Prose on "@deprecated" must be preceded by "-" or "—".',
      severity: "error",
    },
  ]);
});

test("structured example bodies aren't mistaken for prose that needs a divider", () => {
  const sourceIndex = createIndex(`/**
 * @component card
 * @annotation 1 - Keep focus visible.
 * @example demo -
 * const card = document.querySelector(".card");
 * @ref 1 - Shared interaction guidance.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(({ rule }) => rule === "missing-prose-divider");

  expect(diagnostics).toEqual([]);
});
