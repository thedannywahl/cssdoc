import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import * as ts from "typescript-checker";
import { expect, test } from "vite-plus/test";

import { checkerInterpolations } from "../src/server/checker-interpolations.ts";

test("resolves finite props-function return types without inventing broad or nested values", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-"));
  const path = join(directory, "fixture.ts");
  const source = [
    "declare const styled: { div: <T>(parts: TemplateStringsArray, ...values: ((p: T) => unknown)[]) => unknown };",
    "/** @component card */",
    "const sheet = styled.div<{ size: 'sm' | 'lg'; tone: string }>`",
    "  .card {} .card--${p => p.size} {}",
    "  .card--${p => 'fixed' as const} {}",
    "  .card--${(p => p.size)} {}",
    "  .card--${p => p.tone} {}",
    "  .card--${p => `nested${() => 'wrong' as const}`} {}",
    "  .card--${1 + 1} {}",
    `  .card--\${(p: { choice: ${Array.from({ length: 257 }, (_, i) => `'v${i}'`).join(" | ")} }) => p.choice} {}`,
    "`;",
  ].join("\n");
  try {
    writeFileSync(path, source);
    const program = ts.createProgram([path], { strict: true, noEmit: true });
    const projection = projectCssWithInterpolations(source, {
      ...createBabelEmbeddedOptions(path),
      host: "js",
    });
    const resolutions = checkerInterpolations(ts, program, path, source, projection);

    expect(
      resolutions.map((range) => ({
        expression: source.slice(range.start, range.end),
        kind: range.kind,
        ...("values" in range ? { values: [...range.values].sort() } : {}),
        ...("value" in range ? { value: range.value } : {}),
      })),
    ).toEqual([
      { expression: "${p => p.size}", kind: "literals", values: ["lg", "sm"] },
      { expression: "${p => 'fixed' as const}", kind: "literal", value: "fixed" },
      { expression: "${(p => p.size)}", kind: "literals", values: ["lg", "sm"] },
    ]);
    expect(checkerInterpolations(ts, program, path, `${source}\n`, projection)).toEqual([]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
