import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";

import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import * as ts from "typescript-checker";
import { expect, test, vi } from "vite-plus/test";

import { CheckerProjects } from "../src/server/checker-projects.ts";
import { watcherPatterns } from "../src/server/watch-patterns.ts";

test("tracks external extended configs and imported types for live watching", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-external-"));
  const workspace = join(directory, "workspace");
  mkdirSync(workspace);
  const path = join(workspace, "fixture.ts");
  const types = join(directory, "types.ts");
  const base = join(directory, "base.json");
  const source = [
    'import type { Size } from "../types";',
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    "const sheet = css`.card--${(p: { size: Size }) => p.size} {}`;",
  ].join("\n");
  writeFileSync(path, source);
  writeFileSync(types, "export type Size = 'wide';");
  writeFileSync(base, '{"compilerOptions":{"strict":true}}');
  writeFileSync(join(workspace, "tsconfig.json"), '{"extends":"../base.json"}');
  const changed = vi.fn<() => void>();
  const projects = new CheckerProjects(
    () => ts,
    (file) => (file.startsWith(`${workspace}${sep}`) ? workspace : undefined),
    (message) => {
      throw new Error(message);
    },
    changed,
  );
  try {
    const projection = projectCssWithInterpolations(source, {
      ...createBabelEmbeddedOptions(path),
      host: "js",
    });

    expect(projects.resolve(path, source, projection, new Map())).toContainEqual(
      expect.objectContaining({ kind: "literal", value: "wide" }),
    );
    expect(projects.externalInputs).toEqual(expect.arrayContaining([base, types]));
    expect(changed).toHaveBeenCalledOnce();
    expect(
      watcherPatterns({
        supportsRelativePatterns: true,
        workspaceRoots: [workspace],
        configFiles: new Map(),
        providerInputs: new Map(),
        checkerInputs: projects.externalInputs,
        rootFor: () => undefined,
      }),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ pattern: "base.json" }),
        expect.objectContaining({ pattern: "types.ts" }),
      ]),
    );

    projects.retain([]);

    expect(projects.externalInputs).toEqual([]);
    expect(changed).toHaveBeenCalledTimes(2);
  } finally {
    projects.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("keeps projects independent, releases closed projects, and reports invalid configuration", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-projects-"));
  const first = join(directory, "first");
  const second = join(directory, "second");
  const source = [
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    "const sheet = css`.card--${(p: { size: 'wide' }) => p.size} {}`;",
  ].join("\n");
  const createLanguageService = vi.fn<typeof ts.createLanguageService>((...args) =>
    ts.createLanguageService(...args),
  );
  const report = vi.fn<(message: string) => void>();
  const projects = new CheckerProjects(
    () => ({ ...ts, createLanguageService }),
    () => directory,
    report,
  );
  const resolve = (root: string) => {
    const path = join(root, "fixture.ts");
    const projection = projectCssWithInterpolations(source, {
      ...createBabelEmbeddedOptions(path),
      host: "js",
    });
    return projects.resolve(path, source, projection, new Map());
  };
  try {
    for (const root of [first, second]) {
      mkdirSync(root);
      writeFileSync(join(root, "fixture.ts"), source);
      writeFileSync(join(root, "tsconfig.json"), '{"compilerOptions":{"strict":true}}');

      expect(resolve(root)).toContainEqual(
        expect.objectContaining({ kind: "literal", value: "wide" }),
      );
    }

    expect(createLanguageService).toHaveBeenCalledTimes(2);

    projects.retain([join(first, "fixture.ts")]);

    expect(resolve(first)).toContainEqual(expect.objectContaining({ value: "wide" }));
    expect(createLanguageService).toHaveBeenCalledTimes(2);
    expect(resolve(second)).toContainEqual(expect.objectContaining({ value: "wide" }));
    expect(createLanguageService).toHaveBeenCalledTimes(3);

    writeFileSync(join(first, "tsconfig.json"), '{"compilerOptions":{"strict":"invalid"}}');
    projects.invalidate(true);

    expect(resolve(first)).toEqual([]);
    expect(report).toHaveBeenCalledWith(expect.stringContaining("Cannot load TypeScript project"));
  } finally {
    projects.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});
