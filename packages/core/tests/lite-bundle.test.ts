import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { build, type Metafile } from "esbuild";
import { parseSync } from "vite";
import { expect, test } from "vite-plus/test";

import { esbuildTsconfig } from "../../../scripts/esbuild-tsconfig.mts";

const workspaceRoot = fileURLToPath(new URL("../../..", import.meta.url));

function isMarkdownEngine(path: string): boolean {
  const packages = [
    "cmark",
    "commonmark",
    "markdown",
    "markdoc",
    "marked",
    "mdast",
    "micromark",
    "rehype",
    "remark",
    "showdown",
    "snarkdown",
    "unified",
  ];
  return path
    .replaceAll("\\", "/")
    .split("/")
    .some((part) =>
      packages.some(
        (name) => part === name || part.startsWith(`${name}-`) || part.startsWith(`${name}@`),
      ),
    );
}

function isModelValidator(path: string): boolean {
  const normalized = path.replaceAll("\\", "/");
  return (
    normalized.includes("/@ark/schema/") ||
    normalized
      .split("/")
      .some(
        (part) =>
          part === "arktype" || part.startsWith("arktype@") || part.startsWith("@ark+schema@"),
      )
  );
}

function isForbiddenParser(path: string): boolean {
  const normalized = path.replaceAll("\\", "/");
  const parts = normalized.split("/");
  const forbidden = ["postcss", "oxc-parser", "typescript"];
  return (
    parts.some((part) => forbidden.some((name) => part === name || part.startsWith(`${name}@`))) ||
    normalized.includes("/@babel/parser/") ||
    parts.some((part) => part.startsWith("@babel+parser@")) ||
    normalized.includes("/css-tree/lib/syntax/config/parser.js") ||
    normalized.includes("/css-tree/cjs/syntax/config/parser.cjs") ||
    normalized.includes("/css-tree/dist/csstree.")
  );
}

function sourceMapPaths(mapPath: string): string[] {
  const value: unknown = JSON.parse(readFileSync(mapPath, "utf8"));
  if (
    typeof value !== "object" ||
    value === null ||
    !("sources" in value) ||
    !Array.isArray(value.sources) ||
    !value.sources.every((source: unknown) => typeof source === "string")
  ) {
    throw new Error(`Invalid source map: ${mapPath}`);
  }
  const sourceRoot = "sourceRoot" in value ? value.sourceRoot : "";
  if (typeof sourceRoot !== "string") throw new TypeError(`Invalid source map: ${mapPath}`);
  return value.sources.map((source: string) => resolve(dirname(mapPath), sourceRoot, source));
}

function packLite(outDir: string): string {
  execFileSync(
    "vp",
    [
      "pack",
      "packages/core/src/lite.ts",
      "--no-config",
      "--no-dts",
      "--platform",
      "browser",
      "--minify",
      "--sourcemap",
      "--out-dir",
      outDir,
    ],
    { cwd: workspaceRoot, stdio: "pipe" },
  );
  const output = readdirSync(outDir).find((file) => file === "lite.js" || file === "lite.mjs");
  if (!output) throw new Error("The lite pack didn't produce an entry module");
  return join(outDir, output);
}

function isWorkspaceBundle(root: string, source: string): boolean {
  return (
    source.startsWith(join(root, "packages") + sep) &&
    source.includes(`${sep}dist${sep}`) &&
    (source.endsWith(".js") || source.endsWith(".mjs"))
  );
}

