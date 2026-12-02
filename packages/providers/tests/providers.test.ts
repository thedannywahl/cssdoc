import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex, memberKey } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  applyDirectives,
  checkClassUsage,
  completeClasses,
  completeCustomProperties,
  completeFunctions,
  definitionForClass,
  hoverForClass,
  hoverForCustomProperty,
  hoverForFunction,
  highlightDocComment,
  highlightDirectives,
  linkSyntax,
  lintModel,
  NAME_CASE_PRESETS,
  parseDirectives,
  resolveRuleSeverities,
} from "../src/index.ts";

const CSS = `
/**
 * @component button
 * @summary The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-size-sm { font-size: small; }
.button.-variant-old { color: gray; }

/**
 * @component chip
 */
.chip { color: green; }
@property --chip-bg { syntax: "<color>"; inherits: false; }
`;

const index = createIndex(CSS, { file: "components.css", modifierConvention: "rscss" });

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
    expect(idx.entries[0]?.accessibility).toBeUndefined();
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

test("record-header prose takes precedence over a conflicting legacy summary", () => {
  const sourceIndex = createIndex(`/**
 * @component button - Header summary.
 * @summary - Legacy summary.
 */
.button {}`);
  const entryBefore = JSON.stringify(sourceIndex.records[0]?.entry);
  const diagnostics = lintModel(
    sourceIndex,
    resolveRuleSeverities({ "record-summary-conflict": "error" }),
  ).filter(({ rule }) => rule === "record-summary-conflict");

  expect(sourceIndex.records[0]?.entry.summary).toBe("Header summary.");
  expect(diagnostics).toMatchObject([
    {
      severity: "error",
      message: "Record-header prose takes precedence over a conflicting @summary value.",
      span: { start: { line: 3, column: 4 } },
    },
  ]);
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "record-summary-conflict": "off" })).some(
      ({ rule }) => rule === "record-summary-conflict",
    ),
  ).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0]?.entry)).toBe(entryBefore);

  const sameSummary = createIndex(`/**
 * @component button - Shared summary.
 * @summary - Shared summary.
 */
.button {}`);
  expect(lintModel(sameSummary).some(({ rule }) => rule === "record-summary-conflict")).toBe(false);
});

test("custom-property policy validates authored form and decoded namespaces", () => {
  const source = String.raw`/**
 * @component button - A button.
 * @property acme-color - Bare spelling.
 * @property --a\63 me-space <length> - Escaped namespace.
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
    true,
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
 * @summary - See {@link button}, {@customInline value}, {@typo value}, {@label demo}, and \`{@code}\`.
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
 * @summary - Prose usage remains unaffected: {@audience}.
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
 * @summary Summary without a divider.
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
    { summary: { "missing-prose-divider": "off" } },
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

test("block highlighting follows scanner ownership and configuration", () => {
  const text = [
    "/**",
    " * @name 😀",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " * ```",
    " * @custom - Text",
    " * @summary - Disabled",
    " * @unknown - Unknown",
    " */",
  ].join("\r\n");
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  config.setSupportForTag(config.tryGetTagDefinition("summary")!, false);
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

test("private examples don't appear in hover cards", () => {
  const idx = createIndex(`/** @component button
 * @example docs - Visible example.
 * @example docs {@private} - Private example.
 */
.button {}`);
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";
  expect(hover).toContain("Visible example.");
  expect(hover).not.toContain("Private example.");
});

test("hover renders selected plain remarks literally, including their line breaks", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain", remarkKinds: { usage: "markdown" } });
  configuration.setRemarksSettings({ kinds: { note: { enabled: true } } });
  const idx = createIndex(
    `/** @component button
 * @remarks usage - **Same**
 * @remarks note - **Same**
 * [unsafe](javascript:alert)
 * @remarks todo - Private
 */
.button {}`,
    { configuration },
  );
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";
  expect(hover).toContain(
    "&#42;&#42;Same&#42;&#42;  \n&#91;unsafe&#93;&#40;javascript&#58;alert&#41;",
  );
  expect(hover).not.toContain("Private");
});

test.each(["compact", "full"] as const)(
  "record-header summaries render literally in %s hover when configured plain",
  (detail) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode: "plain" });
    const summaryIndex = createIndex("/** @component card - **Literal**\n */\n.card {}", {
      configuration,
    });
    const hover = hoverForClass("card", "card", summaryIndex, detail)?.contents ?? "";
    expect(hover).toContain("&#42;&#42;Literal&#42;&#42;");
    expect(hover).not.toContain("**Literal**");
  },
);

test.each(["markdown", "plain"] as const)(
  "record hover renders source-mapped links in %s prose",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const hoverIndex = createIndex(
      `/** @component card - 😀 See {@link component:other | Other}.
 * @remarks - Read {@link url("https://example.com/guide") | Guide}.
 * @example docs - Try {@link component:other | Example}.
 */
.card {}
/** @component other */ .other {}`,
      { configuration },
    );
    const hover =
      hoverForClass(
        "card",
        "card",
        hoverIndex,
        "full",
        undefined,
        undefined,
        undefined,
        "markdown",
        {
          baseHref: "/api",
          extension: ".html",
        },
      )?.contents ?? "";
    expect(hover).toContain("[Other](/api/other.html)");
    expect(hover).toContain("[Guide](https://example.com/guide)");
    expect(hover).toContain("[Example](/api/other.html)");
    const compact = hoverForClass("card", "card", hoverIndex, "compact")?.contents ?? "";
    expect(compact).toContain("[Other](/other.md)");
  },
);

test("record hover doesn't publish private reference identities", () => {
  const hoverIndex = createIndex(`/** @component card - See {@link component:secret}.
 * @remarks - Read {@link component:secret | Hidden}.
 */
.card {}
/** @component secret {@private} */ .secret {}`);
  const hover = hoverForClass("card", "card", hoverIndex, "full")?.contents ?? "";
  expect(hover).not.toContain("secret");
  expect(hover).toContain("Hidden");
});

test("author record hovers label private guidance and resolve private links", () => {
  const hoverIndex =
    createIndex(`/** @component card {@private} - See {@link component:secret | Secret}.
 * @remarks {@private} - Private guidance.
 * @remarks todo - Private task.
 * @example docs {@private} - Private example.
 */
.card {}
/** @component secret {@private} */ .secret {}`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  const hover =
    hoverForClass(
      "card",
      "card",
      hoverIndex,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      references,
    )?.contents ?? "";
  expect(hover).toContain("Internal");
  expect(hover).toContain("[Secret](/docs/secret.md)");
  expect(hover).toContain("**Private, not published** — Private guidance.");
  expect(hover).toContain("**Private, not published** — Private task.");
  expect(hover).toContain("**Private, not published** — Private example.");
  const publicHover = hoverForClass("card", "card", hoverIndex, "full")?.contents ?? "";
  expect(publicHover).toBe("");
});

test("public record hovers omit private remarks, examples, and to-dos", () => {
  const hoverIndex = createIndex(`/** @component card - Public.
 * @remarks {@private} - Private guidance.
 * @remarks todo - Private task.
 * @example docs {@private} - Private example.
 */ .card {}`);
  const hover = hoverForClass("card", "card", hoverIndex, "full")?.contents ?? "";
  expect(hover).toContain("Public.");
  expect(hover).not.toContain("Private guidance");
  expect(hover).not.toContain("Private task");
  expect(hover).not.toContain("Private example");
});

test("record hovers retain multiple public remark kinds and render their links", () => {
  const idx = createIndex(`/** @component card
 * @remarks - General {@link component:other}.
 * @remarks a11y - Accessibility guidance.
 * @remarks {@private} - Private guidance.
 */ .card {}
/** @component other */ .other {}`);
  const hover =
    hoverForClass("card", "card", idx, "full", undefined, undefined, undefined, "markdown")
      ?.contents ?? "";
  expect(hover).toContain("General [other](/other.md).");
  expect(hover).toContain("Accessibility guidance.");
  expect(hover).not.toContain("Private guidance.");
});

test("class completion documents project records and excludes private providers", () => {
  const projectIndex = createIndex(`/** @component card {@private} - See {@link component:secret}.
 */ .card {}
/** @component secret {@private} */ .secret {}`);
  const completions = completeClasses(undefined, projectIndex, {
    baseHref: "/docs",
    extension: ".md",
    view: "author",
  });
  const card = completions.find((item) => item.label === "card");
  expect(card?.detail).toContain("Internal");
  expect(card?.documentation).toContain("[secret](/docs/secret.md)");
  expect(card?.documentation).toContain("Private, not published");
  expect(completeClasses(undefined, projectIndex)).toEqual([]);
});

test("modifier hovers resolve private links only in the author view", () => {
  const hoverIndex = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:secret}.
 */ .card {} .card--busy {}
/** @component secret {@private} */ .secret {}`);
  const publicHover = hoverForClass("card", "card--busy", hoverIndex)?.contents ?? "";
  expect(publicHover).not.toContain("secret");
  expect(publicHover).toContain("reference");
  const authorHover =
    hoverForClass(
      "card",
      "card--busy",
      hoverIndex,
      "full",
      undefined,
      undefined,
      undefined,
      undefined,
      {
        baseHref: "/docs",
        extension: ".md",
        view: "author",
      },
    )?.contents ?? "";
  expect(authorHover).toContain("[secret](/docs/secret.md)");
});

test("modifier completions project links according to the owner's view", () => {
  const hoverIndex = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:secret}.
 */ .card {} .card--busy {}
/** @component secret {@private} */ .secret {}`);
  const publicCompletion = completeClasses("card", hoverIndex).find(
    (item) => item.label === "card--busy",
  );
  expect(publicCompletion?.documentation).toContain("reference");
  expect(publicCompletion?.documentation).not.toContain("secret");
  const authorCompletion = completeClasses("card", hoverIndex, {
    baseHref: "/docs",
    extension: ".md",
    view: "author",
  }).find((item) => item.label === "card--busy");
  expect(authorCompletion?.documentation).toContain("[secret](/docs/secret.md)");
});

