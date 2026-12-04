import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Ajv } from "ajv";
import { expect, test } from "vite-plus/test";

import { docsVersions } from "../../.vitepress/versions/versions-node.ts";
import { publishSchemas } from "../../scripts/copy-schema.mts";

function expectPublishedSchema(dir, name) {
  const versions = new Set([
    ...Object.values(docsVersions.versions).map((version) => version.release),
    ...(docsVersions.next ? ["next"] : []),
  ]);
  for (const version of versions) {
    const schema = JSON.parse(readFileSync(join(dir, "schemas", version, `${name}.schema.json`)));

    expect(schema.$id).toBe(`https://cssdoc.dev/schemas/${version}/${name}.schema.json`);
  }
  for (const [version, source] of [
    ["0.18.1", "archive/0.18"],
    ["0.19.0", "archive/0.19"],
    ["0.20.1", "releases/0.20.1"],
  ]) {
    const schema = JSON.parse(readFileSync(join(dir, "schemas", version, `${name}.schema.json`)));
    const snapshot = JSON.parse(
      readFileSync(new URL(`../../${source}/snapshot/${name}.schema.json`, import.meta.url)),
    );
    schema.$id = snapshot.$id;

    expect(schema).toEqual(snapshot);
  }
  for (const [line, version] of Object.entries(docsVersions.versions)) {
    if (line === docsVersions.next) continue;
    const alias = JSON.parse(readFileSync(join(dir, "schemas", line, `${name}.schema.json`)));
    const release = JSON.parse(
      readFileSync(join(dir, "schemas", version.release, `${name}.schema.json`)),
    );

    expect(alias.$id).toBe(`https://cssdoc.dev/schemas/${line}/${name}.schema.json`);

    alias.$id = release.$id;

    expect(alias).toEqual(release);
  }
  const stable = readFileSync(
    join(dir, "schemas", docsVersions.versions[docsVersions.latest].release, `${name}.schema.json`),
    "utf8",
  );

  expect(readFileSync(join(dir, "schemas", `${name}.schema.json`), "utf8")).toBe(stable);
  expect(readFileSync(join(dir, `${name}.schema.json`), "utf8")).toBe(stable);
}

test("publishes release schemas, preview schemas, and latest-stable aliases", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-schemas-"));
  try {
    publishSchemas(dir);
    for (const name of ["cssdoc", "model"]) {
      expectPublishedSchema(dir, name);
    }
    const historical = JSON.parse(readFileSync(join(dir, "schemas/0.20.1/cssdoc.schema.json")));

    expect(historical.required ?? []).not.toContain("configVersion");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("removes next aliases after promotion without removing exact release schemas", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-schema-promotion-"));
  const { next } = docsVersions;
  try {
    publishSchemas(directory);
    mkdirSync(join(directory, "schemas/next"), { recursive: true });
    for (const name of ["cssdoc", "model"]) {
      writeFileSync(join(directory, "schemas/next", `${name}.schema.json`), "{}\n");
    }
    delete docsVersions.next;
    publishSchemas(directory);
    for (const name of ["cssdoc", "model"]) {
      expect(existsSync(join(directory, "schemas/next", `${name}.schema.json`))).toBe(false);
      expect(existsSync(join(directory, "schemas/0.20.1", `${name}.schema.json`))).toBe(true);
    }
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("prunes schema folders that no registered release or preview publishes", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-schema-prune-"));
  try {
    mkdirSync(join(directory, "schemas/9.9.9-beta.1"), { recursive: true });
    writeFileSync(join(directory, "schemas/9.9.9-beta.1/cssdoc.schema.json"), "{}\n");
    writeFileSync(join(directory, "unrelated.txt"), "kept\n");
    publishSchemas(directory);

    expect(existsSync(join(directory, "schemas/9.9.9-beta.1"))).toBe(false);
    expect(existsSync(join(directory, "unrelated.txt"))).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("preview configuration schemas require configVersion", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-preview-schema-"));
  const { next } = docsVersions;
  try {
    docsVersions.next = "next";
    publishSchemas(directory);
    const schema = JSON.parse(
      readFileSync(join(directory, "schemas/next/cssdoc.schema.json"), "utf8"),
    );

    expect(schema.required).toContain("configVersion");

    const validate = new Ajv({ strict: false }).compile(schema);

    expect(validate({})).toBe(false);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});
