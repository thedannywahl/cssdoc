import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core/lite";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  applyDirectives,
  completeDirectiveTags,
  highlightDirectives,
  parseDirectives,
} from "../src/directives.ts";
import { lintModel } from "../src/index.ts";
import type { Diagnostic } from "../src/types.ts";

function diagnostic(rule: string, line?: number, tag?: string): Diagnostic {
  return {
    aspect: "test",
    rule,
    message: rule,
    severity: "warning",
    ...(tag === undefined ? {} : { tag }),
    ...(line === undefined
      ? {}
      : { span: { start: { line, column: 1 }, end: { line, column: 2 } } }),
  };
}

test("scoped directives preserve the exact scope of generic 1.0 rules", () => {
  const source = ["/* cssdoc-disable-next-line undocumented-surface(part) */", ".card {}"].join(
    "\n",
  );
  const part = diagnostic("undocumented-surface", 2, "part");
  const modifier = diagnostic("undocumented-surface", 2, "modifier");

  expect(applyDirectives([part, modifier], source)).toEqual([modifier]);
});

test("scoped invalid-subject suppression retains diagnostics for other authored tags", () => {
  const source = `/* cssdoc-disable invalid-surface-subject(property) */
/** @component card - Card.
 * @property -- - Invalid property.
 * @element ??? - Invalid element.
 */
.card {}`;
  const violations = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "invalid-surface-subject",
  );

  expect(violations.map(({ tag }) => tag)).toEqual(["element", "property"]);
  expect(applyDirectives(violations, source).map(({ tag }) => tag)).toEqual(["element"]);
});

test("relationship-conflict suppression applies only to its selected tag", () => {
  const source = `/* cssdoc-disable relationship-conflict(modifier) */
/** @component card - Card.
 * @modifier .card--same {@alias .card--same} - Same.
 */
.card {}
.card--same {}`;
  const violations = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "relationship-conflict",
  );

  expect(violations).toHaveLength(1);
  expect(violations[0].tag).toBe("modifier");
  expect(applyDirectives(violations, source)).toEqual([]);
});

test.each([
  ["conflicting-annotation-definition", "annotation"],
  ["conflicting-token-description", "token"],
  ["property-descriptor-conflict", "property"],
  ["modifier-guidance-mismatch", "remarks"],
  ["public-ref-to-private-annotation", "ref"],
  ["record-deprecation-requires-replacement", "deprecated"],
  ["inheritance-cycle", "extends"],
  ["structure-unknown-selector", "structure"],
] as const)("%s accepts its authored tag scope", (rule, tag) => {
  const source = `/* cssdoc-disable-next-line ${rule}(${tag}) */\n.card {}`;

  expect(applyDirectives([diagnostic(rule, 2, tag)], source)).toEqual([]);
  expect(
    completeDirectiveTags(
      `/* cssdoc-disable ${rule}(`,
      `/* cssdoc-disable ${rule}(`.length,
      new CssDocConfiguration(),
    )?.tags,
  ).toEqual([tag]);
});

test.each(["missing-membership-reciprocity", "restricted-member-outside-structure"] as const)(
  "%s accepts both membership tag scopes",
  (rule) => {
    const source = `/* cssdoc-disable-next-line ${rule}(member, memberOf) */\n.card {}`;

    expect(
      applyDirectives([diagnostic(rule, 2, "member"), diagnostic(rule, 2, "memberOf")], source),
    ).toEqual([]);
  },
);

test("legacy rule names require migration rather than suppressing diagnostics", () => {
  const source = ["/* cssdoc-disable-next-line private-member-orphaned */", ".tabs {}"].join("\n");
  const violation = diagnostic("restricted-member-outside-structure", 2);

  expect(applyDirectives([violation], source)).toEqual([
    violation,
    expect.objectContaining({
      rule: "cssdoc-directive",
      message: 'Unknown cssdoc rule "private-member-orphaned" in directive.',
    }),
  ]);
});

test("suggests the supported separator for ESLint-style directive reasons", () => {
  const source = "/* cssdoc-disable missing-summary -- generated */";
  const result = applyDirectives([], source);

  expect(result.map(({ message }) => message)).toEqual([
    'Use " - " to introduce a directive reason, not "--".',
  ]);
  expect(result[0].span).toEqual({
    start: { line: 1, column: 35 },
    end: { line: 1, column: 37 },
  });
});