test("per-record author view labels private modifier documentation", () => {
  const idx = createIndex(`/** @component card
 * @modifier .card--busy - Private guidance.
 */ .card {} .card--busy {}`);
  const prose = idx.entries[0]?.prose?.find((body) => body.text === "Private guidance.");
  if (!prose) throw new Error("Missing modifier prose");
  prose.private = true;
  const references = {
    baseHref: "/docs",
    extension: ".md",
    viewForEntry: () => "author" as const,
  };
  const hover = hoverForClass(
    "card",
    "card--busy",
    idx,
    "full",
    undefined,
    undefined,
    undefined,
    undefined,
    references,
  );
  const completion = completeClasses("card", idx, references).find(
    (item) => item.label === "card--busy",
  );
  expect(hover?.contents).toContain("Private, not published");
  expect(completion?.documentation).toContain("Private, not published");
});

test("property and function hovers apply author or public reference visibility", () => {
  const hoverIndex = createIndex(`/** @component card
 * @property --tone - See {@link component:secret}.
 * @function --scale - See {@link component:secret}.
 */ .card {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  for (const [publicHover, authorHover] of [
    [
      hoverForCustomProperty("--tone", hoverIndex),
      hoverForCustomProperty("--tone", hoverIndex, hoverIndex, references),
    ],
    [hoverForFunction("--scale", hoverIndex), hoverForFunction("--scale", hoverIndex, references)],
  ]) {
    expect(publicHover?.contents).toContain("reference");
    expect(publicHover?.contents).not.toContain("secret");
    expect(authorHover?.contents).toContain("[secret](/docs/secret.md)");
  }
});

test("property and function completions project their owning records", () => {
  const idx = createIndex(`/** @component card
 * @property --tone - See {@link component:secret}.
 * @function --scale - See {@link component:secret}.
 */ .card {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}
/** @component hidden {@private}
 * @property --hidden - Internal.
 * @function --hidden-fn - Internal.
 */ .hidden {}
@property --hidden { syntax: "*"; inherits: true; initial-value: red; }
@function --hidden-fn() { result: red; }`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  for (const complete of [completeCustomProperties, completeFunctions]) {
    const publicItems = complete(idx);
    const authorItems = complete(idx, references);
    expect(publicItems[0]?.documentation).toContain("reference");
    expect(publicItems[0]?.documentation).not.toContain("secret");
    expect(authorItems[0]?.documentation).toContain("[secret](/docs/secret.md)");
    expect(publicItems.some((item) => item.label.startsWith("--hidden"))).toBe(false);
    expect(authorItems.some((item) => item.label.startsWith("--hidden"))).toBe(true);
  }
});

test("record hover member descriptions render links in the selected view", () => {
  const idx = createIndex(`/** @component card
 * @part .card__body - Body links to {@link component:secret}.
 * @property --tone - Tone links to {@link component:secret}.
 * @function --scale - Scale links to {@link component:secret}.
 */ .card {} .card__body {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}`);
  const references = {
    baseHref: "/docs",
    extension: ".md",
    viewForEntry: () => "author" as const,
  };
  const author =
    hoverForClass(
      "card",
      "card",
      idx,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      references,
    )?.contents ?? "";
  expect(author).toContain("Body links to [secret](/docs/secret.md).");
  expect(author).toContain("Tone links to [secret](/docs/secret.md).");
  expect(author).toContain("Scale links to [secret](/docs/secret.md).");
  const publicHover = hoverForClass("card", "card", idx)?.contents ?? "";
  expect(publicHover).not.toContain("secret");
  expect(publicHover).toContain("reference");
});

test("filtered plain examples stay literal in hover after private examples", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const idx = createIndex(
    `/** @component button
 * @example docs {@private} - Secret.
 * @example docs - **Literal** [bad](javascript:alert)
 * @example demo - Hidden by filter.
 */
.button {}`,
    { configuration },
  );
  const hover =
    hoverForClass("button", "button", idx, "full", undefined, undefined, {
      labels: ["docs"],
      includeUnlabeled: false,
    })?.contents ?? "";
  expect(hover).toContain(
    "&#42;&#42;Literal&#42;&#42; &#91;bad&#93;&#40;javascript&#58;alert&#41;",
  );
  expect(hover).not.toContain("Secret");
  expect(hover).not.toContain("Hidden by filter");
  expect(hover).not.toContain("```");
});

test("hover respects Markdown example prose and escaped openers", () => {
  const idx = createIndex(`/** @component button
 * @remarks - ${String.raw`\{@link literal}`}
 * @example docs - **Prose** ${String.raw`\{@link literal}`}
 */
.button {}`);
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";
  expect(hover).toContain("&#123;@link literal}");
  expect(hover).toContain("**Prose** &#123;@link literal}");
  expect(hover).not.toContain("```css\n**Prose**");
});

test("hover removes unsafe Markdown destinations without altering code", () => {
  const idx = createIndex(`/** @component button
 * @remarks - [bad](javascript:alert) [good](https://example.test)
 * @example docs - \`[code](javascript:alert)\`
 */
.button {}`);
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";
  expect(hover).toContain("bad [good](https://example.test)");
  expect(hover).not.toContain("[bad](javascript:");
  expect(hover).toContain("`[code](javascript:alert)`");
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
        span: { start: { line: 14, column: 19 }, end: { line: 14, column: 19 } },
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

test("conflicting consumed-token descriptions diagnose later prose but retain the first nonempty value", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @token --color -
 * @token --color - First description.
 * @token --color - Later description.
 * @token --other - Shared description.
 * @token --other - Shared description.
 */
.example { color: var(--color); background: var(--other); }`);
  const entryBefore = JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesConsumed);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "conflicting-token-description",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(4);
  expect(diagnostics[0]?.tag).toBe("token");
  expect(sourceIndex.records[0]?.entry.cssPropertiesConsumed).toContainEqual({
    name: "--color",
    description: "First description.",
  });
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "conflicting-token-description": "off" })).some(
      ({ rule }) => rule === "conflicting-token-description",
    ),
  ).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesConsumed)).toBe(entryBefore);
});

test("consumed-token tags diagnose malformed and unconsumed names", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @token --used, --missing, not-a-property - A consumed token and two invalid entries.
 */
.example { color: var(--used); }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "surface-not-found" || rule === "invalid-surface-subject",
  );

  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "surface-not-found",
    "invalid-surface-subject",
  ]);
  expect(diagnostics.map(({ tag }) => tag)).toEqual(["token", "token"]);
  expect(diagnostics[0]?.message).toContain("--missing");
  expect(diagnostics[1]?.message).toContain("not-a-property");
  expect(sourceIndex.records[0]?.entry.cssPropertiesConsumed.map(({ name }) => name)).toEqual([
    "--used",
  ]);
});

test("conflicting authored property descriptors are diagnosed without overriding CSS registrations", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --syntax {@syntax "<length>"} - A value with a syntax descriptor.
 * @property --initial {@initial 1px} - A value with an initial descriptor.
 * @property --inherits {@inherits false} - A value with an inheritance descriptor.
 * @property --default - A registered value.
 */
.example {}
@property --syntax { syntax: "<color>"; }
@property --initial { syntax: "*"; inherits: true; initial-value: 2px; }
@property --inherits { syntax: "*"; inherits: true; }
@property --default { syntax: "*"; inherits: true; initial-value: 4px; }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "property-descriptor-conflict",
  );
  expect(diagnostics).toHaveLength(3);
  expect(diagnostics.every(({ span }) => span !== undefined)).toBe(true);
  expect(diagnostics.every(({ tag }) => tag === "property")).toBe(true);
  expect(
    sourceIndex.records[0]?.entry.cssPropertiesDeclared.map(
      ({ name, syntax, inherits, initialValue, defaultValue }) => ({
        name,
        syntax,
        inherits,
        initialValue,
        defaultValue,
      }),
    ),
  ).toEqual([
    {
      name: "--default",
      syntax: "*",
      inherits: true,
      initialValue: "4px",
      defaultValue: undefined,
    },
    {
      name: "--inherits",
      syntax: "*",
      inherits: true,
      initialValue: undefined,
      defaultValue: undefined,
    },
    {
      name: "--initial",
      syntax: "*",
      inherits: true,
      initialValue: "2px",
      defaultValue: undefined,
    },
    {
      name: "--syntax",
      syntax: "<color>",
      inherits: undefined,
      initialValue: undefined,
      defaultValue: undefined,
    },
  ]);
});

test("matching authored property descriptors don't conflict with CSS registrations", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --value {@syntax '<length>'} {@inherits false} {@initial 4px} - A value.
 */
.example {}
@property --value { syntax: "<length>"; inherits: false; initial-value: 4px; }`);

  expect(
    lintModel(sourceIndex).filter(({ rule }) => rule === "property-descriptor-conflict"),
  ).toEqual([]);
});

test("initial-value conflicts compare normalized CSS tokens regardless of rule severity", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --equivalent {@initial calc(1px  +  2px)} - Equivalent spacing.
 * @property --different {@initial 0} - Different unit.
 */
.example {}
@property --equivalent { syntax: "*"; inherits: false; initial-value: calc(1px + 2px); }
@property --different { syntax: "*"; inherits: false; initial-value: 0px; }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "property-descriptor-conflict",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.message).toContain('"--different"');

  const before = JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesDeclared);
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "property-descriptor-conflict": "off" })).some(
      ({ rule }) => rule === "property-descriptor-conflict",
    ),
  ).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesDeclared)).toBe(before);
});

