import { expect, test } from "vite-plus/test";

import { applyDirectives, highlightDirectives, parseDirectives } from "../src/directives.ts";
import type { Diagnostic } from "../src/types.ts";

function diagnostic(rule: string, line?: number): Diagnostic {
  return {
    aspect: "test",
    rule,
    message: rule,
    severity: "warning",
    ...(line === undefined
      ? {}
      : { span: { start: { line, column: 1 }, end: { line, column: 2 } } }),
  };
}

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

test("combines global suppression with per-rule enables, disables, and reset", () => {
  const source = [
    "/* cssdoc-disable */",
    ".a {}",
    "/* cssdoc-enable alpha */",
    ".b {}",
    "/* cssdoc-disable alpha */",
    ".c {}",
    "/* cssdoc-enable */",
    ".d {}",
    "/* cssdoc-disable beta */",
    ".e {}",
    "/* cssdoc-enable beta */",
    ".f {}",
  ].join("\n");
  const diagnostics = [
    diagnostic("alpha", 2),
    diagnostic("alpha", 4),
    diagnostic("beta", 4),
    diagnostic("alpha", 6),
    diagnostic("alpha", 8),
    diagnostic("beta", 10),
    diagnostic("beta", 12),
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
    "/* cssdoc-expect-error alpha */",
    ".a {}",
    "/* cssdoc-enable cssdoc-directive */",
    "/* cssdoc-expect-error alpha */",
    ".b {}",
    "/* cssdoc-expect-error beta */",
    ".c {}",
    "/* cssdoc-disable-next-line gamma */",
    ".d {}",
    ".e {} /* cssdoc-disable-line delta */",
  ].join("\n");
  const diagnostics = [diagnostic("beta", 8), diagnostic("gamma", 10), diagnostic("delta", 11)];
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
    "/* cssdoc-expect-error alpha */",
    ".a {}",
  ].join("\n");
  expect(applyDirectives([], source)).toEqual([]);
});