test("an invalid reason separator never turns an empty rule list into global suppression", () => {
  const source = "/* cssdoc-disable-next-line -- generated */\n.card {}";
  const violation = diagnostic("missing-summary", 2);

  expect(applyDirectives([violation], source)).toEqual([
    violation,
    expect.objectContaining({
      rule: "cssdoc-directive",
      message: 'Use " - " to introduce a directive reason, not "--".',
    }),
  ]);
});

test("an invalid reason separator preserves the preceding rule scope", () => {
  const source = "/* cssdoc-disable-next-line missing-summary -- generated source */\n.card {}";
  const unrelated = diagnostic("undocumented-surface", 2, "part");
  const result = applyDirectives([diagnostic("missing-summary", 2), unrelated], source);

  expect(result).toEqual([unrelated, expect.objectContaining({ rule: "cssdoc-directive" })]);
});

test.each([
  {
    name: "structure directive scopes stay scoped to structure references",
    source: [
      "/* cssdoc-disable-next-line reference-not-found(structure) */",
      ".shell {}",
      "/* cssdoc-disable-next-line ambiguous-reference(structure) */",
      ".other {}",
    ],
    diagnostics: [
      diagnostic("reference-not-found", 2, "structure"),
      diagnostic("reference-not-found", 2, "memberOf"),
      diagnostic("ambiguous-reference", 4, "structure"),
      diagnostic("ambiguous-reference", 4, "member"),
    ],
    retained: [1, 3],
  },
  {
    name: "scoped enables and disables apply in source order without affecting other tags",
    source: [
      "/* cssdoc-disable undocumented-surface */",
      "/* cssdoc-enable undocumented-surface(modifier) */",
      ".a {}",
      "/* cssdoc-disable undocumented-surface(modifier) */",
      ".b {}",
      "/* cssdoc-enable */",
      ".c {}",
    ],
    diagnostics: [
      diagnostic("undocumented-surface", 3, "modifier"),
      diagnostic("undocumented-surface", 3, "part"),
      diagnostic("undocumented-surface", 5, "modifier"),
      diagnostic("undocumented-surface", 7, "part"),
    ],
    retained: [0, 3],
  },
])("$name", ({ source, diagnostics, retained }) => {
  const expected = retained.map((index) => diagnostics[index]);

  expect(applyDirectives(diagnostics, source.join("\n"))).toEqual(expected);
});

test("parses and highlights only comment directives, excluding their reasons", () => {
  const source = [
    '.x { content: "/* cssdoc-disable fake */"; }',
    "/* cssdoc-disable a, b - generated source */",
    "/* cssdoc-enable */",
  ].join("\n");

  expect(parseDirectives(source)).toEqual([
    { kind: "disable", rules: ["a", "b"], reason: "generated source", startLine: 2, endLine: 2 },
    { kind: "enable", rules: null, reason: undefined, startLine: 3, endLine: 3 },
  ]);
  expect(
    highlightDirectives(source).map(({ start, end, role }) => ({
      role,
      text: source.slice(start, end),
    })),
  ).toEqual([
    { role: "directive", text: "cssdoc-disable" },
    { role: "directiveRule", text: "a" },
    { role: "directiveRule", text: "b" },
    { role: "directive", text: "cssdoc-enable" },
  ]);
});

test("directives accept asterisks in reasons without consuming following comments", () => {
  const source = [
    "/* cssdoc-disable-next-line missing-summary - generated * content **/ ",
    ".card {}",
    "/* cssdoc-enable */",
  ].join("\n");

  expect(parseDirectives(source)).toMatchObject([
    { kind: "disable-next-line", rules: ["missing-summary"], reason: "generated * content *" },
    { kind: "enable", rules: null },
  ]);
  expect(applyDirectives([diagnostic("missing-summary", 2)], source)).toEqual([]);
});

test("keeps parenthesized rule scopes together when splitting directive entries", () => {
  const source =
    "/* cssdoc-disable undocumented-surface(modifier, part), missing-summary - explanation */";

  expect(parseDirectives(source)[0].rules).toEqual([
    "undocumented-surface(modifier, part)",
    "missing-summary",
  ]);
  expect(
    highlightDirectives(source)
      .filter(({ role }) => role === "directiveRule")
      .map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["undocumented-surface(modifier, part)", "missing-summary"]);
});

