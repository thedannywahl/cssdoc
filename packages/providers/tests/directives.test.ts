import { expect, test } from "vite-plus/test";

import { applyDirectives, highlightDirectives, parseDirectives } from "../src/directives.ts";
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

test("legacy directive aliases preserve the exact scope of generic 1.0 rules", () => {
  const source = ["/* cssdoc-disable-next-line undocumented-part */", ".card {}"].join("\n");
  const part = diagnostic("undocumented-surface", 2, "part");
  const modifier = diagnostic("undocumented-surface", 2, "modifier");
  expect(applyDirectives([part, modifier], source)).toEqual([modifier]);
});

test("legacy renamed-rule directives suppress only their replacement diagnostic", () => {
  const source = ["/* cssdoc-disable-next-line private-member-orphaned */", ".tabs {}"].join("\n");
  const violation = diagnostic("restricted-member-outside-structure", 2);
  expect(applyDirectives([violation], source)).toEqual([]);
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

test("legacy structure directive aliases stay scoped to structure references", () => {
  const source = [
    "/* cssdoc-disable-next-line structure-unknown-record */",
    ".shell {}",
    "/* cssdoc-disable-next-line structure-ambiguous-record */",
    ".other {}",
  ].join("\n");
  const diagnostics = [
    diagnostic("reference-not-found", 2, "structure"),
    diagnostic("reference-not-found", 2, "memberOf"),
    diagnostic("ambiguous-reference", 4, "structure"),
    diagnostic("ambiguous-reference", 4, "member"),
  ];
  expect(applyDirectives(diagnostics, source)).toEqual([diagnostics[1], diagnostics[3]]);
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
    "/* cssdoc-disable name-not-in-css */",
    ".e {}",
    "/* cssdoc-enable name-not-in-css */",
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
    "/* cssdoc-expect-error name-not-in-css */",
    ".c {}",
    "/* cssdoc-disable-next-line undocumented-part */",
    ".d {}",
    ".e {} /* cssdoc-disable-line undocumented-modifier */",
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