test("property inheritance metadata accepts only true, false, or an empty marker", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --invalid {@inherits maybe} - Invalid inheritance metadata.
 * @property --valid {@inherits false} - Valid inheritance metadata.
 */
.example {}`);

  expect(
    lintModel(sourceIndex)
      .filter(({ rule }) => rule === "invalid-inline-tag")
      .map(({ message }) => message),
  ).toEqual(['Inline metadata "{@inherits}" must be true or false.']);
});

test("condition descriptions distinguish missing and ambiguous AST surfaces", () => {
  const source = `/** @component card - Card.
 * @media (min-width: 40rem) - Wide layout.
 */
@media (min-width:40rem) { .card {} }
@media (min-width: 40rem) { .card { color: red; } }`;
  const diagnostics = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "ambiguous-surface" || rule === "surface-not-found",
  );
  expect(diagnostics.map(({ rule }) => rule)).toEqual(["ambiguous-surface"]);
  const missing = createIndex(`/** @component card - Card.
 * @media (max-width: 20rem) - Narrow layout.
 */
@media (min-width:40rem) { .card {} }`);
  expect(lintModel(missing).map(({ rule }) => rule)).toContain("surface-not-found");
  const invalid = createIndex(`/** @component card - Card.
 * @media ??? - Invalid media condition.
 */
@media (min-width:40rem) { .card {} }`);
  expect(lintModel(invalid).map(({ rule }) => rule)).toContain("invalid-surface-subject");
  const repeatedContainer = createIndex(`/** @component card - Card.
 * @container card (min-width: 20rem) - Wide container.
 */
@container card (min-width:20rem) { .card {} }
@container card (min-width: 20rem) { .card { color: red; } }`);
  expect(lintModel(repeatedContainer).map(({ rule }) => rule)).toContain("ambiguous-surface");
  const repeatedSupports = createIndex(`/** @component card - Card.
 * @supports (display: grid) - Grid support.
 */
@supports (display:grid) { .card {} }
@supports (display: grid) { .card { display: grid; } }`);
  expect(lintModel(repeatedSupports).map(({ rule }) => rule)).toContain("ambiguous-surface");
  expect(
    lintModel(createIndex(source), resolveRuleSeverities({ "ambiguous-surface": "off" })).map(
      ({ rule }) => rule,
    ),
  ).not.toContain("ambiguous-surface");
});

test("public annotation references warn when they target private definitions", () => {
  const sourceIndex = createIndex(`/** @component card - Card.
 * @annotation badge.secret {@private} - Internal detail.
 * @ref badge.secret - Publicly referenced detail.
 * @ref badge.secret {@private} - Private reference.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "public-ref-to-private-annotation",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(3);
  expect(diagnostics[0]?.tag).toBe("ref");
  expect(
    lintModel(
      sourceIndex,
      resolveRuleSeverities({ "public-ref-to-private-annotation": "off" }),
    ).map(({ rule }) => rule),
  ).not.toContain("public-ref-to-private-annotation");
});

test("conflicting annotation definitions report later descriptions", () => {
  const sourceIndex = createIndex(`/** @component card - Card.
 * @annotation badge.note - First definition.
 * @annotation badge.note - Later definition.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "conflicting-annotation-definition",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(3);
  expect(diagnostics[0]?.tag).toBe("annotation");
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
 * @component progress-circle
 * @summary A circular progress indicator.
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
 * @component breadcrumb
 * @summary Breadcrumb navigation.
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
 * @component chip
 * @summary A small labelled tag.
 * @modifier -color-nope — Doesn't exist in any selector.
 */
.chip { color: green; }
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const diag = lintModel(idx).find((d) => d.rule === "surface-not-found");
  expect(diag?.tag).toBe("modifier");
  expect(diag?.span?.start.line).toBe(5); // the `@modifier -color-nope` line
  expect(diag?.span?.end.line).toBe(5);
});

test("structure-unknown-selector flags a @structure class that isn't a documented member", () => {
  // `.bogus` chained on `.list` is neither the class nor a part; the whole compound is validated.
  const css = `/**
 * @component tabs
 * @summary Tabs.
 * @part .list — The row.
 * @structure
 * .tabs {
 *   .list.bogus {}
 * }
 */
.tabs {}
@scope (.tabs) { :scope .list {} }`;
  expect(lintModel(createIndex(css)).map((d) => d.rule)).toContain("structure-unknown-selector");
  // The intact tree (every class is the component or a documented part) does not flag it.
  const clean = `/**
 * @component tabs
 * @summary Tabs.
 * @part .list — The row.
 * @structure
 * .tabs {
 *   .list {}
 * }
 */
.tabs {}
@scope (.tabs) { :scope .list {} }`;
  expect(lintModel(createIndex(clean)).map((d) => d.rule)).not.toContain(
    "structure-unknown-selector",
  );
});

test("structure-unknown-selector validates each @variant block independently", () => {
  // An unknown class inside the second @variant is flagged even though the first variant is clean.
  const css = `/**
 * @component progress
 * @summary An upload progress control.
 * @part .label — The caption.
 * @structure
 * @variant wrapped {
 *   .label {}
 * }
 * @variant labelled {
 *   .label {}
 *   .bogus {}
 * }
 */
.progress {}`;
  const idx = createIndex(css);
  const messages = lintModel(idx)
    .filter((d) => d.rule === "structure-unknown-selector")
    .map((d) => d.message);
  expect(messages.join(" ")).toContain(".bogus");
  expect(messages.join(" ")).not.toContain(".label");
});

test("structure-unknown-selector flags an unknown class nested inside a local @variant group", () => {
  // The `@variant` here is nested one level inside `.action-row`, not at the top of `@structure` — a
  // local choice between two alternatives at that child position, not a whole-tree alternation.
  const css = `/**
 * @component action-row
 * @summary A single action, or a small group of them.
 * @part .action-group — Wraps more than one action.
 * @structure
 * .action-row {
 *   @variant single {
 *     .action {}
 *   }
 *   @variant group {
 *     .action-group {
 *       .bogus {}
 *     }
 *   }
 * }
 */
.action-row {}`;
  const messages = lintModel(createIndex(css))
    .filter((d) => d.rule === "structure-unknown-selector")
    .map((d) => d.message);
  expect(messages.join(" ")).toContain(".bogus");
  expect(messages.join(" ")).not.toContain(".action-group");
});

test("hover Structure section labels each @variant block when @variant is authored", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component progress",
      " * @summary An upload progress control.",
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
      " * @component action-row",
      " * @summary A single action, or a small group of them.",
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

test("structure-unknown-selector accepts a sibling component as a child, still flags unknowns", () => {
  const css = [
    "/**",
    " * @component alert",
    " * @summary An alert.",
    " * @slot — The message.",
    " * @structure",
    " * .alert {",
    " *   slot {}",
    " *   .close-button {}",
    " *   .bogus {}",
    " * }",
    " */",
    ".alert {}",
    "/**",
    " * @component close-button",
    " * @summary A dismiss control.",
    " */",
    ".close-button {}",
  ].join("\n");
  const structureWarnings = lintModel(createIndex(css)).filter(
    (d) => d.rule === "structure-unknown-selector",
  );
  // `.close-button` is a documented sibling component → not flagged; `slot` is ignored; `.bogus` flags.
  expect(structureWarnings).toHaveLength(1);
  expect(structureWarnings[0].message).toContain(".bogus");
});

test(":is() co-location is accepted when the class resolves to a sibling component", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary A shell.",
    " * @part .tabs-list — The tab row.",
    " * @structure",
    " * .shell {",
    " *   .tabs-list:optional:is(.pfx-card) {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component pfx-card",
    " * @summary A card.",
    " */",
    ".pfx-card {}",
  ].join("\n");
  const rules = lintModel(createIndex(css)).map((d) => d.rule);
  expect(rules).not.toContain("structure-unknown-selector");
  expect(rules).not.toContain("reference-not-found");
});