test("scoped directives match rule and canonical tag, including aliases", () => {
  const source = [
    "/* cssdoc-disable-next-line undocumented-surface(@modifier, @part) */",
    ".card {}",
    "/* cssdoc-disable-next-line empty-prose(@name) */",
    ".button {}",
  ].join("\n");
  const kept = diagnostic("undocumented-surface", 2, "csspart");
  const untagged = diagnostic("empty-prose", 4);

  expect(
    applyDirectives(
      [
        diagnostic("undocumented-surface", 2, "modifier"),
        diagnostic("undocumented-surface", 2, "part"),
        kept,
        diagnostic("empty-prose", 4, "component"),
        untagged,
      ],
      source,
    ),
  ).toEqual([kept, untagged]);
});

test("invalid tag scopes report their exact tokens without broadening suppression", () => {
  const source = [
    "/* cssdoc-disable-next-line undocumented-surface(modifier, example) */",
    ".a {}",
    "/* cssdoc-disable-next-line empty-prose(no-such-tag) */",
    ".b {}",
  ].join("\n");
  const diagnostics = [
    diagnostic("undocumented-surface", 2, "modifier"),
    diagnostic("empty-prose", 4, "component"),
  ];
  const result = applyDirectives(diagnostics, source);

  expect(result.slice(0, 2)).toEqual(diagnostics);
  expect(result.slice(2).map(({ message }) => message)).toEqual([
    'Rule "undocumented-surface" doesn\'t report for "@example".',
    'Unknown block tag "no-such-tag" in directive.',
  ]);
  expect(result[2].span).toEqual({
    start: { line: 1, column: 60 },
    end: { line: 1, column: 67 },
  });
});

test("scoped expectations require a diagnostic for the selected tag", () => {
  const source = "/* cssdoc-expect-error undocumented-surface(modifier) */\n.a {}";
  const part = diagnostic("undocumented-surface", 2, "part");

  expect(applyDirectives([part], source)).toEqual([
    part,
    expect.objectContaining({
      rule: "cssdoc-directive",
      message: "Unused cssdoc-expect-error: no cssdoc problem was reported on the following line.",
    }),
  ]);
  expect(applyDirectives([diagnostic("undocumented-surface", 2, "modifier")], source)).toEqual([]);
});

test("generic scoped rules accept configured custom block tags", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "@fixture", syntaxKind: "block" }),
  );
  const source = "/* cssdoc-disable-next-line empty-prose(fixture) */\n.a {}";

  expect(
    applyDirectives([diagnostic("empty-prose", 2, "fixture")], source, "warn", configuration),
  ).toEqual([]);
});

test("directive tag completion is limited to CSS comment scopes and applicable canonical tags", () => {
  const config = new CssDocConfiguration();
  const source = "/* cssdoc-disable undocumented-surface(@modold) */";
  const offset = source.indexOf("old");
  const result = completeDirectiveTags(source, offset, config);

  expect(result).toMatchObject({
    start: source.indexOf("@mod"),
    end: source.indexOf(")"),
  });
  expect(result?.tags).toContain("@modifier");
  expect(result?.tags).toContain("@part");
  expect(result?.tags).not.toContain("@summary");

  const string = '.x { content: "/* cssdoc-disable empty-prose(@sum"; }';

  expect(completeDirectiveTags(string, string.indexOf('";'), config)).toBeUndefined();

  const reason = "/* cssdoc-disable - undocumented-surface(@";

  expect(completeDirectiveTags(reason, reason.length, config)).toBeUndefined();

  const second = "/* cssdoc-disable undocumented-surface(modifier, ";

  expect(completeDirectiveTags(second, second.length, config)?.tags).toContain("part");

  config.setSupportForTag(config.tryGetTagDefinition("part")!, false);

  expect(completeDirectiveTags(source, offset, config)?.tags).not.toContain("@part");

  const unsupported = "/* cssdoc-disable missing-summary(";

  expect(completeDirectiveTags(unsupported, unsupported.length, config)).toBeUndefined();

  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  const custom = "/* cssdoc-disable empty-prose(";

  expect(completeDirectiveTags(custom, custom.length, config)?.tags).toContain("custom");
});