function collectBundleSourcePaths(
  root: string,
  packed: string,
  sourceInputs: string[],
  packedInputs: string[],
): string[] {
  const paths = [...sourceInputs, ...packedInputs];
  const workspaceMaps = sourceInputs
    .filter((path) => path.startsWith("packages/") && path.includes("/dist/"))
    .map((path) => resolve(root, `${path}.map`));
  const maps = [`${packed}.map`, ...workspaceMaps];
  const visited = new Set<string>();
  while (maps.length > 0) {
    const map = maps.pop()!;
    if (visited.has(map)) continue;
    visited.add(map);
    if (!existsSync(map)) {
      const file = map.slice(0, -".map".length);
      const parsed = parseSync(file, readFileSync(file, "utf8"));
      if (
        parsed.errors.length === 0 &&
        parsed.program.body.every(
          (statement) =>
            statement.type === "ImportDeclaration" ||
            statement.type === "ExportAllDeclaration" ||
            (statement.type === "ExportNamedDeclaration" && statement.declaration === null),
        )
      ) {
        continue;
      }
      throw new Error(`Missing source map for non-facade module: ${file}`);
    }
    const sources = sourceMapPaths(map);
    paths.push(...sources);
    maps.push(
      ...sources.filter((source) => isWorkspaceBundle(root, source)).map((s) => `${s}.map`),
    );
  }
  return paths;
}

function externalImports(metafile: Metafile): string[] {
  return Object.values(metafile.outputs).flatMap((output) =>
    output.imports.filter((entry) => entry.external).map((entry) => entry.path),
  );
}

test("packed lite and its transitive graph exclude full and host parsers, Markdown, and validators", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-lite-audit-"));
  try {
    const packed = packLite(outDir);
    const bytes = readFileSync(packed);
    console.log(
      `phase2-packed-lite ${bytes.byteLength}/${gzipSync(bytes, { level: 9 }).byteLength}`,
    );
    const options = {
      tsconfigRaw: esbuildTsconfig,
      bundle: true,
      platform: "browser",
      format: "esm",
      write: false,
      metafile: true,
    } as const;
    const sourceGraph = await build({
      ...options,
      absWorkingDir: workspaceRoot,
      entryPoints: ["packages/core/src/lite.ts"],
    });
    const packedGraph = await build({
      ...options,
      absWorkingDir: workspaceRoot,
      entryPoints: [packed],
    });

    expect(sourceGraph.warnings.map((warning) => warning.text)).not.toContain(
      'Unrecognized target environment "es2026"',
    );

    const paths = collectBundleSourcePaths(
      workspaceRoot,
      packed,
      Object.keys(sourceGraph.metafile.inputs),
      Object.keys(packedGraph.metafile.inputs),
    );

    expect(externalImports(packedGraph.metafile)).toEqual([]);

    const markdownPaths = paths.filter((path) => isMarkdownEngine(path));

    expect(markdownPaths).toEqual([]);
    expect(paths.filter((path) => isModelValidator(path))).toEqual([]);
    expect(paths.filter((path) => isForbiddenParser(path))).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}, 20_000);

test("the published lite entry and its shared chunks exclude full and host parsers", async () => {
  const graph = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    entryPoints: ["packages/core/dist/lite.mjs"],
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });
  const inputs = Object.keys(graph.metafile.inputs);
  const paths = collectBundleSourcePaths(
    workspaceRoot,
    resolve(workspaceRoot, "packages/core/dist/lite.mjs"),
    inputs,
    [],
  );

  expect(paths.filter((path) => isMarkdownEngine(path))).toEqual([]);
  expect(paths.filter((path) => isModelValidator(path))).toEqual([]);
  expect(paths.filter((path) => isForbiddenParser(path))).toEqual([]);
});

