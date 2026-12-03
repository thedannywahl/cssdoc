import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CSSDOC_MODEL_SCHEMA_VERSION, parseCssDocs as parseNext } from "@cssdoc/core";
import { parseCssDocs as parse018 } from "@cssdoc/core-018";
import { parseCssDocs as parse019 } from "@cssdoc/core-019";
import { parseCssDocs as parse020 } from "@cssdoc/core-020";
import { createIndex as indexNext } from "@cssdoc/index";
import { createIndex as index018 } from "@cssdoc/index-018";
import { createIndex as index020 } from "@cssdoc/index-020";
import { lintModel as lintNext } from "@cssdoc/providers";
import { lintModel as lint018 } from "@cssdoc/providers-018";
import { lintModel as lint020 } from "@cssdoc/providers-020";
import { Ajv } from "ajv";
import { parse as parseJsonc } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import { docsVersions } from "../../.vitepress/versions/versions-node.ts";
import {
  createIndex as index019,
  lintModel as lint019,
} from "../../archive/0.19/snapshot/runtime.js";
import { publishNextRedirect, publishSchemas } from "../../scripts/copy-schema.mts";

/** Validate the serialized model, which omits undefined properties. */
const serialized = (value) => {
  const json = JSON.stringify(value);
  return JSON.parse(json);
};

test("the next URL follows preview and promotion without shadowing a next route", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-next-redirect-"));
  const { next } = docsVersions;
  try {
    docsVersions.next = "1.0.0";
    publishNextRedirect(dir);
    const redirect = join(dir, "next/index.html");
    expect(readFileSync(redirect, "utf8")).toContain("url=../1.0.0/");
    delete docsVersions.next;
    publishNextRedirect(dir);
    expect(readFileSync(redirect, "utf8")).toContain(`url=../${docsVersions.latest}/`);
    docsVersions.next = "next";
    publishNextRedirect(dir);
    expect(existsSync(redirect)).toBe(false);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("publishes release schemas, preview schemas, and latest-stable aliases", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-schemas-"));
  try {
    publishSchemas(dir);
    for (const name of ["cssdoc", "model"]) {
      const versions = new Set([
        ...Object.values(docsVersions.versions).map((version) => version.release),
        "1.0.0-beta.1",
        ...(docsVersions.next ? ["next"] : []),
      ]);
      for (const version of versions) {
        const schema = JSON.parse(
          readFileSync(join(dir, "schemas", version, `${name}.schema.json`)),
        );
        expect(schema.$id).toBe(`https://cssdoc.dev/schemas/${version}/${name}.schema.json`);
      }
      for (const [version, source] of [
        ["0.18.1", "archive/0.18"],
        ["0.19.0", "archive/0.19"],
        ["0.20.1", "releases/0.20.1"],
      ]) {
        const schema = JSON.parse(
          readFileSync(join(dir, "schemas", version, `${name}.schema.json`)),
        );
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
        join(
          dir,
          "schemas",
          docsVersions.versions[docsVersions.latest].release,
          `${name}.schema.json`,
        ),
        "utf8",
      );
      expect(readFileSync(join(dir, "schemas", `${name}.schema.json`), "utf8")).toBe(stable);
      expect(readFileSync(join(dir, `${name}.schema.json`), "utf8")).toBe(stable);
    }
    const historical = JSON.parse(readFileSync(join(dir, "schemas/0.20.1/cssdoc.schema.json")));
    expect(historical.required ?? []).not.toContain("configVersion");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("removes next aliases after promotion without removing exact prerelease schemas", () => {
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
      expect(existsSync(join(directory, "schemas/1.0.0-beta.1", `${name}.schema.json`))).toBe(true);
    }
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("release snapshots and preview schemas validate their own models and configurations", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-schemas-"));
  try {
    publishSchemas(dir);
    const css = "/** @component button\n * @summary A button.\n */\n.button { color: red; }";
    for (const [version, parse, config] of [
      ["0.18.1", parse018, {}],
      ["0.19.0", parse019, {}],
      ["0.20.1", parse020, {}],
      ...(docsVersions.next ? [["next", parseNext, { configVersion: 1 }]] : []),
    ]) {
      const readSchema = (name) =>
        JSON.parse(readFileSync(join(dir, "schemas", version, `${name}.schema.json`), "utf8"));
      const ajv = new Ajv({ strict: false });
      const validateModel = ajv.compile(readSchema("model"));
      const validateConfig = ajv.compile(readSchema("cssdoc"));
      const source =
        version === "next" ? "/** @component button - A button. */\n.button { color: red; }" : css;
      const entries = serialized(parse(source));
      expect(entries[0].summary.trim()).toBe("A button.");
      const model =
        version === "next" ? { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries } : entries;
      expect(validateModel(model)).toBe(true);
      expect(validateConfig(config)).toBe(true);
    }

    for (const [version, root, parse, index, lint] of [
      ["0.18.1", "../../../fixtures/migration/0.18/", parse018, index018, lint018],
      ["0.19.0", "../../../fixtures/migration/0.19/", parse019, index019, lint019],
      ["0.20.1", "../../../fixtures/migration/0.20/", parse020, index020, lint020],
      ...(docsVersions.next
        ? [["next", "../../../examples/tabs-bem/", parseNext, indexNext, lintNext]]
        : []),
    ]) {
      const readExample = (name) =>
        readFileSync(new URL(`${root}${name}`, import.meta.url), "utf8");
      const schema = JSON.parse(readFileSync(join(dir, "schemas", version, "cssdoc.schema.json")));
      const validate = new Ajv({ strict: false }).compile(schema);
      expect(validate(parseJsonc(readExample("cssdoc.json")))).toBe(true);
      const exampleCss = readExample("tabs.css");
      expect(parse(exampleCss).length).toBeGreaterThan(0);
      expect(Array.isArray(lint(index(exampleCss)))).toBe(true);
    }

    const old = new Ajv({ strict: false }).compile(
      JSON.parse(readFileSync(join(dir, "schemas/0.18.1/model.schema.json"), "utf8")),
    );
    const stable = new Ajv({ strict: false }).compile(
      JSON.parse(readFileSync(join(dir, "schemas/0.20.1/model.schema.json"), "utf8")),
    );
    const layout = serialized(parse018(css)).map((entry) => ({
      ...entry,
      kind: "layout",
    }));
    expect(old(layout)).toBe(true);
    expect(stable(layout)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.runIf(docsVersions.next !== undefined)(
  "preview configuration schemas require configVersion",
  () => {
    const directory = mkdtempSync(join(tmpdir(), "cssdoc-preview-schema-"));
    try {
      publishSchemas(directory);
      const schema = JSON.parse(
        readFileSync(join(directory, "schemas/next/cssdoc.schema.json"), "utf8"),
      );
      expect(schema.required).toContain("configVersion");
      const validate = new Ajv({ strict: false }).compile(schema);
      expect(validate({})).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  },
);
