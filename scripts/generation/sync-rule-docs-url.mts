import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { releaseChannel } from "../release/release-version.mts";

/** Returns the lint reference URL for a release. */
export function ruleDocsBaseUrl(version: string): string {
  const release = releaseChannel(version);
  return `https://cssdoc.dev/${release.prerelease ? "next" : release.line}/reference/project/lint`;
}

/** Pins the rule reference URL to the release's documentation line. */
export function syncRuleDocsUrl(root: string, version: string): void {
  const path = join(root, "packages/rules/src/docs.ts");
  const text = readFileSync(path, "utf8");
  const prefix = 'export const RULE_DOCS_BASE_URL = "';
  const lines = text.split("\n");
  const matches = lines.flatMap((line, index) => (line.startsWith(prefix) ? [index] : []));
  if (matches.length !== 1 || !lines[matches[0]].endsWith('";')) {
    throw new Error("Expected one rule documentation base URL");
  }
  lines[matches[0]] = `${prefix}${ruleDocsBaseUrl(version)}";`;
  writeFileSync(path, lines.join("\n"));
}
