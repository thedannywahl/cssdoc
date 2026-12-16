import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import * as ts from "typescript-checker";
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

  const services: ts.LanguageService[] = [];
  const createLanguageService = vi.fn<typeof ts.createLanguageService>((...args) => {
    const service = ts.createLanguageService(...args);
    services.push(service);
    return service;
  });

  const compiler = { ...ts, createLanguageService };
  const loadCompiler = vi.fn<() => typeof ts>(() => compiler);
  const report = vi.fn<(message: string) => void>();
  const projects = new CheckerProjects(loadCompiler, () => directory, report);
  const values = (overlays: ReadonlyMap<string, string> = new Map()) => {
    const result = projects.resolve(path, source, projection, overlays);
    const range = result[0];
    return range?.kind === "literals" ? [...range.values].sort() : [];
  };
  try {
    writeFileSync(path, source);
    writeFileSync(types, "export type Size = 'sm' | 'lg';");

    expect(values()).toEqual([]);
    expect(loadCompiler).not.toHaveBeenCalled();

    writeFileSync(config, JSON.stringify({ compilerOptions: { strict: true } }));

    expect(values()).toEqual(["lg", "sm"]);

    const service = services[0];
    const program = service?.getProgram();

    expect(values()).toEqual(["lg", "sm"]);
    expect(service?.getProgram()).toBe(program);
    expect(values(new Map([[types, "export type Size = 'md' | 'xl';"]]))).toEqual(["md", "xl"]);
    expect(values()).toEqual(["lg", "sm"]);
    expect(createLanguageService).toHaveBeenCalledOnce();

    writeFileSync(types, "export type Size = 'xs' | 'xxl';");
    projects.invalidate();

    expect(values()).toEqual(["xs", "xxl"]);

    projects.retain([]);

    expect(values()).toEqual(["xs", "xxl"]);
    expect(createLanguageService).toHaveBeenCalledTimes(2);
    expect(report).not.toHaveBeenCalled();
  } finally {
    projects.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});
