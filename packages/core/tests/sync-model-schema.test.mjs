import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import {
  modelSchemaSource as expectedModelSchemaSource,
  runModelSchemaCli,
  syncModelSchema,
} from "../../../scripts/generation/sync-model-schema.mts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const target = "packages/core/src/generated/model-schema.ts";
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("generates the committed model schema byte-for-byte", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-model-schema-"));
  try {
    syncModelSchema(directory, version);

    expect(readFileSync(join(directory, target), "utf8")).toBe(
      readFileSync(join(root, target), "utf8"),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("check mode reports drift and leaves generated files untouched", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-model-schema-check-"));
  try {
    expect(syncModelSchema(directory, version, true)).toBe(false);

    syncModelSchema(directory, version);
    writeFileSync(join(directory, target), "outdated");

    expect(syncModelSchema(directory, version, true)).toBe(false);
    expect(readFileSync(join(directory, target), "utf8")).toBe("outdated");

    syncModelSchema(directory, version);

    expect(syncModelSchema(directory, version, true)).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the model schema CLI checks the committed generated file", () => {
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/generation/sync-model-schema.mts"), "--check"],
    { encoding: "utf8" },
  );

  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
});

test("the model schema CLI doesn't require a built core package", () => {
  const hook = `
    import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
      if (specifier === "@cssdoc/core/lite") throw new Error("core build required");
      return next(specifier, context);
    } });
  `;
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      `data:text/javascript,${encodeURIComponent(hook)}`,
      join(root, "scripts/generation/sync-model-schema.mts"),
      "--check",
    ],
    { encoding: "utf8" },
  );

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
});

test("the model schema CLI reports drift and rejects an invalid root version", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-model-schema-cli-"));
  const previousExitCode = process.exitCode;
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  try {
    writeFileSync(join(directory, "package.json"), JSON.stringify({ version }));
    runModelSchemaCli(directory, ["--check"]);

    expect(process.exitCode).toBe(1);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("out of sync"));

    process.exitCode = 0;
    runModelSchemaCli(directory, []);

    expect(readFileSync(join(directory, target), "utf8")).toBe(expectedModelSchemaSource(version));

    runModelSchemaCli(directory, ["--check"]);

    expect(process.exitCode).toBe(0);

    writeFileSync(join(directory, "package.json"), "{}");

    expect(() => runModelSchemaCli(directory, ["--check"])).toThrow("Missing root package version");
  } finally {
    error.mockRestore();
    process.exitCode = previousExitCode;
    rmSync(directory, { recursive: true, force: true });
  }
});

test.each([
  [{ entry: {}, model: { definitions: {} } }, "Both model schemas must provide definition maps"],
  [{ entry: { definitions: {} }, model: {} }, "Both model schemas must provide definition maps"],
  [
    { entry: { definitions: null }, model: { definitions: {} } },
    "Both model schemas must provide definition maps",
  ],
  [
    { entry: { definitions: [] }, model: { definitions: {} } },
    "Both model schemas must provide definition maps",
  ],
  [
    { entry: { definitions: {} }, model: { definitions: {} } },
    "The generated model schemas must contain an entry dialect and entries property",
  ],
  [
    {
      entry: { $schema: "draft-07", type: "object", definitions: {} },
      model: { properties: { entries: { items: { type: "string" } } }, definitions: {} },
    },
    "The model entries schema must match the standalone entry schema",
  ],
  [
    {
      entry: { $schema: "draft-07", $ref: "#/definitions/missing", definitions: {} },
      model: { properties: { entries: { items: { type: "object" } } }, definitions: {} },
    },
    "The generated schema contains an unsupported reference",
  ],
  [
    {
      entry: {
        $schema: "draft-07",
        $ref: "#/definitions/Node",
        definitions: { Node: { properties: { child: { $ref: "#/definitions/Node" } } } },
      },
      model: {
        properties: { entries: { items: { $ref: "#/definitions/Node" } } },
        definitions: {
          Node: {
            properties: { child: { $ref: "#/definitions/Node" }, value: { type: "string" } },
          },
        },
      },
    },
    "The model entries schema must match the standalone entry schema",
  ],
])("rejects inconsistent generated model definitions", async (schemas, message) => {
  vi.resetModules();
  vi.doMock(import("../src/schema.ts"), () => ({ createModelJsonSchemas: () => schemas }));
  try {
    const { modelSchemaSource } = await import("../../../scripts/generation/sync-model-schema.mts");

    expect(() => modelSchemaSource(version)).toThrow(message);
  } finally {
    vi.doUnmock("../src/schema.ts");
    vi.resetModules();
  }
});