test("the published bundle audit follows entry and transitive shared source maps", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-lite-maps-"));
  try {
    const coreDist = join(root, "packages/core/dist");
    const dependencyDist = join(root, "packages/dependency/dist");
    mkdirSync(coreDist, { recursive: true });
    mkdirSync(dependencyDist, { recursive: true });
    writeFileSync(
      join(coreDist, "lite.mjs.map"),
      JSON.stringify({ sources: ["../../../node_modules/mdast-util-from-markdown/index.js"] }),
    );
    writeFileSync(
      join(coreDist, "shared.mjs.map"),
      JSON.stringify({ sources: ["../../dependency/dist/dependency.mjs"] }),
    );
    writeFileSync(
      join(dependencyDist, "dependency.mjs.map"),
      JSON.stringify({ sources: ["../../../node_modules/arktype/index.js"] }),
    );
    const paths = collectBundleSourcePaths(
      root,
      join(coreDist, "lite.mjs"),
      ["packages/core/dist/lite.mjs", "packages/core/dist/shared.mjs"],
      [],
    );

    expect(paths.some((path) => isMarkdownEngine(path))).toBe(true);
    expect(paths.some((path) => isModelValidator(path))).toBe(true);

    const facade = join(coreDist, "facade.mjs");
    writeFileSync(facade, 'export { value } from "./shared.mjs";');

    expect(() => collectBundleSourcePaths(root, facade, [], [])).not.toThrow();

    writeFileSync(facade, "export const value = 1;");

    expect(() => collectBundleSourcePaths(root, facade, [], [])).toThrow(
      "Missing source map for non-facade module",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("phase two bundle gate reports scanner, lite, full core, and CodeMirror sizes", async () => {
  const metrics = await Promise.all(
    (
      [
        ["scanner", "packages/core/src/blocks.ts"],
        ["lite", "packages/core/src/lite.ts"],
        ["full-core", "packages/core/src/index.ts"],
        ["codemirror", "syntaxes/cssdoc/codemirror/src/index.ts"],
      ] as const
    ).map(async ([name, entry]) => {
      const result = await build({
        tsconfigRaw: esbuildTsconfig,
        absWorkingDir: workspaceRoot,
        entryPoints: [entry],
        bundle: true,
        platform: "browser",
        format: "esm",
        minify: true,
        sourcemap: true,
        outfile: "bundle.js",
        write: false,
        metafile: true,
      });
      const output = result.outputFiles.find(
        (file) => !file.path.endsWith(".map") && file.contents.byteLength > 0,
      );
      if (!output) throw new Error(`No JavaScript output for ${name}`);
      return {
        name,
        bytes: output.contents.byteLength,
        gzip: gzipSync(output.contents, { level: 9 }).byteLength,
        scannerSources:
          name === "lite"
            ? Object.entries(result.metafile.outputs["bundle.js"].inputs)
                .filter(([path]) =>
                  [
                    "packages/core/src/blocks.ts",
                    "packages/core/src/code-boundaries.ts",
                    "packages/core/src/framing.ts",
                    "packages/core/src/structure-boundaries.ts",
                  ].includes(path),
                )
                .reduce((sum, [, input]) => sum + input.bytesInOutput, 0)
            : 0,
      };
    }),
  );
  for (const metric of metrics) expect(metric.bytes).toBeGreaterThan(0);

  expect(metrics.find((metric) => metric.name === "full-core")!.bytes).toBeGreaterThan(
    metrics.find((metric) => metric.name === "lite")!.bytes,
  );

  console.log(
    `phase2-bundle-gate ${metrics
      .map((metric) => `${metric.name}=${metric.bytes}/${metric.gzip}`)
      .join(" ")}`,
  );
  console.log(
    `phase2-lite-scanner-source-bytes ${metrics.find((metric) => metric.name === "lite")!.scannerSources}`,
  );
});

test("the lite dependency audit recognizes a transitive Markdown engine", async () => {
  const graph = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    stdin: {
      contents: 'export { fromMarkdown } from "mdast-util-from-markdown";',
      resolveDir: resolve(workspaceRoot, "packages/core"),
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });

  expect(Object.keys(graph.metafile.inputs).some((path) => isMarkdownEngine(path))).toBe(true);
});

test("the lite dependency audit recognizes the runtime model validator", async () => {
  const graph = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    stdin: {
      contents: 'export { validateCssDocModel } from "@cssdoc/core/schema";',
      resolveDir: resolve(workspaceRoot, "packages/core"),
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });

  expect(Object.keys(graph.metafile.inputs).some((path) => isModelValidator(path))).toBe(true);
});

test("the lite dependency audit recognizes the full CSS parser but permits its selector parser", async () => {
  const graph = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    stdin: {
      contents: 'import { parse } from "css-tree"; export const ast = parse(".card {}");',
      resolveDir: resolve(workspaceRoot, "packages/core"),
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });

  expect(Object.keys(graph.metafile.inputs).some((path) => isForbiddenParser(path))).toBe(true);
  expect(isForbiddenParser("/node_modules/css-tree/lib/parser/parse-selector.js")).toBe(false);
  expect(isForbiddenParser("/node_modules/postcss/lib/postcss.js")).toBe(true);
  expect(
    isForbiddenParser("/node_modules/.pnpm/@babel+parser@7/node_modules/@babel/parser/index.js"),
  ).toBe(true);
  expect(isForbiddenParser("/node_modules/oxc-parser/index.js")).toBe(true);
  expect(isForbiddenParser("/node_modules/typescript/lib/typescript.js")).toBe(true);
});