test(":is() co-location emits reference-not-found when the class has no matching component", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary A shell.",
    " * @structure",
    " * .shell {",
    " *   .tabs-list:optional:is(.unknown-card) {}",
    " * }",
    " */",
    ".shell {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  const unknowns = diagnostics.filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );
  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain("unknown-card");
});

test(":is() co-location emits reference-not-found when the class is a utility, not a component", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary A shell.",
    " * @structure",
    " * .shell {",
    " *   .tabs-list:is(.pfx-layout) {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @utility pfx-layout",
    " * @summary A utility.",
    " */",
    ".pfx-layout {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  const unknowns = diagnostics.filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );
  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain("isn't documented as a component");
});

test("reference-not-found flags a @memberOf naming a record that isn't documented", () => {
  const css = [
    "/**",
    " * @component table-cell",
    " * @summary A table cell.",
    " * @memberOf ghost-table",
    " */",
    ".table-cell {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "reference-not-found", tag: "memberOf" }),
  );
});

test("reference-not-found flags a @member list naming a record that isn't documented", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @summary Tabs.",
    " * @member tab, ghost-panel",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @summary A tab.",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  const unknowns = diagnostics.filter((d) => d.rule === "reference-not-found");
  expect(unknowns.map((d) => d.tag)).toEqual(["member"]);
  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain("ghost-panel");
});

test("reference-not-found also validates repeatable @member declarations", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @summary Tabs.",
    " * @member tab",
    " * @member ghost-panel {@restricted}",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @summary A tab.",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  const unknowns = diagnostics.filter((d) => d.rule === "reference-not-found");
  expect(unknowns.map((d) => d.tag)).toEqual(["member"]);
  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain("ghost-panel");
});

test("reference-not-found doesn't fire when every declared member is documented", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @summary Tabs.",
    " * @member tab, panel",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @summary A tab.",
    " */",
    ".tab {}",
    "/**",
    " * @component panel",
    " * @summary A panel.",
    " */",
    ".panel {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).not.toContain("reference-not-found");
});

test("ambiguous-reference flags unqualified relationships with duplicate record targets", () => {
  const css = [
    "/**",
    " * @component root",
    " * @summary Root.",
    " * @member duplicate",
    " * @affects modifier(.-layout) -> duplicate#pseudo-element(::before) — Changes layout.",
    " */",
    ".root {}",
    ".root.-layout {}",
    "/**",
    " * @component child",
    " * @summary Child.",
    " * @memberOf duplicate",
    " */",
    ".child {}",
    "/** @component duplicate - First. */",
    ".one-duplicate {}",
    "/** @component duplicate - Second. */",
    ".two-duplicate {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" })).filter(
    ({ rule }) => rule === "ambiguous-reference",
  );
  expect(
    diagnostics
      .map(({ tag }) => tag)
      .toSorted((left, right) => (left ?? "").localeCompare(right ?? "")),
  ).toEqual(["affects", "member", "memberOf"]);
  expect(
    diagnostics
      .filter(({ tag }) => tag !== "affects")
      .every(({ message }) => message.includes("2 documented records")),
  ).toBe(true);
});

test("reference-not-found doesn't fire when the @memberOf parent is documented", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " */",
    ".table {}",
    "/**",
    " * @component table-cell",
    " * @summary A table cell.",
    " * @memberOf table",
    " */",
    ".table-cell {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).not.toContain("reference-not-found");
});

test("@structure @member shorthand resolves to a component record reference", () => {
  const css = [
    "/**",
    " * @component foo",
    " * @summary Parent.",
    " * @structure",
    " * .foo {",
    " *   @member bar {}",
    " * }",
    " */",
    ".foo {}",
    "/**",
    " * @component foo.bar",
    " * @summary Child.",
    " */",
    ".bar {}",
  ].join("\n");

  const diagnostics = lintModel(createIndex(css));
  const structureUnknown = diagnostics.filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );
  expect(structureUnknown).toHaveLength(0);
});

test("restricted-member-outside-structure flags a restricted member absent from its parent structure", () => {
  const css = [
    "/**",
    " * @component side-nav-bar",
    " * @summary A side navigation rail.",
    " */",
    ".side-nav-bar {}",
    "/**",
    " * @component side-nav-bar-item",
    " * @summary A side nav item.",
    " * @memberOf side-nav-bar {@restricted}",
    " */",
    ".side-nav-bar-item {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).toContain("restricted-member-outside-structure");
});

test("restricted-member-outside-structure doesn't fire when the parent's structure references the member", () => {
  const css = [
    "/**",
    " * @component side-nav-bar",
    " * @summary A side navigation rail.",
    " * @structure",
    " * .side-nav-bar {",
    " *   .side-nav-bar-item:one-or-more {}",
    " * }",
    " */",
    ".side-nav-bar {}",
    "/**",
    " * @component side-nav-bar-item",
    " * @summary A side nav item.",
    " * @memberOf side-nav-bar {@restricted}",
    " */",
    ".side-nav-bar-item {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).not.toContain("restricted-member-outside-structure");
});

test("restricted-member-outside-structure doesn't fire for an unrestricted @memberOf", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " */",
    ".table {}",
    "/**",
    " * @component table-cell",
    " * @summary A table cell.",
    " * @memberOf table",
    " */",
    ".table-cell {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).not.toContain("restricted-member-outside-structure");
});

test("missing-membership-reciprocity flags a parent @member without a child @memberOf", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @summary Tabs.",
    " * @member tab {@restricted}",
    " * @structure",
    " * .tabs {",
    " *   @component tab {}",
    " * }",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @summary Tab.",
    " */",
    ".tab {}",
  ].join("\n");

  const diagnostics = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    { membership: { reciprocity: "require" } },
  );
  expect(diagnostics.map((d) => d.rule)).toContain("missing-membership-reciprocity");
  expect(
    diagnostics.some(
      (d) =>
        d.rule === "missing-membership-reciprocity" &&
        d.message.includes("@member \"tab\" isn't reflected by the child's @memberOf declaration"),
    ),
  ).toBe(true);
});

test("restricted-member-outside-structure doesn't fire when both sides agree and structure references it", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @summary Tabs.",
    " * @member tab {@restricted}",
    " * @structure",
    " * .tabs {",
    " *   @component tab {}",
    " * }",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @summary Tab.",
    " * @memberOf tabs {@restricted}",
    " */",
    ".tab {}",
  ].join("\n");

  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics.map((d) => d.rule)).not.toContain("restricted-member-outside-structure");
});

test("relationship-conflict reports competing parent-side membership claims once", () => {
  const css = [
    "/**",
    " * @component alpha",
    " * @member tab",
    " */",
    ".alpha {}",
    "/**",
    " * @component beta",
    " * @member tab",
    " */",
    ".beta {}",
    "/**",
    " * @component tab",
    " * @memberOf beta",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css)).filter(
    (diagnostic) => diagnostic.rule === "relationship-conflict",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ tag: "member" });
  expect(diagnostics[0]?.message).toContain("alpha, beta");
});

test("restriction-mismatch keeps a one-sided restriction effective", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @member tab {@restricted}",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @memberOf tabs",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "restriction-mismatch", tag: "member" }),
  );
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "restricted-member-outside-structure" }),
  );
});

test("membership reciprocity infer suppresses missing reciprocal diagnostics", () => {
  const css = `/** @component tabs
 * @member tab
 */
.tabs {}
/** @component tab */
.tab {}`;
  const inferred = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    undefined,
  );
  expect(inferred.map((diagnostic) => diagnostic.rule)).not.toContain(
    "missing-membership-reciprocity",
  );

  const required = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    { membership: { reciprocity: "require" } },
  );
  expect(required.map((diagnostic) => diagnostic.rule)).toContain("missing-membership-reciprocity");
});

test("missing-membership-reciprocity reports a child-only claim when enabled", () => {
  const css = [
    "/**",
    " * @component tabs",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " * @memberOf tabs",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    { membership: { reciprocity: "require" } },
  );
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "missing-membership-reciprocity", tag: "memberOf" }),
  );
});

test("missing-membership-reciprocity reports a parent-only claim when enabled", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @member tab",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    { membership: { reciprocity: "require" } },
  );
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "missing-membership-reciprocity", tag: "member" }),
  );
});

