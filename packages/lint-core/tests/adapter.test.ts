import type { Diagnostic } from "@cssdoc/providers";
import { beforeEach, expect, test, vi } from "vite-plus/test";

import { lintCssDocs } from "../src/index.ts";

const provider = vi.hoisted(() => ({ diagnostics: [] as Diagnostic[] }));

vi.mock(import("@cssdoc/providers"), async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, lintModel: () => provider.diagnostics };
});

beforeEach(() => {
  provider.diagnostics = [];
});

test("preserves a provider diagnostic without a record or source span", () => {
  provider.diagnostics = [
    {
      aspect: "custom-property",
      rule: "invalid-default-value",
      message: "Invalid.",
      severity: "warning",
    },
  ];

  expect(lintCssDocs("")).toEqual([
    {
      rule: "invalid-default-value",
      message: "Invalid.",
      record: "",
      line: 1,
      span: undefined,
      severity: "warning",
      fix: undefined,
    },
  ]);
});

test("rejects a consumer-only provider rule at the author-side adapter boundary", () => {
  provider.diagnostics = [
    { aspect: "state", rule: "unknown-state", message: "Unknown.", severity: "warning" },
  ];

  expect(() => lintCssDocs("")).toThrow("Unexpected author-side rule: unknown-state");
});
