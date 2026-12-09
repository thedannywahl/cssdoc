import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  localCaptureMaps,
  localCaptureNames,
  validateSharedCaptureAssertions,
} from "../../../scripts/generation/regex-local.mts";
import { syncRegex } from "../../../scripts/generation/sync-regex.mts";
import { PATTERN_DEFINITIONS } from "../src/definitions/patterns.ts";

test("local discovery unwraps assertions and satisfies without executing consumer modules", () => {
  const source = `
import type {NamedRegExp} from "@cssdoc/regex";
import type {CaptureNames} from "./generated/regex-capture-names.ts";
throw new Error("must not execute");
const FIRST = /(?<outer>(?<optional>a)?)/u as NamedRegExp<CaptureNames["consumer.FIRST"]>;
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
  const sync = (check: boolean) =>
    syncRegex(check, target, PATTERN_DEFINITIONS, root, (text) => text);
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
});

test("a local parse error fails before any shared or local output is overwritten", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-local-regex-"));
  const directory = join(root, "packages/consumer/src");
  const target = join(root, "shared.ts");
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(target, "sentinel");
    writeFileSync(join(directory, "valid.ts"), "const TOKEN = /(?<name>a)/;");
    writeFileSync(join(directory, "invalid.ts"), "const TOKEN = ;");

    expect(() => syncRegex(false, target, PATTERN_DEFINITIONS, root, (source) => source)).toThrow(
      "invalid.ts",
    );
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

test("nested script discovery keeps domain keys and excludes fixtures and generated files", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-script-regex-"));
  try {
    for (const domain of ["generation", "editor"]) {
      const directory = join(root, "scripts", domain);
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, "sync.mts"), "const TOKEN = /(?<value>a)/;");
    }
    for (const excluded of ["fixtures/input.mts", "generated/output.ts", "sync.test.mts"]) {
      const path = join(root, "scripts", excluded);
      mkdirSync(join(path, ".."), { recursive: true });
      writeFileSync(path, "const INVALID = ;");
    }

    expect(
      localCaptureMaps(root).get(join(root, "scripts/generated/regex-capture-names.ts")),
    ).toEqual({
      "editor/sync.TOKEN": ["value"],
      "generation/sync.TOKEN": ["value"],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("local capture assertions must reference the declaration's own key", () => {
  const local = `
import type {NamedRegExp as Native} from "@cssdoc/regex";
import type {CaptureNames as Local} from "./generated/regex-capture-names.ts";
const NUMBER = /(?<number>\\d+)/ as Native<Local["consumer.NUMBER"]>;
`;

  expect(localCaptureNames(local, "consumer.ts")).toEqual({ NUMBER: ["number"] });
  expect(() =>
    localCaptureNames(
      local.replace(
        "./generated/regex-capture-names.ts",
        "../other/generated/regex-capture-names.ts",
      ),
      "consumer.ts",
      { target: "generated/regex-capture-names.ts" },
    ),
  ).toThrow("capture assertion must use its own generated key");
  expect(() =>
    localCaptureNames(local.replace("consumer.NUMBER", "consumer.OTHER"), "consumer.ts"),
  ).toThrow('own generated key "consumer.NUMBER"; actual key "consumer.OTHER"');
  expect(() =>
    localCaptureNames(local.replace('Local["consumer.NUMBER"]', "string"), "consumer.ts"),
  ).toThrow("capture assertion must use its own generated key");
  expect(
    localCaptureNames(
      local.replace("NamedRegExp as Native", '"NamedRegExp" as Native'),
      "consumer.ts",
    ),
  ).toEqual({ NUMBER: ["number"] });

  const namespace = `
import type * as Types from "@cssdoc/regex";
import type * as Fields from "./generated/regex-capture-names.ts";
const NUMBER = /(?<number>\\d+)/ as (Types.NamedRegExp<Fields.CaptureNames["consumer.OTHER"]> & RegExp);
`;

  expect(() => localCaptureNames(namespace, "consumer.ts")).toThrow(
    'own generated key "consumer.NUMBER"',
  );
});

test("shared and JSDoc capture assertions use the correct generated keys", () => {
  const shared = `
import type {NamedRegExp} from "../types.ts";
import type {CaptureNames} from "../generated/capture-names.ts";
const NUMBER = /(?<number>\\d+)/ as NamedRegExp<CaptureNames["CSSDOC_PART_NAME"]>;
`;

  expect(() => localCaptureNames(shared, "tier.ts", { shared: true })).toThrow(
    'own generated key "NUMBER"; actual key "CSSDOC_PART_NAME"',
  );

  const correct = shared.replace("CSSDOC_PART_NAME", "NUMBER");

  expect(
    localCaptureNames(
      correct.replace(
        'as NamedRegExp<CaptureNames["NUMBER"]>',
        'as (NamedRegExp<CaptureNames["NUMBER"]> | RegExp)',
      ),
      "tier.ts",
      { shared: true },
    ),
  ).toEqual({ NUMBER: ["number"] });
  expect(() =>
    localCaptureNames(correct, "tier.ts", {
      shared: true,
      registry: { NUMBER: { regex: /(?<name>a)/ } },
    }),
  ).toThrow("NUMBER does not match its shared registry entry");
  expect(
    localCaptureNames(correct, "tier.ts", {
      shared: true,
      registry: { NUMBER: { regex: /(?<number>\d+)/ } },
    }),
  ).toEqual({ NUMBER: ["number"] });

  const js = `const NUMBER = /** @type {import("../types.ts").NamedRegExp<import("./generated/regex-capture-names.ts").CaptureNames["consumer.OTHER"]>} */ (/(?<number>\\d+)/);`;

  expect(() => localCaptureNames(js, "consumer.mjs")).toThrow(
    'own generated key "consumer.NUMBER"',
  );
  expect(
    localCaptureNames(js.replace("consumer.OTHER", "consumer.NUMBER"), "consumer.mjs"),
  ).toEqual({ NUMBER: ["number"] });
  expect(() =>
    localCaptureNames(
      String.raw`const NUMBER = /** @type {NamedRegExp<} */ (/(?<number>\d+)/);`,
      "consumer.mjs",
    ),
  ).toThrow("invalid JSDoc capture assertion");
  expect(() =>
    localCaptureNames(correct, "tier.ts", { shared: true, registry: { NUMBER: {} } }),
  ).toThrow("NUMBER does not match its shared registry entry");
});

test("shared registry validation checks tier files against generated contracts", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-shared-regex-"));
  const directory = join(root, "packages/regex/src/definitions");
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      join(directory, "tier-test.ts"),
      `import type { NamedRegExp } from "../types.ts";
import type { CaptureNames } from "../generated/capture-names.ts";
const NUMBER = /(?<number>\\d+)/u as NamedRegExp<CaptureNames["NUMBER"]>;`,
    );
    const registry = { NUMBER: { regex: /(?<number>\d+)/u } };

    expect(() => validateSharedCaptureAssertions(root, registry)).not.toThrow();
    expect(() => validateSharedCaptureAssertions(root, {})).toThrow(
      "NUMBER does not match its shared registry entry",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