test("restricted-member-outside-structure also checks a parent-only restricted claim", () => {
  const css = [
    "/**",
    " * @component tabs",
    " * @member tab {@restricted}",
    " */",
    ".tabs {}",
    "/**",
    " * @component tab",
    " */",
    ".tab {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "restricted-member-outside-structure", tag: "member" }),
  );
});

test("reference-not-found flags an @affects target that isn't a documented record", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " * @affects modifier(.-layout-stacked) -> ghost-cell#pseudo-element(::before) — Adds a label.",
    " */",
    ".table {}",
    ".table.-layout-stacked {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "reference-not-found", tag: "affects" }),
  );
});

test("reference-not-found doesn't fire when the @affects target is documented", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " * @affects modifier(.-layout-stacked) -> table-cell#pseudo-element(::before) — Adds a label.",
    " */",
    ".table {}",
    ".table.-layout-stacked {}",
    "/**",
    " * @component table-cell",
    " * @summary A table cell.",
    " */",
    ".table-cell::before {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));
  expect(diagnostics.map((d) => d.rule)).not.toContain("reference-not-found");
});

test("@affects validates each authored target and retains its source line", () => {
  const css = `/** @component table
 * @affects modifier(.table--stacked) -> cell#pseudo-element(::before), cell#pseudo-element(::after), missing, provider(remote)::component:missing - Effects.
 * @affects modifier(.missing) -> cell - Missing source.
 * @affects modifier(.table--stacked) -> invalid#unknown(x) - Invalid target.
 */
.table {}
.table--stacked {}
/** @component cell */
.cell::before {}`;
  const diagnostics = lintModel(createIndex(css)).filter((item) => item.tag === "affects");
  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "reference-not-found",
    "reference-not-found",
    "surface-not-found",
    "malformed-tag-header",
  ]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([2, 2, 3, 4]);
  expect(diagnostics.some(({ message }) => message.includes("provider(remote)"))).toBe(false);
});

test("@affects resolves CSS-backed wrapper targets and reports missing ones", () => {
  const css = `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper([data-slot=body]), card#wrapper(.missing) - Changes layout.
 * @wrapper [data-slot="body"] {@as content} - Body.
 * @structure
 * .card { [data-slot=body] {} }
 */
.card {}
.card--wide {}
.card [data-slot=body] {}`;
  const diagnostics = lintModel(createIndex(css)).filter((item) => item.tag === "affects");
  expect(diagnostics.map(({ rule }) => rule)).toEqual(["reference-not-found"]);
  expect(diagnostics[0].message).toContain("wrapper(.missing)");
});

test("@affects validates wrapper subjects, reports ambiguity, and defers unavailable structures", () => {
  const css = `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper(.body), other#wrapper(.missing), other#wrapper(.a, .b) - Changes layout.
 * @structure
 * .card { .body {} .body {} }
 */
.card {}
.card--wide {}
.card .body {}
/** @component other */
.other {}`;
  const diagnostics = lintModel(createIndex(css)).filter((item) => item.tag === "affects");
  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "ambiguous-surface",
    "invalid-surface-subject",
  ]);
  expect(diagnostics[0].message).toContain("wrapper(.body)");
});

test("@affects defers wrapper lookup when CSS selector evidence is unavailable", () => {
  const css = `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper(.body) - Changes layout.
 * @structure
 * .card { .body {} }
 */
.card {}
.card--wide {}
.card .body {}`;
  const localIndex = createIndex(css);
  localIndex.records[0].selectorSources = [".card :is("];
  const diagnostics = lintModel(localIndex).filter((item) => item.tag === "affects");
  expect(diagnostics).toEqual([]);
});

test("modifier relationship targets must resolve to CSS-backed modifiers", () => {
  const css = `/** @component card
 * @modifier .card--old {@deprecated} {@replacement .card--new} - Old.
 * @modifier .card--alias {@alias .card--missing} - Alias.
 * @modifier .card--invalid {@alias .card--new .other} - Invalid.
 */
.card {}
.card--old {}
.card--new {}
.card--alias {}
.card--invalid {}`;
  const diagnostics = lintModel(createIndex(css)).filter(
    (item) => item.tag === "modifier" && item.message.includes("target"),
  );
  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "surface-not-found",
    "invalid-surface-subject",
  ]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([3, 4]);
});

test("reports a conflicting authored replacement without overriding CSS", () => {
  const css = `/** @component card
 * @modifier .card--old {@deprecated} {@replacement .card--alternate} - Old.
 */
.card {}
.card--new {}
.card--alternate {}
/* @deprecated use .card--new */
.card--old {}`;
  const conflictIndex = createIndex(css);
  expect(
    conflictIndex.entries[0].modifiers.find(({ name }) => name === "card--old")?.deprecated,
  ).toMatchObject({
    canonical: "card--new",
    canonicalSource: "css",
    authoredTarget: ".card--alternate",
  });
  const conflict = lintModel(conflictIndex).find(({ rule }) => rule === "relationship-conflict");
  expect(conflict?.tag).toBe("modifier");
  expect(conflict?.span?.start.line).toBe(2);
  expect(
    lintModel(conflictIndex, resolveRuleSeverities({ "relationship-conflict": "off" })).some(
      ({ rule }) => rule === "relationship-conflict",
    ),
  ).toBe(false);
  expect(
    conflictIndex.entries[0].modifiers.find(({ name }) => name === "card--old")?.deprecated
      ?.canonical,
  ).toBe("card--new");
});

test("reports a CSS replacement with no matching modifier at the source comment", () => {
  const css = `/** @component card */
.card {}
/* @deprecated use .card--missing */
.card--old {}`;
  const diagnostics = lintModel(createIndex(css)).filter(
    ({ rule, message }) => rule === "surface-not-found" && message.includes("CSS replacement"),
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].span?.start.line).toBe(3);
});

test("reports a self-referential modifier alias", () => {
  const css = `/** @component card
 * @modifier .card--same {@alias .card--same} - Self.
 */
.card {}
.card--same {}`;
  expect(lintModel(createIndex(css))).toContainEqual(
    expect.objectContaining({ rule: "relationship-conflict", tag: "modifier" }),
  );
});

test("surface-not-found: an @affects modifier needs CSS backing in its own record", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " * @affects modifier(.-hover) -> table-row — Highlights rows on hover.",
    " */",
    ".table {}",
    "/**",
    " * @component table-row",
    " * @summary A table row.",
    " */",
    ".table-row.-hover { background: var(--highlight); }",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "surface-not-found", tag: "affects" }),
  );
});

test("surface-not-found: an @affects modifier still warns when neither record defines it", () => {
  const css = [
    "/**",
    " * @component table",
    " * @summary A data table.",
    " * @affects modifier(.-hover) -> table-row — Highlights rows on hover.",
    " */",
    ".table {}",
    "/**",
    " * @component table-row",
    " * @summary A table row.",
    " */",
    ".table-row {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "surface-not-found", tag: "affects" }),
  );
});

test("duplicate record ids flag same-kind as error and cross-kind as warning", () => {
  const css = [
    "/**",
    " * @component badge",
    " * @summary A badge.",
    " */",
    ".badge {}",
    "/**",
    " * @component badge",
    " * @summary Another badge record.",
    " */",
    ".badge-alt {}",
    "/**",
    " * @utility badge",
    " * @summary A badge utility.",
    " */",
    ".badge-layout {}",
  ].join("\n");

  const diagnostics = lintModel(createIndex(css));
  const sameKind = diagnostics.filter((d) => d.rule === "duplicate-record-id");
  const crossKind = diagnostics.filter((d) => d.rule === "duplicate-record-id-cross-kind");

  expect(sameKind.length).toBeGreaterThan(0);
  expect(crossKind.length).toBeGreaterThan(0);
  expect(sameKind.every((d) => d.severity === "error")).toBe(true);
  expect(crossKind.every((d) => d.severity === "warning")).toBe(true);
});

test("structure record refs flag unknown and ambiguous records", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary Container.",
    " * @structure",
    " * .shell {",
    " *   @ghost {}",
    " *   @badge {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component badge",
    " * @summary A badge.",
    " */",
    ".badge {}",
    "/**",
    " * @utility badge",
    " * @summary Badge utility.",
    " */",
    ".badge-layout {}",
  ].join("\n");

  const diagnostics = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "duplicate-record-id-cross-kind": "off" }),
  );

  expect(diagnostics.map((d) => d.rule)).toContain("reference-not-found");
  expect(diagnostics.map((d) => d.rule)).toContain("ambiguous-reference");
});

test("typed structure record refs resolve by kind", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary Container.",
    " * @structure",
    " * .shell {",
    " *   @component badge {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component badge",
    " * @summary A badge.",
    " */",
    ".badge {}",
    "/**",
    " * @utility badge",
    " * @summary Badge utility.",
    " */",
    ".badge-layout {}",
  ].join("\n");
  const diagnostics = lintModel(
    createIndex(css),
    resolveRuleSeverities({
      "duplicate-record-id-cross-kind": "off",
    }),
  ).map((d) => d.rule);
  expect(diagnostics).not.toContain("reference-not-found");
  expect(diagnostics).not.toContain("ambiguous-reference");
});