test("combines global suppression with per-rule enables, disables, and reset", () => {
  const source = [
    "/* cssdoc-disable */",
    ".a {}",
    "/* cssdoc-enable missing-summary */",
    ".b {}",
    "/* cssdoc-disable missing-summary */",
    ".c {}",
    "/* cssdoc-enable */",
    ".d {}",
    "/* cssdoc-disable surface-not-found(modifier, part) */",
    ".e {}",
    "/* cssdoc-enable surface-not-found(modifier, part) */",
    ".f {}",
  ].join("\n");
  const diagnostics = [
    diagnostic("missing-summary", 2),
    diagnostic("missing-summary", 4),
    diagnostic("surface-not-found", 4, "modifier"),
    diagnostic("missing-summary", 6),
    diagnostic("missing-summary", 8),
    diagnostic("surface-not-found", 10, "part"),
    diagnostic("surface-not-found", 12, "modifier"),
    diagnostic("unknown"),
  ];

  expect(applyDirectives(diagnostics, source)).toEqual([
    diagnostics[1],
    diagnostics[4],
    diagnostics[6],
    diagnostics[7],
  ]);
});

test("handles line directives and suppressed or unmatched expectations", () => {
  const source = [
    "/* cssdoc-disable cssdoc-directive */",
    "/* cssdoc-expect-error missing-summary */",
    ".a {}",
    "/* cssdoc-enable cssdoc-directive */",
    "/* cssdoc-expect-error missing-summary */",
    ".b {}",
    "/* cssdoc-expect-error surface-not-found(modifier, part) */",
    ".c {}",
    "/* cssdoc-disable-next-line undocumented-surface(part) */",
    ".d {}",
    ".e {} /* cssdoc-disable-line undocumented-surface(modifier) */",
  ].join("\n");
  const diagnostics = [
    diagnostic("surface-not-found", 8, "modifier"),
    diagnostic("undocumented-surface", 10, "part"),
    diagnostic("undocumented-surface", 11, "modifier"),
  ];

  expect(applyDirectives(diagnostics, source, "error")).toEqual([
    expect.objectContaining({
      rule: "cssdoc-directive",
      severity: "error",
      span: {
        start: { line: 5, column: 1 },
        end: { line: 5, column: 2 },
      },
    }),
  ]);
  expect(applyDirectives(diagnostics, source, "off")).toEqual([]);
  expect(applyDirectives(diagnostics, ".unrelated {}")).toBe(diagnostics);
});

test("lets a line directive suppress an unused-expectation diagnostic", () => {
  const source = [
    "/* cssdoc-disable-next-line cssdoc-directive */",
    "/* cssdoc-expect-error missing-summary */",
    ".a {}",
  ].join("\n");

  expect(applyDirectives([], source)).toEqual([]);
});

test("reports invalid directive names without broadening suppression", () => {
  const source = [
    "/* cssdoc-disable-next-line missing-summary, typo, unknown-modifier - reason */",
    ".card {}",
    "/* cssdoc-disable-next-line typo */",
    ".other {}",
    "/* cssdoc-expect-error typo */",
    ".third {}",
  ].join("\n");
  const diagnostics = [
    diagnostic("missing-summary", 2),
    diagnostic("undocumented-surface", 2, "part"),
    diagnostic("missing-summary", 4),
  ];
  const result = applyDirectives(diagnostics, source, "error");

  expect(result.slice(0, 2)).toEqual([diagnostics[1], diagnostics[2]]);
  expect(result.slice(2).map((item) => item.message)).toEqual([
    'Unknown cssdoc rule "typo" in directive.',
    'Rule "unknown-modifier" doesn\'t apply to CSS authoring directives.',
    'Unknown cssdoc rule "typo" in directive.',
    'Unknown cssdoc rule "typo" in directive.',
  ]);
  expect(result.slice(2).every((item) => item.severity === "error")).toBe(true);
  expect(result[2].span).toEqual({
    start: { line: 1, column: 46 },
    end: { line: 1, column: 50 },
  });
  expect(applyDirectives(diagnostics, source, "off")).toEqual([diagnostics[1], diagnostics[2]]);
});

test("an expectation can suppress a diagnostic for an invalid directive", () => {
  const source = "/* cssdoc-expect-error cssdoc-directive */\n/* cssdoc-disable typo */";

  expect(applyDirectives([], source)).toEqual([]);
});
