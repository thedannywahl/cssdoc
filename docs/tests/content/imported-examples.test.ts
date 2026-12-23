import { execFileSync } from "node:child_process";
import {
  globSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { writeCem } from "@cssdoc/cem";
import { cssDocSchema } from "@cssdoc/config";
import { CSSDOC_MODEL_SCHEMA_VERSION } from "@cssdoc/core";
import { ArkErrors, validateCssDocModelSnapshot } from "@cssdoc/core/schema";
import { writeDtcg } from "@cssdoc/dtcg";
import { parseCssDocsFromSource } from "@cssdoc/embedded";
import { buildHtml } from "@cssdoc/html";
import { createIndex } from "@cssdoc/index";
import { writeJson } from "@cssdoc/json";
import { writeLlms } from "@cssdoc/llms";
import { writeVscodeCustomData } from "@cssdoc/vscode-custom-data";
import { Ajv } from "ajv";
import { parse, type ParseError } from "jsonc-parser";
import { API, DiagnosticCategory, JsxEmit, ScriptTarget } from "typescript/sync";
import { afterAll, expect, test } from "vite-plus/test";

const repository = fileURLToPath(new URL("../../../", import.meta.url));
const validate = new Ajv({ strict: false, allErrors: true }).compile(cssDocSchema);
const typescript = new API({ cwd: repository });

afterAll(() => typescript.close());

// Only complete cssdoc configs carry configVersion; editor settings and resolution documents have
// other owners. The CSS content tests separately resolve every displayed snippet through VitePress.
test.each([...globSync("examples/documentation/**/*.{json,jsonc}", { cwd: repository })])(
  "%s is valid JSONC and complete cssdoc configurations match the current schema",
  (file) => {
    const errors: ParseError[] = [];
    const value: unknown = parse(readFileSync(join(repository, file), "utf8"), errors, {
      allowTrailingComma: true,
    });

    expect(errors).toEqual([]);

    const isConfig = value !== null && typeof value === "object" && "configVersion" in value;

    expect(!isConfig || validate(value)).toBe(true);
  },
);

// Run the published guide script unchanged, using this workspace's built packages. Registry install
// availability is a separate release check; these tests make no claim that the beta is published.
test("the imported first-run and Markdown scripts produce the documented result", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-guide-"));
  try {
    symlinkSync(join(repository, "docs/node_modules"), join(directory, "node_modules"), "dir");
    const run = (relative: string) => {
      const script = join(directory, "run.mjs");
      writeFileSync(script, readFileSync(join(repository, relative)));
      return execFileSync(process.execPath, [script], { cwd: directory, encoding: "utf8" });
    };
    writeFileSync(
      join(directory, "button.css"),
      readFileSync(join(repository, "examples/getting-started/button.css")),
    );

    expect(run("examples/documentation/guide-getting-started/parse-it.mjs.txt")).toContain(
      "button .button",
    );

    writeFileSync(
      join(directory, "button.css"),
      readFileSync(join(repository, "examples/button/button.css")),
    );
    run("examples/documentation/guide-publish-emitters/write-a-build-script.mjs.txt");

    expect(readFileSync(join(directory, "generated/css/button.md"), "utf8")).toContain(
      "--button-radius",
    );

    mkdirSync(join(directory, "src"));
    writeFileSync(join(directory, "src/button.css"), readFileSync(join(directory, "button.css")));
    writeFileSync(
      join(directory, "cssdoc.json"),
      readFileSync(
        join(repository, "examples/documentation/guide-publish-emitters/build-a-project.json"),
      ),
    );
    run("examples/documentation/guide-publish-emitters/build-a-project-2.mjs.txt");

    expect(readFileSync(join(directory, "generated/css/css-sidebar.json"), "utf8")).toContain(
      "button",
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("other output surfaces and generators accept the documented keyed source or index", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-outputs-"));
  try {
    const css = readFileSync(join(repository, "examples/x-toggle/toggle.css"), "utf8");
    const index = createIndex(css);
    writeCem({ index, outFile: join(directory, "custom-elements.json") });

    expect(readFileSync(join(directory, "custom-elements.json"), "utf8")).toContain('"label"');

    writeDtcg({ index, outFile: join(directory, "tokens.json") });
    const custom = writeVscodeCustomData({ index, outDir: directory });

    expect(JSON.parse(readFileSync(custom.cssPath, "utf8"))).toMatchObject({ version: 1.1 });

    symlinkSync(join(repository, "docs/node_modules"), join(directory, "node_modules"), "dir");
    writeFileSync(join(directory, "toggle.css"), css);
    writeFileSync(
      join(directory, "export-manifest.mjs"),
      readFileSync(
        join(
          repository,
          "examples/documentation/guide-publish-generators/export-a-web-component-s-shadow-part.mjs.txt",
        ),
      ),
    );
    execFileSync(process.execPath, ["export-manifest.mjs"], { cwd: directory });

    expect(readFileSync(join(directory, "custom-elements.json"), "utf8")).toContain('"label"');

    const input = { css, sourceKey: "toggle.css", outDir: directory };
    buildHtml(input);
    const json = writeJson({ ...input, perRecord: true, schema: true });
    const model = validateCssDocModelSnapshot(
      JSON.parse(readFileSync(json.recordPaths[0], "utf8")),
    );
    if (model instanceof ArkErrors) throw new TypeError(model.summary);

    expect(model.entries).toHaveLength(1);
    expect(model.modelSchemaVersion).toBe(CSSDOC_MODEL_SCHEMA_VERSION);

    writeLlms({ css, sourceKey: "toggle.css", outFile: join(directory, "llms.txt") });

    expect(readFileSync(join(directory, "llms.txt"), "utf8")).toContain("x-toggle");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

// Host integration fragments aren't repository application code. Still reject malformed TypeScript
// before VitePress displays them; complete runnable workflows above are exercised without rewriting.
test.each([...globSync("examples/documentation/**/*.{ts,tsx,mjs}.txt", { cwd: repository })])(
  "%s has valid JavaScript/TypeScript syntax",
  (file) => {
    const result = typescript.transpileModule(readFileSync(join(repository, file), "utf8"), {
      fileName: file.replace(/\.txt$/u, ""),
      reportDiagnostics: true,
      compilerOptions: { target: ScriptTarget.ESNext, jsx: JsxEmit.Preserve, allowJs: true },
    });

    expect(
      (result.diagnostics ?? []).filter(
        (diagnostic) => diagnostic.category === DiagnosticCategory.Error.valueOf(),
      ),
    ).toEqual([]);
  },
);

test.each([...globSync("examples/documentation/**/*.vue.txt", { cwd: repository })])(
  "%s contains parseable embedded CSS",
  (file) => {
    const entries = parseCssDocsFromSource(readFileSync(join(repository, file), "utf8"), {
      filename: "example.vue",
    });

    expect(entries.length).toBeGreaterThan(0);
  },
);
