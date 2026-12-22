import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { API, Snapshot } from "typescript/sync";
import { expect, test, vi } from "vite-plus/test";

import { CheckerProjects } from "../src/server/checker-projects.ts";

test("reuses configured projects and refreshes unsaved, disk, and closed dependencies", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-project-"));
  const path = join(directory, "fixture.ts");
  const types = join(directory, "types.ts");
  const config = join(directory, "tsconfig.json");
  const source = [
    'import type { Size } from "./types";',
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    "/** @component card */",
    "const sheet = css`.card {} .card--${(p: { size: Size }) => p.size} {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, {
    ...createBabelEmbeddedOptions(path),
    host: "js",
  });
  const api = new API({ cwd: directory });
  const loadApi = vi.fn<() => API>(() => api);
  const report = vi.fn<(message: string) => void>();
  const projects = new CheckerProjects(loadApi, () => directory, report);
  const values = (overlays: ReadonlyMap<string, string> = new Map()) => {
    const result = projects.resolve(path, source, projection, overlays);
    const range = result[0];
    return range?.kind === "literals" ? [...range.values].sort() : [];
  };
  try {
    writeFileSync(path, source);
    writeFileSync(types, "export type Size = 'sm' | 'lg';");

    expect(values()).toEqual([]);
    expect(loadApi).not.toHaveBeenCalled();

    writeFileSync(config, JSON.stringify({ compilerOptions: { strict: true } }));

    expect(values()).toEqual(["lg", "sm"]);
    expect(values()).toEqual(["lg", "sm"]);
    expect(values(new Map([[types, "export type Size = 'md' | 'xl';"]]))).toEqual(["md", "xl"]);
    expect(values()).toEqual(["lg", "sm"]);

    writeFileSync(types, "export type Size = 'xs' | 'xxl';");
    projects.invalidate();

    expect(values()).toEqual(["xs", "xxl"]);

    projects.retain([]);

    expect(values()).toEqual(["xs", "xxl"]);
    expect(report).not.toHaveBeenCalled();
  } finally {
    projects.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("refreshes project membership and reports invalid configuration", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-membership-"));
  const included = join(directory, "src");
  const excluded = join(directory, "excluded");
  const source = [
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    "const sheet = css`.card--${(p: { size: 'wide' }) => p.size} {}`;",
  ].join("\n");
  const first = join(included, "first.ts");
  const added = join(included, "added.ts");
  const ignored = join(excluded, "ignored.ts");
  const api = new API({ cwd: directory });
  const report = vi.fn<(message: string) => void>();
  const projects = new CheckerProjects(
    () => api,
    () => directory,
    report,
  );
  const resolve = (path: string) =>
    projects.resolve(
      path,
      source,
      projectCssWithInterpolations(source, { ...createBabelEmbeddedOptions(path), host: "js" }),
      new Map(),
    );
  try {
    mkdirSync(included);
    mkdirSync(excluded);
    writeFileSync(join(directory, "tsconfig.json"), '{"include":["src/**/*.ts"]}');
    writeFileSync(first, source);
    writeFileSync(ignored, source);

    expect(resolve(first)).toContainEqual(expect.objectContaining({ value: "wide" }));
    expect(resolve(ignored)).toEqual([]);

    writeFileSync(added, source);
    projects.invalidate(true);

    expect(resolve(added)).toContainEqual(expect.objectContaining({ value: "wide" }));

    unlinkSync(added);
    projects.invalidate(true);

    expect(resolve(added)).toEqual([]);

    writeFileSync(join(directory, "tsconfig.json"), '{"compilerOptions":{"strict":"invalid"}}');
    projects.invalidate(true);

    expect(resolve(first)).toEqual([]);
    expect(report).toHaveBeenCalledWith(expect.stringContaining("Cannot load TypeScript project"));
  } finally {
    projects.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});

test.each(["initial", "updated", "replaced"] as const)(
  "disposes a %s snapshot when project creation throws",
  (stage) => {
    const directory = mkdtempSync(join(tmpdir(), "cssdoc-checker-failure-"));
    const path = join(directory, "fixture.ts");
    const dependency = join(directory, "dependency.ts");
    const source = [
      "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
      "const sheet = css`.card--${(p: { size: 'wide' }) => p.size} {}`;",
    ].join("\n");
    const projection = projectCssWithInterpolations(source, {
      ...createBabelEmbeddedOptions(path),
      host: "js",
    });
    const api = new API({ cwd: directory });
    const report = vi.fn<(message: string) => void>();
    const projects = new CheckerProjects(
      () => api,
      () => directory,
      report,
    );
    const failedSnapshots: Snapshot[] = [];
    let restore: (() => void) | undefined;
    try {
      writeFileSync(join(directory, "tsconfig.json"), "{}");
      writeFileSync(path, source);
      writeFileSync(dependency, "export const value = 1;");
      if (stage !== "initial") {
        projects.resolve(path, source, projection, new Map());
      }

      expect(projects.active).toBe(stage !== "initial");

      if (stage === "replaced") projects.invalidate();
      const getProject = vi
        .spyOn(Snapshot.prototype, "getConfiguredProject")
        .mockImplementation(function failProject(this: Snapshot) {
          failedSnapshots.push(this);
          throw new Error("compiler project failed");
        });
      restore = () => getProject.mockRestore();
      const overlays = new Map(
        stage === "updated" ? [[dependency, "export const value = 2;"]] : [],
      );

      expect(() => projects.resolve(path, source, projection, overlays)).toThrow(
        "compiler project failed",
      );
      expect(failedSnapshots.map((snapshot) => snapshot.isDisposed())).toEqual([true]);
      expect(projects.active).toBe(stage !== "initial");

      restore();

      expect(projects.resolve(path, source, projection, overlays)).toContainEqual(
        expect.objectContaining({ value: "wide" }),
      );
    } finally {
      restore?.();
      projects.dispose();
      rmSync(directory, { recursive: true, force: true });
    }
  },
);
