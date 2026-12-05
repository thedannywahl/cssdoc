import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CSSDOC_MODEL_SCHEMA_VERSION, parseCssDocs as parseNext } from "@cssdoc/core";
import { parseCssDocs as parse018 } from "@cssdoc/core-018";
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

import { docsVersions } from "../../../docs/.vitepress/versions/versions-node.ts";
import { publishSchemas } from "../../../docs/scripts/copy-schema.mts";
import {
  createIndex as index019,
  lintModel as lint019,
  parseCssDocs as parse019,
} from "../../../fixtures/migration/0.19/runtime.js";

/** Validate the serialized model, which omits undefined properties. */
const serialized = (value) => {
  const json = JSON.stringify(value);
  return JSON.parse(json);
};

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