test("typed structure refs flag mismatched kinds", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary Container.",
    " * @structure",
    " * .shell {",
    " *   @component frame {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @utility frame",
    " * @summary A frame utility.",
    " */",
    ".frame {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css)).filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].message).toContain("isn't documented as kind");
});

test("custom-media-style structure refs parse and resolve typed record references", () => {
  const css = [
    "/**",
    " * @component shell",
    " * @summary Container.",
    " * @structure",
    " * .shell {",
    " *   @component nav (--top-nav) {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component nav",
    " * @summary Top nav.",
    " */",
    ".nav {}",
  ].join("\n");

  const diagnostics = lintModel(createIndex(css)).map((d) => d.rule);
  expect(diagnostics).not.toContain("reference-not-found");
  expect(diagnostics).not.toContain("ambiguous-reference");
});

test("the hover Structure block carries @wrapper prose as a trailing comment", () => {
  const idx = createIndex(
    [
      "/**",
      " * @component badge",
      " * @summary A badge.",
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
    " * @component badge",
    " * @summary A badge.",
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
    " * @component badge",
    " * @summary A badge.",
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
      " * @component alert",
      " * @summary An alert.",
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
      " * @component c",
      " * @summary s",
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
      " * @component alert",
      " * @summary An alert.",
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
      " * @component alert",
      " * @summary An alert.",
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
    "/**\n * @component close-button\n * @summary A dismiss control.\n */\n.vendor-close-button {}",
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
 * @component tabs
 * @summary Tabs.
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

test("undocumented-surface flags a @csspart without a description", () => {
  const css = `/**
 * @component switch
 * @summary A toggle.
 * @csspart thumb
 */
.switch {}
.switch::part(thumb) {}`;
  const rules = lintModel(createIndex(css)).map((d) => d.rule);
  expect(rules).toContain("undocumented-surface");
  // A described shadow part does not flag.
  const ok = `/**
 * @component switch
 * @summary A toggle.
 * @csspart thumb — The knob.
 */
.switch {}
.switch::part(thumb) {}`;
  expect(lintModel(createIndex(ok)).map((d) => d.rule)).not.toContain("undocumented-surface");
});

test("surface-not-found flags documented shadow parts absent from CSS", () => {
  const shadowPartIndex = createIndex(`/** @component switch - A toggle.
 * @csspart thumb - The knob.
 */
.switch {}`);
  const diagnostic = lintModel(shadowPartIndex).find(({ rule }) => rule === "surface-not-found");

  expect(diagnostic?.tag).toBe("csspart");
  expect(diagnostic?.message).toContain("no matching CSS ::part() selector");
  expect(shadowPartIndex.records[0].entry.shadowParts).toEqual([]);
});

test("authored @part selectors reject invalid CSS selector subjects", () => {
  const invalid = createIndex(`/** @component card - A card.
 * @part .icon, .label - Invalid selector list.
 */
.card {}`);
  const diagnostics = lintModel(invalid).filter(
    ({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({
    rule: "invalid-surface-subject",
    tag: "part",
  });
  expect(diagnostics[0]?.message).toContain("Invalid @part subject");
});

test("@part attribute selectors match CSS with equivalent spacing and quoting", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part [data-layout="x"] {@as container} - The layout container.
 */
.card {}
.card[data-layout = 'x'] {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@part ID selectors match CSS identifiers with equivalent escapes", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part #\\66 oo {@as icon} - The icon.
 */
.card {}
.card #foo {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@part class selectors match CSS identifiers with equivalent escapes", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .\\69 con {@as icon} - The icon.
 */
.card {}
.card .icon {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@part host selectors match CSS with equivalent functional spacing", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part :host(.icon) {@as host-icon} - The host icon.
 */
:host {}
:host( .icon ) {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("invalid @csspart subjects use the shared surface diagnostic", () => {
  const invalid = createIndex(`/** @component switch - A toggle.
 * @csspart thumb icon - The shadow part.
 */
.switch {}`);
  const diagnostic = lintModel(invalid).find(({ rule }) => rule === "invalid-surface-subject");

  expect(diagnostic).toMatchObject({ tag: "csspart" });
  expect(diagnostic?.message).toContain("Invalid @csspart subject");
  expect(lintModel(invalid).map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@csspart subjects resolve CSS identifier escapes against AST names", () => {
  const scopeIndex = createIndex(`/** @component switch - A toggle.
 * @csspart \\74 humb - The knob.
 */
.switch::part(thumb) {}`);
  const diagnostics = lintModel(scopeIndex);

  expect(diagnostics).not.toContainEqual(
    expect.objectContaining({ rule: "invalid-surface-subject" }),
  );
  expect(diagnostics).not.toContainEqual(expect.objectContaining({ rule: "surface-not-found" }));
});

test("surface-not-found flags documented pseudo-elements absent from CSS", () => {
  const missing = createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch {}`);
  const diagnostic = lintModel(missing).find(({ rule }) => rule === "surface-not-found");

  expect(diagnostic?.tag).toBe("pseudo");
  expect(diagnostic?.message).toContain("no matching CSS selector");
  expect(missing.records[0].entry.pseudoElements).toEqual([]);
  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch::before {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before
 */
.switch {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
});

test("pseudo-element subjects are validated and AST-derived pseudo-elements need documentation", () => {
  const invalid = lintModel(
    createIndex(`/** @component switch - A toggle.
 * @pseudo ::before, ::after - Decoration.
 */
.switch {}`),
  ).find(({ rule }) => rule === "invalid-surface-subject");
  expect(invalid).toMatchObject({ tag: "pseudo" });

  const escaped = lintModel(
    createIndex(`/** @component switch - A toggle.
 * @pseudo ::\\62 efore - Decoration.
 */
.switch::before {}`),
  ).filter(({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found");
  expect(escaped).toEqual([]);

  const undocumented = lintModel(
    createIndex(`/** @component switch - A toggle. */
.switch::before {}`),
  ).find(({ rule }) => rule === "undocumented-surface");
  expect(undocumented).toMatchObject({ tag: "pseudo" });
  expect(undocumented?.message).toContain('Pseudo-element "::before"');

  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle. */
.switch::before {}`),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { pseudo: { "undocumented-surface": "off" } },
    ).map(({ rule }) => rule),
  ).not.toContain("undocumented-surface");

  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch::before {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("undocumented-surface");
});

test("at-rule surface tags must match AST-derived functions, keyframes, and layers", () => {
  const missing = lintModel(
    createIndex(`/** @component spinner - A spinner.
 * @function --missing - Missing function.
 * @keyframes missing - Missing animation.
 * @layer missing - Missing layer.
 */
.spinner {}`),
  );
  expect(
    missing
      .filter(({ rule }) => rule === "surface-not-found")
      .map(({ tag }) => tag ?? "")
      .sort((a, b) => a.localeCompare(b)),
  ).toEqual(["function", "keyframes", "layer"]);

  const invalid = lintModel(
    createIndex(`/** @component spinner - A spinner.
 * @function spin - Invalid function.
 * @keyframes fade-in, fade-out - Invalid animation.
 * @layer components, utilities - Invalid layer.
 */
.spinner {}`),
  );
  expect(
    invalid
      .filter(({ rule }) => rule === "invalid-surface-subject")
      .map(({ tag }) => tag ?? "")
      .sort((a, b) => a.localeCompare(b)),
  ).toEqual(["function", "keyframes", "layer"]);

  const escapedLayer = createIndex(`/** @component spinner - A spinner.
 * @layer \\63 omponents - Component layer.
 */
@layer components;
.spinner {}`);
  expect(
    lintModel(escapedLayer)
      .filter(({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found")
      .map(({ rule }) => rule),
  ).toEqual([]);

  const undocumented = lintModel(
    createIndex(`/** @component spinner - A spinner. */
@function --spin() returns <number> { result: 1; }
@keyframes spin {}
@layer components;
.spinner {}`),
  ).filter(({ rule }) => rule === "undocumented-surface");
  expect(undocumented.map(({ tag }) => tag ?? "").sort((a, b) => a.localeCompare(b))).toEqual([
    "function",
    "keyframes",
    "layer",
  ]);
});

test("@scope tags resolve against owned AST occurrences and scope docs are tag-scoped", () => {
  const missing = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (.missing) - Missing scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "surface-not-found");
  expect(missing).toMatchObject({ tag: "scope" });

  const invalid = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (??) - Invalid scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "invalid-surface-subject");
  expect(invalid).toMatchObject({ tag: "scope" });

  const ambiguous = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (.card) - Ambiguous scope.
 */
@scope (.card) { .card {} }
@scope (.card) { .card { color: red; } }`),
  ).find(({ rule }) => rule === "ambiguous-surface");
  expect(ambiguous).toMatchObject({ tag: "scope" });

  const ambiguousSubjectless = lintModel(
    createIndex(`/** @component card - A card.
 * @scope - Ambiguous scope.
 */
@scope (.card) { .card {} }
@scope (.card) { .card { color: red; } }`),
  ).find(({ rule }) => rule === "ambiguous-surface");
  expect(ambiguousSubjectless).toMatchObject({ tag: "scope" });

  const missingSubjectless = lintModel(
    createIndex(`/** @component card - A card.
 * @scope - Missing scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "surface-not-found");
  expect(missingSubjectless).toMatchObject({ tag: "scope" });

  const explicitUnique = createIndex(`/** @component card - A card.
 * @scope (.card) to (.end) - The card's bounded scope.
 */
@scope (.card) to (.end) { .card {} }
.end {}`);
  expect(lintModel(explicitUnique).map(({ rule }) => rule)).not.toContain("surface-not-found");
  expect(explicitUnique.records[0].entry.scopes[0]?.description).toBe("The card's bounded scope.");

  const unique = createIndex(`/** @component card - A card.
 * @scope - Unique scope.
 */
@scope (.card) { .card {} }`);
  expect(lintModel(unique).map(({ rule }) => rule)).not.toContain("surface-not-found");
  expect(unique.records[0].entry.scopes[0]?.description).toBe("Unique scope.");

  expect(
    lintModel(
      createIndex(`/** @component card - A card.
 * @scope (.missing) - Missing scope.
 */
.card {}`),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { scope: { "surface-not-found": "off" } },
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
});

test("scope without a description doesn't diagnose an unmatched occurrence", () => {
  const scopeIndex = createIndex(`/** @component card - A card.
 * @scope (.missing)
 */
.card {}`);
  const rules = lintModel(scopeIndex).map(({ rule }) => rule);
  expect(rules).not.toContain("surface-not-found");
  expect(rules).not.toContain("invalid-surface-subject");
});

test("shadow-part tags without a prose divider don't produce derived-surface diagnostics", () => {
  const shadowPartIndex = createIndex(`/** @component switch - A toggle.
 * @csspart thumb
 */
.switch {}`);
  const rules = lintModel(shadowPartIndex).map(({ rule }) => rule);

  expect(rules).not.toContain("surface-not-found");
  expect(rules).not.toContain("undocumented-surface");
});

test("checkClassUsage flags an unknown modifier and a deprecated one", () => {
  const diagnostics = checkClassUsage(
    [
      { base: "button", tokens: ["button", "-color-danger"], token: "-color-danger" },
      { base: "button", tokens: ["button", "-variant-old"], token: "-variant-old" },
      {
        base: "button",
        tokens: ["button", "-color-secondary"],
        token: "-color-secondary",
      },
    ],
    index,
  );
  const byRule = diagnostics.map((d) => d.rule);
  expect(byRule).toContain("unknown-modifier"); // -color-danger
  expect(byRule).toContain("deprecated-modifier"); // -variant-old
  expect(byRule).not.toContain("__none__");
  const deprecated = diagnostics.find((d) => d.rule === "deprecated-modifier")!;
  expect(deprecated.message).toContain("-color-secondary"); // suggests the canonical
});

test("checkClassUsage does not flag aliased modifiers as deprecated", () => {
  const css = `
/**
 * @component breadcrumb
 * @summary Breadcrumb navigation.
 * @modifier -size-small {@alias -size-sm}
 */
.breadcrumb {}
.breadcrumb.-size-sm {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const diagnostics = checkClassUsage(
    [{ base: "breadcrumb", tokens: ["breadcrumb", "-size-small"], token: "-size-small" }],
    idx,
  );
  const rules = diagnostics.map((d) => d.rule);
  expect(rules).not.toContain("deprecated-modifier");
});

test("a concrete usage resolves to a `*` family modifier (AST-derived from a [class*] selector)", () => {
  const css = [
    "/**",
    " * @component alert",
    " * @summary An alert.",
    " * @modifier -legacy-icon-* {@deprecated} {@replacement -icon-*}",
    " */",
    ".alert {}",
    '.alert[class*="-icon-"] { background: var(--g); }',
    '.alert[class*="-legacy-icon-"] {}',
  ].join("\n");
  const idx = createIndex(css, { modifierConvention: "rscss" });
  // A concrete instance of the AST-derived `-icon-*` family is known → no unknown-modifier.
  expect(
    checkClassUsage(
      [{ base: "alert", tokens: ["alert", "-icon-arrow"], token: "-icon-arrow" }],
      idx,
    ).map((d) => d.rule),
  ).toEqual([]);
  // A concrete instance of a deprecated family is flagged deprecated.
  expect(
    checkClassUsage(
      [{ base: "alert", tokens: ["alert", "-legacy-icon-star"], token: "-legacy-icon-star" }],
      idx,
    ).map((d) => d.rule),
  ).toContain("deprecated-modifier");
});

test("checkClassUsage flags unknown element and state classes, not documented ones", () => {
  const css = `/**
 * @component card
 * @summary A surface.
 */
.card {}
.card__title {}
.card__title--active {}
.card.is-open {}`;
  const conv = {
    structure: "suffix" as const,
    separator: "--",
    elementSeparator: "__",
    statePrefixes: ["is-"],
  };
  const idx = createIndex(css, { modifierConvention: conv });
  const rules = (token: string) =>
    checkClassUsage([{ base: "card", tokens: ["card", token], token }], idx).map((d) => d.rule);
  expect(rules("card__title")).toEqual([]); // documented element part
  expect(rules("card__title--active")).toEqual([]); // documented element modifier
  expect(rules("card__bogus")).toEqual(["unknown-part"]);
  expect(rules("is-open")).toEqual([]); // documented state
  expect(rules("is-frobbed")).toEqual(["unknown-state"]);
});

test("checkClassUsage flags disallowed host elements from @element constraints", () => {
  const css = `/**
 * @component button
 * @summary A button.
 * @element button
 */
.button {}`;
  const idx = createIndex(css);
  const rulesFor = (elementName: string) =>
    checkClassUsage(
      [{ base: "button", tokens: ["button"], token: "button", elementName }],
      idx,
    ).map((d) => d.rule);

  expect(rulesFor("button")).toEqual([]);
  expect(rulesFor("div")).toEqual(["disallowed-element"]);
  // Custom elements are outside the HTML-element vocabulary used by @element.
  expect(rulesFor("x-button")).toEqual([]);
  expect(rulesFor("X-Button")).toEqual([]);
  expect(rulesFor("x-")).toEqual(["disallowed-element"]);
  expect(rulesFor("x-ñ")).toEqual(["disallowed-element"]);
});

test("completions: components with no base, modifiers with a base", () => {
  const components = completeClasses(undefined, index).map((c) => c.label);
  expect(components).toEqual(expect.arrayContaining(["button", "chip"]));

  const modifiers = completeClasses("button", index);
  expect(modifiers.map((c) => c.label)).toEqual(
    expect.arrayContaining(["-color-secondary", "-size-sm", "-variant-old"]),
  );
  expect(modifiers.find((c) => c.label === "-variant-old")?.deprecated).toBe(true);
});

test("completions: a @global record's modifiers are listed after the component's own, sorted last", () => {
  const css = `
/**
 * @component button
 * @summary Button.
 * @modifier -size-sm — Small.
 */
.button {}
.button.-size-sm {}

/**
 * @utility theme
 * @global
 * @modifier -density-compact — Reduces padding everywhere.
 */
.theme {}
.theme.-density-compact {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const completions = completeClasses("button", idx);
  expect(completions.map((c) => c.label)).toEqual(["-size-sm", "-density-compact"]);
  expect(completions.find((c) => c.label === "-density-compact")?.documentation).toContain(
    "(global)",
  );
  // Direct modifiers sort before global ones regardless of alphabetical order.
  const direct = completions.find((c) => c.label === "-size-sm")!;
  const global = completions.find((c) => c.label === "-density-compact")!;
  expect(direct.sortText! < global.sortText!).toBe(true);
});

test("completions: a same-named global modifier is deduped, resolved per globalPrecedence", () => {
  const css = `
/**
 * @component button
 * @summary Button.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/**
 * @utility theme
 * @global
 * @modifier -color-secondary {@deprecated} {@replacement -color-primary}
 */
.theme {}
.theme.-color-secondary {}
`;
  // Default ("base"): the component's own definition wins, and the name appears only once.
  const base = createIndex(css, { modifierConvention: "rscss" });
  const baseCompletions = completeClasses("button", base);
  expect(baseCompletions.map((c) => c.label)).toEqual(["-color-secondary"]);
  expect(baseCompletions[0].deprecated).toBe(false);

  // "global": the global record's (deprecated) definition wins instead, still deduped to one item.
  const configuration = new CssDocConfiguration();
  configuration.setGlobalPrecedence("global");
  const preferGlobal = createIndex(css, { modifierConvention: "rscss", configuration });
  const globalCompletions = completeClasses("button", preferGlobal);
  expect(globalCompletions.map((c) => c.label)).toEqual(["-color-secondary"]);
  expect(globalCompletions[0].deprecated).toBe(true);
});

test("conflicting-global-modifier severity is configurable (default warn, off/error)", () => {
  const css = `
/**
 * @component button
 * @summary Button.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/**
 * @utility theme
 * @global
 * @modifier -color-secondary — Themed override.
 */
.theme {}
.theme.-color-secondary {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });

  const byDefault = lintModel(idx).filter((d) => d.rule === "conflicting-global-modifier");
  expect(byDefault).toHaveLength(1);
  expect(byDefault[0].severity).toBe("warning");

  expect(
    lintModel(idx, resolveRuleSeverities({ "conflicting-global-modifier": "off" })).filter(
      (d) => d.rule === "conflicting-global-modifier",
    ),
  ).toHaveLength(0);

  const errored = lintModel(
    idx,
    resolveRuleSeverities({ "conflicting-global-modifier": "error" }),
  ).filter((d) => d.rule === "conflicting-global-modifier");
  expect(errored).toHaveLength(1);
  expect(errored[0].severity).toBe("error");
});

test("hover and definition resolve a modifier to its docs and its rule location", () => {
  const hover = hoverForClass("button", "-color-secondary", index);
  expect(hover?.contents).toContain("A lower-emphasis action.");

  const def = definitionForClass("button", "-color-secondary", index);
  expect(def?.file).toBe("components.css");
  expect(def?.span.start.line).toBe(9); // the .button.-color-secondary rule
});

test("var(--…) completions include declared custom properties", () => {
  const props = completeCustomProperties(index).map((c) => c.label);
  expect(props).toContain("--chip-bg");
});

test("rule severities: unknown-modifier defaults to warn (BEM), and is off/error configurable", () => {
  const bem = createIndex(
    `/**\n * @component card\n * @summary A surface.\n */\n.card { color: red; }\n.card--featured { color: blue; }`,
  );
  const usage = [{ base: "card", tokens: ["card", "card--danger"], token: "card--danger" }];

  // Default: the undocumented BEM modifier warns.
  const def = checkClassUsage(usage, bem);
  expect(def.find((d) => d.rule === "unknown-modifier")?.severity).toBe("warning");

  // off → silenced entirely.
  expect(checkClassUsage(usage, bem, resolveRuleSeverities({ "unknown-modifier": "off" }))).toEqual(
    [],
  );

  // error → upgraded.
  const errored = checkClassUsage(
    usage,
    bem,
    resolveRuleSeverities({ "unknown-modifier": "error" }),
  );
  expect(errored.find((d) => d.rule === "unknown-modifier")?.severity).toBe("error");

  // An unrelated class on an unknown base is never a candidate.
  expect(checkClassUsage([{ base: undefined, tokens: ["mt-4"], token: "mt-4" }], bem)).toEqual([]);
});

test("component hover card: full renders every present facet, compact shows counts", () => {
  const css = [
    "/**",
    " * @component button",
    " * @summary The primary action control.",
    " * @remarks a11y - Give icon-only buttons an aria-label.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @modifier button--ghost {@deprecated} {@replacement button--secondary}",
    " * @part .button__icon — A leading glyph.",
    " * @property --button-radius — The corner radius.",
    " * @example -",
    " * ```html",
    ' * <button class="button">Save</button>',
    " * ```",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button--ghost {}",
    ".button__icon {}",
    '@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }',
  ].join("\n");
  const idx = createIndex(css); // BEM default
  const full = hoverForClass("button", "button", idx, "full")?.contents ?? "";
  // Markdown structure with codicons; names get symbol-category colour spans, descriptions stay prose.
  expect(full).toContain(
    '$(symbol-class) <code style="color:var(--vscode-symbolIcon-classForeground);">.button</code>',
  );
  expect(full).toContain("**$(symbol-property) Modifiers**");
  expect(full).toContain(
    '- <code style="color:var(--vscode-symbolIcon-fieldForeground);">.button--secondary</code> — A lower-emphasis action.',
  );
  expect(full).toContain("**$(symbol-field) Parts**");
  // The `<length>` syntax links out to its MDN reference page.
  expect(full).toContain(
    '- <code style="color:var(--vscode-symbolIcon-variableForeground);">--button-radius</code>: [`<length>`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) (initial `4px`) — The corner radius.',
  );
  // Accessibility renders; a deprecated modifier gets the themed HTML accent.
  expect(full).toContain("Give icon-only buttons an aria-label.");
  expect(full).toContain(
    '<span style="color:var(--vscode-editorWarning-foreground);">deprecated</span>',
  );
  // Only genuine code is fenced — the @example, language-sniffed to html.
  expect(full).toContain("**$(book) Example**");
  expect(full).toContain('```html\n<button class="button">Save</button>\n```');

  const compact = hoverForClass("button", "button", idx, "compact")?.contents ?? "";
  expect(compact).not.toContain("Modifiers**");
  expect(compact).toContain("2 modifiers");
});

test("portable component hovers retain sections and examples without VS Code markup", () => {
  const idx = createIndex(`
/** @component button
 * @summary Click to submit.
 * @modifier button--quiet — A quieter action.
 * @example -
 * \`\`\`html
 * <button class="button">Save</button>
 * \`\`\`
 */
.button {}
.button--quiet {}
`);
  const card = hoverForClass(
    "button",
    "button",
    idx,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
  )?.contents;
  expect(card).toContain("`.button`");
  expect(card).toContain("**Modifiers**");
  expect(card).toContain("`.button--quiet`");
  expect(card).toContain('```html\n<button class="button">Save</button>\n```');
  expect(card).not.toContain("$(");
  expect(card).not.toContain("--vscode-");
});

test("hover custom detail: per-section on/off/auto", () => {
  const css = [
    "/**",
    " * @component button",
    " * @summary The primary action control.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @part .button__icon — A leading glyph.",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button__icon {}",
  ].join("\n");
  const idx = createIndex(css);
  const custom =
    hoverForClass("button", "button", idx, "custom", {
      modifiers: "off", // hidden even though it has content
      see: "on", // forced on even though it's empty → placeholder
    })?.contents ?? "";
  expect(custom).not.toContain("Modifiers**"); // off
  expect(custom).toContain("**$(symbol-field) Parts**"); // auto (default) + has content
  expect(custom).toContain("**$(references) See also**\n_—_"); // on + empty → placeholder
});

test("hover sectionOrder: reorders sections and drops unlisted ones", () => {
  const css = [
    "/**",
    " * @component button",
    " * @summary The primary action control.",
    " * @remarks a11y - Give icon-only buttons an aria-label.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @part .button__icon — A leading glyph.",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button__icon {}",
  ].join("\n");
  const idx = createIndex(css);
  const contents =
    hoverForClass("button", "button", idx, "full", undefined, ["parts", "modifiers"])?.contents ??
    "";
  // Parts renders before Modifiers (reversed from the default), and unlisted sections are dropped.
  expect(contents.indexOf("**$(symbol-field) Parts**")).toBeLessThan(
    contents.indexOf("**$(symbol-property) Modifiers**"),
  );
  expect(contents).not.toContain("$(accessibility)"); // accessibility not in the order → dropped
  // The fixed header still leads.
  expect(contents.startsWith("$(symbol-class)")).toBe(true);
});

test("lintModel flags @ref values that have no matching annotation legend row", () => {
  const css = [
    "/**",
    " * @component card",
    " * @summary A card.",
    " * @annotation 1 - Keep focus ring.",
    " * @ref 2",
    " */",
    ".card {}",
  ].join("\n");
  const cardIndex = createIndex(css);
  cardIndex.entries[0].refs.push({ ref: "named" });
  const diagnostics = lintModel(cardIndex).filter((d) => d.rule === "unknown-annotation-ref");
  expect(diagnostics.map((d) => d.message)).toEqual([
    '@ref 2 has no matching annotation legend entry in "card".',
    '@ref named has no matching annotation legend entry in "card".',
  ]);
});

test("readonly/frozen and sealed checks use declaration values and ruleOptions", () => {
  const css = [
    "/**",
    " * @component card",
    " * @summary A card.",
    " * @readonly",
    " * @sealed",
    " */",
    ".card { color: red; padding: unset; margin: inherit; }",
    ".card { color: blue; }",
  ].join("\n");
  const base = lintModel(createIndex(css));
  expect(base.map((d) => d.rule)).toContain("readonly-redefinition");
  expect(base.map((d) => d.rule)).toContain("sealed-reset-value");

  // With allowInherit + compat mode, `inherit` no longer flags and compat limits reset checks.
  const compat = lintModel(createIndex(css), undefined, undefined, undefined, undefined, {
    values: { allowInherit: true },
    sealed: { mode: "compat" },
  });
  expect(compat.some((d) => d.rule === "sealed-reset-value" && d.message.includes("inherit"))).toBe(
    false,
  );
});
