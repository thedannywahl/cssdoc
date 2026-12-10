import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { afterEach, expect, test, vi } from "vite-plus/test";

import { rootPackageVersion } from "../release/schema-release.mts";
import { schemaId, syncSchema, syncSchemaId } from "./sync-schema.mts";

const repository = fileURLToPath(new URL("../..", import.meta.url));
const targets = [
  "packages/config/cssdoc.schema.json",
  "servers/vscode/schemas/cssdoc.schema.json",
  "schemas/cssdoc.schema.json",
];
const directories: string[] = [];
const EmittedSchema = type({
  $id: "string",
  properties: {
    rules: {
      properties: {
        "invalid-property-value": { markdownDescription: "string", description: "string" },
      },
    },
  },
});

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-schema-id-"));
  directories.push(root);
  const source = join(root, "packages/config/src/schema.ts");
  mkdirSync(dirname(source), { recursive: true });
  cpSync(join(repository, "packages/config/src/schema.ts"), source);
  for (const target of targets) mkdirSync(dirname(join(root, target)), { recursive: true });
  return { root, source };
}

test("stable releases pin their line and prereleases use the preview alias", () => {
  expect(schemaId("1.0.0")).toBe("https://cssdoc.dev/schemas/1.0/cssdoc.schema.json");
  expect(schemaId("0.20.2")).toBe("https://cssdoc.dev/schemas/0.20/cssdoc.schema.json");
  expect(schemaId("1.0.0-beta.1")).toBe("https://cssdoc.dev/schemas/next/cssdoc.schema.json");
  expect(schemaId("1.1.0-rc.2")).toBe("https://cssdoc.dev/schemas/next/cssdoc.schema.json");
});

test("pins the schema source and every shipped mirror to the release line", () => {
  const { root, source } = fixture();
  syncSchemaId(root, "1.0.0");
  const id = "https://cssdoc.dev/schemas/1.0/cssdoc.schema.json";

  expect(readFileSync(source, "utf8")).toContain(`  $id: "${id}",\n`);
  expect(readFileSync(source, "utf8")).not.toContain("/schemas/next/");

  const mirrors = targets.map((target) => readFileSync(join(root, target), "utf8"));

  expect(new Set(mirrors).size).toBe(1);

  const schema = EmittedSchema.assert(JSON.parse(mirrors[0]));

  expect(schema.$id).toBe(id);
  expect(
    schema.properties.rules.properties["invalid-property-value"].markdownDescription,
  ).toContain("https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value");
  expect(schema.properties.rules.properties["invalid-property-value"].description).not.toContain(
    "`",
  );
  // The ID keeps its position, so the mirror is still the source's byte-exact serialization.
  expect(Object.keys(schema).slice(0, 2)).toEqual(["$schema", "$id"]);

  syncSchemaId(root, "1.1.0-beta.1");

  expect(readFileSync(source, "utf8")).toContain(
    '  $id: "https://cssdoc.dev/schemas/next/cssdoc.schema.json",\n',
  );
});

test("refuses a schema source without exactly one cssdoc.dev ID", () => {
  const { root, source } = fixture();
  writeFileSync(source, "export const cssDocSchema = {};\n");

  expect(() => syncSchemaId(root, "1.0.0")).toThrow("Expected one cssdoc.dev schema $id");
  expect(readFileSync(source, "utf8")).toBe("export const cssDocSchema = {};\n");
});

test("reports missing and modified schema mirrors as drift", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = { ...(await importOriginal()) };
    const read = original.readFileSync;
    function readFixture(path: Parameters<typeof read>[0], encoding: BufferEncoding) {
      if (String(path).endsWith("/servers/vscode/schemas/cssdoc.schema.json")) {
        throw new Error("Missing mirror");
      }
      if (String(path).endsWith("/schemas/cssdoc.schema.json")) return "modified";
      return read(path, encoding);
    }
    Object.defineProperty(original, "readFileSync", { value: readFixture });
    return original;
  });
  try {
    const { findSchemaDrift } = await import("./sync-schema.mts");

    expect(findSchemaDrift()).toEqual([
      "servers/vscode/schemas/cssdoc.schema.json",
      "schemas/cssdoc.schema.json",
    ]);
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("writes mirrors and rejects schema content or version drift", () => {
  const { root } = fixture();
  const log = vi.spyOn(console, "log").mockReturnValue(undefined);
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  try {
    const version = rootPackageVersion(repository);
    writeFileSync(join(root, "package.json"), JSON.stringify({ version }));

    expect(syncSchema(false, root)).toBe(true);
    expect(syncSchema(true, root)).toBe(true);

    writeFileSync(join(root, targets[0]), "{}");

    expect(syncSchema(true, root)).toBe(false);
    expect(error).toHaveBeenCalledWith(
      "cssdoc.schema.json is out of sync — run `vp run sync:schema`:",
    );

    const mismatchedVersion = schemaId(version).includes("/next/") ? "1.0.0" : "1.0.0-beta.1";
    writeFileSync(join(root, "package.json"), JSON.stringify({ version: mismatchedVersion }));

    expect(syncSchema(true, root)).toBe(false);
    expect(error).toHaveBeenCalledWith(
      `cssdoc.schema.json $id must be ${schemaId(mismatchedVersion)} for the package version`,
    );

    writeFileSync(join(root, "package.json"), "{}");

    expect(() => syncSchema(true, root)).toThrow("Missing root package version");
  } finally {
    log.mockRestore();
    error.mockRestore();
  }
});

test("the schema check accepts the committed ID for the root package version", () => {
  const result = spawnSync(process.execPath, ["scripts/generation/sync-schema.mts", "--check"], {
    cwd: repository,
    encoding: "utf8",
  });

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
});
