import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { expect, test } from "vite-plus/test";

import {
  BENCHMARK_SAMPLING,
  BENCHMARK_WORKLOADS as workloads,
} from "../../../benchmarks/workloads.mts";
import { loadTypeScriptChecker } from "../src/server/checker-loader.ts";
import { CheckerProjects } from "../src/server/checker-projects.ts";

test("checker-backed edits reuse a configured project", async ({ bench }) => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-bench-checker-"));
  const host = join(directory, "card.ts");
  const types = join(directory, "types.ts");
  const interpolation = "${";
  const source = [
    'import type { Size } from "./types";',
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    `const sheet = css\`.card--${interpolation}(p: { size: Size }) => p.size} {}\`;`,
  ].join("\n");
  writeFileSync(join(directory, "tsconfig.json"), '{"compilerOptions":{"strict":true}}');
  writeFileSync(host, source);
  writeFileSync(types, "export type Size = 'wide';");
  for (let index = 0; index < 98; index++) {
    writeFileSync(join(directory, `other-${index}.ts`), `export const value${index} = ${index};`);
  }
  const projection = projectCssWithInterpolations(source, {
    ...createBabelEmbeddedOptions(host),
    host: "js",
  });
  const create = () =>
    new CheckerProjects(
      loadTypeScriptChecker,
      () => directory,
      (message) => {
        throw new Error(message);
      },
    );
  const cached = create();
  let version = false;
  const resolve = (project) => {
    version = !version;
    return project.resolve(
      host,
      source,
      projection,
      new Map([[types, `export type Size = '${version ? "wide" : "small"}';`]]),
    );
  };
  try {
    expect(resolve(cached)).toContainEqual(expect.objectContaining({ kind: "literal" }));

    await bench(workloads.checkerEditCached100, () => resolve(cached)).run(BENCHMARK_SAMPLING);
    await bench(workloads.checkerEditUncached100, () => {
      const project = create();
      try {
        resolve(project);
      } finally {
        project.dispose();
      }
    }).run(BENCHMARK_SAMPLING);
  } finally {
    cached.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});
