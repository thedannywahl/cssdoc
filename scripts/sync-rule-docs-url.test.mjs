import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { ruleDocsBaseUrl, syncRuleDocsUrl } from "./sync-rule-docs-url.mts";

test("pins the rule reference to stable lines and preview releases", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-rule-links-"));
  try {
    const directory = join(root, "packages/rules/src");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "docs.ts");
    writeFileSync(
      path,
      'export const RULE_DOCS_BASE_URL = "https://cssdoc.dev/next/reference/project/lint";\n',
    );
    syncRuleDocsUrl(root, "1.0.0");

    expect(readFileSync(path, "utf8")).toContain(ruleDocsBaseUrl("1.0.0"));
    expect(ruleDocsBaseUrl("1.0.0")).toBe("https://cssdoc.dev/1.0/reference/project/lint");

    syncRuleDocsUrl(root, "1.1.0-beta.1");

    expect(readFileSync(path, "utf8")).toContain("https://cssdoc.dev/next/reference/project/lint");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects a missing or duplicated base URL", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-rule-links-invalid-"));
  try {
    const directory = join(root, "packages/rules/src");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "docs.ts");
    writeFileSync(path, "export const missing = true;\n");

    expect(() => syncRuleDocsUrl(root, "1.0.0")).toThrow("Expected one");

    const declaration =
      'export const RULE_DOCS_BASE_URL = "https://cssdoc.dev/next/reference/project/lint";\n';
    writeFileSync(path, declaration + declaration);

    expect(() => syncRuleDocsUrl(root, "1.0.0")).toThrow("Expected one");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