test("regex registry is retained only when a browser bundle imports it", async () => {
  async function bundle(contents: string): Promise<string> {
    const result = await build({
      tsconfigRaw: esbuildTsconfig,
      absWorkingDir: workspaceRoot,
      stdin: { contents, resolveDir: resolve(workspaceRoot, "packages/core") },
      bundle: true,
      platform: "browser",
      format: "esm",
      write: false,
    });
    return result.outputFiles[0].text;
  }
  const patternOnly = await bundle(
    'import { CSS_NUMBER } from "@cssdoc/regex"; export const matches = CSS_NUMBER.test("42");',
  );
  const registry = await bundle(
    'import { PATTERN_DEFINITIONS } from "@cssdoc/regex"; export const reason = PATTERN_DEFINITIONS.CSS_NUMBER.fixtures.fails.find(f => f.input === "1.").reason;',
  );

  expect(patternOnly).not.toContain("missing decimal digits");
  expect(registry).toContain("missing decimal digits");

  const patternModule: unknown = await import(
    `data:text/javascript,${encodeURIComponent(patternOnly)}`
  );
  const registryModule: unknown = await import(
    `data:text/javascript,${encodeURIComponent(registry)}`
  );

  expect(patternModule).toMatchObject({ matches: true });
  expect(registryModule).toMatchObject({ reason: "missing decimal digits" });
});

test("prose-only parsing does not bundle the semantic tag interpreter", async () => {
  const result = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    stdin: {
      contents: 'export { parseDocCommentProse } from "./packages/core/src/prose.ts";',
      resolveDir: workspaceRoot,
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    outfile: "bundle.js",
    write: false,
    metafile: true,
  });

  expect(result.metafile.outputs["bundle.js"].inputs).not.toHaveProperty(
    "packages/core/src/grammar.ts",
  );
});

test("lite reaches css-tree's selector parser, not its full parser, lexer, or syntax data", async () => {
  const graph = await build({
    tsconfigRaw: esbuildTsconfig,
    absWorkingDir: workspaceRoot,
    entryPoints: ["packages/core/src/lite.ts"],
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });
  const inputs = Object.keys(graph.metafile.inputs).map((path) => path.replaceAll("\\", "/"));

  expect(inputs.some((path) => path.includes("css-tree/lib/tokenizer/"))).toBe(true);
  expect(inputs.some((path) => path.includes("css-tree/lib/parser/parse-selector.js"))).toBe(true);
  expect(
    inputs.filter(
      (path) =>
        path.includes("css-tree/lib/lexer/") ||
        path.includes("css-tree/lib/parser/index.js") ||
        path.includes("css-tree/lib/syntax/config/parser.js") ||
        path.includes("css-tree/lib/data") ||
        path.includes("/mdn-data/"),
    ),
  ).toEqual([]);
});
