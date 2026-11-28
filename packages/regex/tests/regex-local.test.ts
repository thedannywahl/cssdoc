import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { localCaptureMaps, localCaptureNames } from "../../../scripts/regex-local.ts";
import { syncRegex } from "../../../scripts/sync-regex.ts";
import { PATTERN_DEFINITIONS } from "../src/definitions/patterns.ts";

test("local discovery unwraps assertions and satisfies without executing consumer modules", () => {
  const source = `
throw new Error("must not execute");
const FIRST = /(?<outer>(?<optional>a)?)/u as NamedRegExp<CaptureNames["FIRST"]>;
const SECOND = /(?<renamed>b)/ satisfies RegExp;
const JAVASCRIPT = /** @type {RegExp} */ (/(?<local>c)/);
const BOOLEAN = /a/;
`;
  expect(localCaptureNames(source, "consumer.ts")).toEqual({
    FIRST: ["optional", "outer"],
    SECOND: ["renamed"],
    JAVASCRIPT: ["local"],
  });
  expect(localCaptureNames(source.replace("renamed", "updated"), "consumer.ts").SECOND).toEqual([
    "updated",
  ]);
  expect(() => localCaptureNames("const BAD = ;", "broken.ts")).toThrow("broken.ts");
  expect(() =>
    localCaptureNames("const A=/(?<x>a)/; function f(){const A=/(?<y>b)/;}", "duplicate.ts"),
  ).toThrow("duplicate local regex binding A");
});

test("untracked local sources produce deterministic maps and stale or orphan maps fail checks", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-local-regex-"));
  const directory = join(root, "packages/consumer/src");
  const source = join(directory, "local.ts");
  const target = join(root, "shared.ts");
  const local = join(directory, "generated/regex-capture-names.ts");
  const sync = (check: boolean) => syncRegex(check, target, PATTERN_DEFINITIONS, root);
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(source, 'throw new Error("not executed"); const TOKEN = /(?<value>a)?/u;');
    expect(() => sync(true)).toThrow("missing or stale");
    expect(existsSync(local)).toBe(false);
    sync(false);
    const first = readFileSync(local, "utf8");
    expect(first).toContain('"local.TOKEN": "value";');
    sync(false);
    expect(readFileSync(local, "utf8")).toBe(first);
    sync(true);
    writeFileSync(source, "const TOKEN = /(?<updated>a)?/u;");
    expect(() => sync(true)).toThrow("missing or stale");
    expect(readFileSync(local, "utf8")).toBe(first);
    sync(false);
    expect(readFileSync(local, "utf8")).toContain('"local.TOKEN": "updated";');
    writeFileSync(source, "const TOKEN = /a/u;");
    expect(() => sync(true)).toThrow("Orphan regex capture map");
    sync(false);
    expect(existsSync(local)).toBe(false);
    sync(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 10_000);

test("a local parse error fails before any shared or local output is overwritten", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-local-regex-"));
  const directory = join(root, "packages/consumer/src");
  const target = join(root, "shared.ts");
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(target, "sentinel");
    writeFileSync(join(directory, "valid.ts"), "const TOKEN = /(?<name>a)/;");
    writeFileSync(join(directory, "invalid.ts"), "const TOKEN = ;");
    expect(() => syncRegex(false, target, PATTERN_DEFINITIONS, root)).toThrow("invalid.ts");
    expect(readFileSync(target, "utf8")).toBe("sentinel");
    expect(existsSync(join(directory, "generated/regex-capture-names.ts"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("module-stem collisions reject ambiguous local contracts", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-local-regex-"));
  const directory = join(root, "packages/consumer/src");
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "local.ts"), "const TOKEN = /(?<name>a)/;");
    writeFileSync(join(directory, "local.mts"), "const TOKEN = /(?<other>b)/;");
    expect(() => localCaptureMaps(root)).toThrow("duplicate local regex key local.TOKEN");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
