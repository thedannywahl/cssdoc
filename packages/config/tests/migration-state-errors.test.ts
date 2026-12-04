import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import { MigrationStateError, migrateConfigFiles } from "../src/migrate.ts";

const state = vi.hoisted(() => ({ failTarget: "" }));

vi.mock(import("node:fs"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    renameSync: (
      from: Parameters<typeof actual.renameSync>[0],
      to: Parameters<typeof actual.renameSync>[1],
    ) => {
      if (String(to) === state.failTarget) throw new Error("Injected rename failure");
      actual.renameSync(from, to);
    },
  };
});

test("keeps the original source when writing the journal fails", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-state-"));
  const config = join(root, "cssdoc.json");
  const journal = join(root, ".cssdoc-migration-journal.json");
  const source = '{ "rules": {} }\n';
  writeFileSync(config, source);
  state.failTarget = join(realpathSync(root), ".cssdoc-migration-journal.json");
  try {
    let caught: unknown;
    try {
      migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(MigrationStateError);
    expect(caught).toMatchObject({
      code: "journal-write-failed",
      path: ".cssdoc-migration-journal.json",
    });
    expect(existsSync(journal)).toBe(false);
    expect(readdirSync(root).some((name) => name.endsWith(".tmp"))).toBe(false);
    expect(readFileSync(config, "utf8")).toBe(source);
  } finally {
    state.failTarget = "";
    rmSync(root, { recursive: true, force: true });
  }
});

test("preserves the journal for recovery when writing the report fails", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-state-"));
  const config = join(root, "cssdoc.json");
  const journal = join(root, ".cssdoc-migration-journal.json");
  writeFileSync(config, '{ "rules": {} }\n');
  state.failTarget = join(realpathSync(root), ".cssdoc-migration-report.json");
  try {
    let caught: unknown;
    try {
      migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(MigrationStateError);
    expect(caught).toMatchObject({
      code: "report-write-failed",
      path: ".cssdoc-migration-report.json",
    });
    expect(existsSync(journal)).toBe(true);
    expect(readdirSync(root).some((name) => name.endsWith(".tmp"))).toBe(false);

    state.failTarget = "";
    const resumed = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });

    expect(resumed.report.files.map((entry) => entry.path)).toEqual(["cssdoc.json"]);
    expect(existsSync(journal)).toBe(false);
  } finally {
    state.failTarget = "";
    rmSync(root, { recursive: true, force: true });
  }
});
