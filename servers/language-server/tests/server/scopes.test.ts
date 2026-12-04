import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createProjectLoader, CssDocConfigFile } from "@cssdoc/config";
import { expect, test, vi } from "vite-plus/test";

import { ScopeBuilder } from "../../src/server/scopes.ts";

test.each(["scss", "less"])(
  "indexes %s files when no project configuration exists",
  (extension) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-scope-"));
    try {
      const configFile = CssDocConfigFile.loadForFolder(dir);
      const file = join(dir, `card.${extension}`);
      const builder = new ScopeBuilder({
        loadProject: createProjectLoader(),
        documentOverrides: () => new Map(),
        reportProjectErrors: vi.fn<(path: string, messages: readonly string[]) => void>(),
        reportConfigErrors: vi.fn<(config: CssDocConfigFile) => void>(),
        readIndexable: () => "/** @component card */ .card {}",
        optionsFor: () => ({}),
        providerInputs: new Map(),
        console: {
          warn: vi.fn<(message: string) => void>(),
          error: vi.fn<(message: string) => void>(),
        },
      });

      const scope = builder.createScope({ dir, configFile, files: [file] });

      expect(scope.index.entries.map(({ name }) => name)).toEqual(["card"]);
      expect([...scope.definitionIndexes!()][0]?.entries[0]?.name).toBe("card");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("fallback definition indexes skip unreadable files and cache successful reads", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-scope-"));
  try {
    const configFile = CssDocConfigFile.loadForFolder(dir);
    const good = join(dir, "good.scss");
    const bad = join(dir, "bad.less");
    const warn = vi.fn<(message: string) => void>();
    const readIndexable = vi.fn<(path: string) => string>((path) => {
      if (path === bad) throw new Error("unreadable");
      return "/** @component card */ .card {}";
    });
    const builder = new ScopeBuilder({
      loadProject: createProjectLoader(),
      documentOverrides: () => new Map(),
      reportProjectErrors: vi.fn<(path: string, messages: readonly string[]) => void>(),
      reportConfigErrors: vi.fn<(config: CssDocConfigFile) => void>(),
      readIndexable,
      optionsFor: () => ({}),
      providerInputs: new Map(),
      console: { warn, error: vi.fn<(message: string) => void>() },
    });
    const scope = builder.createScope({ dir, configFile, files: [good, bad] });

    expect(scope.perFileOnly).toBe(true);
    expect(scope.index.entries).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Cannot index CSS"));
    expect([...scope.definitionIndexes!()].map((index) => index.entries[0]?.name)).toEqual([
      "card",
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(`Cannot index ${bad}`));

    const readsAfterFirstLookup = readIndexable.mock.calls.length;

    expect([...scope.definitionIndexes!()]).toHaveLength(1);
    expect(readIndexable.mock.calls.length - readsAfterFirstLookup).toBe(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
