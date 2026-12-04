import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { afterEach, expect, test } from "vite-plus/test";

import { fileLineLint, readFileLinePolicy } from "./file-line-policy.mts";

const temporary = [];

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture(config) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-file-lines-"));
  temporary.push(dir);
  const path = join(dir, ".fallowrc.jsonc");
  writeFileSync(path, JSON.stringify(config));
  return { dir, path };
}

test("derives ordered lint rules and rejects malformed file-length policy", () => {
  const config = {
    health: {
      maxFileLines: 800,
      thresholdOverrides: [
        { files: ["**/tests/**"], maxFileLines: 1500, reason: "Tests" },
        { files: ["**/generated/**"], maxFileLines: 0, reason: "Generated" },
      ],
    },
    rules: { "complexity-file-lines": "warn" },
  };
  const { path } = fixture(config);
  const policy = readFileLinePolicy(pathToFileURL(path));
  const lint = fileLineLint(policy);

  expect(lint.rule).toEqual(["warn", { max: 800, skipBlankLines: false, skipComments: false }]);
  expect(lint.overrides).toEqual([
    {
      files: ["**/tests/**"],
      rules: {
        "max-lines": ["warn", { max: 1500, skipBlankLines: false, skipComments: false }],
      },
    },
    { files: ["**/generated/**"], rules: { "max-lines": "off" } },
  ]);

  config.health.thresholdOverrides[0].reason = "";
  writeFileSync(path, JSON.stringify(config));

  expect(() => readFileLinePolicy(pathToFileURL(path))).toThrow("requires files, a reason");
});

test("Fallow uses the last matching file threshold", () => {
  const config = {
    entry: ["index.ts"],
    health: {
      maxFileLines: 5,
      thresholdOverrides: [
        { files: ["**/*.ts"], maxFileLines: 10, reason: "General" },
        { files: ["index.ts"], maxFileLines: 30, reason: "Specific" },
      ],
    },
    rules: { "complexity-file-lines": "warn" },
  };
  const { dir, path } = fixture(config);
  writeFileSync(join(dir, "package.json"), '{"name":"file-line-fixture","private":true}');
  writeFileSync(join(dir, "index.ts"), `${"// line\n".repeat(20)}export const value = 1;\n`);
  const run = () =>
    spawnSync(
      resolve("node_modules/.bin/fallow"),
      ["health", "--complexity", "--report-only", "--format", "json", "--quiet", "--no-cache"],
      { cwd: dir, encoding: "utf8" },
    );
  const relaxed = run();

  expect(relaxed.status).toBe(0);
  expect(
    JSON.parse(relaxed.stdout).findings.some((finding) => finding.exceeded === "file_lines"),
  ).toBe(false);

  config.health.thresholdOverrides.reverse();
  writeFileSync(path, JSON.stringify(config));
  const strict = run();

  expect(strict.status).toBe(0);
  expect(JSON.parse(strict.stdout).findings).toContainEqual(
    expect.objectContaining({ path: "index.ts", exceeded: "file_lines", line_count: 21 }),
  );
});
