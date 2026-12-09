import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import {
  findUnselectedLegacyConfigs,
  inspectMigrationConfigCoverage,
  resolveMigrationProjectPath,
} from "../../src/migrate.ts";
import * as utf8 from "../../src/read-utf8.ts";
import { withProject } from "./project.ts";

test("finds unselected legacy configs in selected and governing extends graphs", () => {
  withProject((root) => {
    mkdirSync(join(root, "src"));
    writeFileSync(join(root, "shared.json"), "{}");
    writeFileSync(join(root, "cssdoc.json"), '{"extends":["./shared.json"]}');
    writeFileSync(join(root, "src", "entry.css"), ".x {}");

    expect(findUnselectedLegacyConfigs(root, ["cssdoc.json"], ["src/entry.css"])).toEqual([
      "shared.json",
    ]);
    expect(
      findUnselectedLegacyConfigs(root, ["shared.json", "cssdoc.json"], ["src/entry.css"]),
    ).toEqual([]);
    expect(findUnselectedLegacyConfigs(root, [], ["src/entry.css"])).toEqual([
      "cssdoc.json",
      "shared.json",
    ]);

    writeFileSync(join(root, "shared.json"), '{"configVersion":1}');

    expect(findUnselectedLegacyConfigs(root, ["cssdoc.json"], ["src/entry.css"])).toEqual([]);

    const { dependencies } = inspectMigrationConfigCoverage(
      root,
      ["cssdoc.json"],
      ["src/entry.css"],
    );

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0]?.path).toBe(join(realpathSync(root), "shared.json"));
    expect(dependencies[0]?.sha256).toHaveLength(64);
  });
});

test("validates the project root and sources without a governing config", () => {
  withProject((root) => {
    writeFileSync(join(root, "entry.css"), ".x {}");

    expect(resolveMigrationProjectPath(root, "entry.css").relative).toBe("entry.css");
    expect(() => resolveMigrationProjectPath(join(root, "entry.css"), "entry.css")).toThrow(
      "Migration root must be a directory",
    );
    expect(inspectMigrationConfigCoverage(root, [], ["entry.css"])).toEqual({
      legacy: [],
      dependencies: [],
    });
  });
});

test("deduplicates shared governing configs and detects changes between graph reads", () => {
  withProject((root) => {
    writeFileSync(join(root, "common.json"), '{"configVersion":1}');
    writeFileSync(join(root, "other.json"), '{"configVersion":1}');
    writeFileSync(
      join(root, "first.json"),
      '{"configVersion":1,"extends":["./other.json","./common.json"]}',
    );
    writeFileSync(join(root, "second.json"), '{"configVersion":1,"extends":["./common.json"]}');

    const coverage = inspectMigrationConfigCoverage(root, ["first.json", "second.json"], []);

    expect(coverage.dependencies.map(({ path }) => path)).toEqual([
      join(realpathSync(root), "common.json"),
      join(realpathSync(root), "other.json"),
    ]);

    const original = utf8.readUtf8File;
    let reads = 0;
    const spy = vi.spyOn(utf8, "readUtf8File").mockImplementation((path) => {
      if (path === join(realpathSync(root), "common.json") && ++reads === 2) {
        writeFileSync(path, '{"configVersion":1,"rules":{}}');
      }
      return original(path);
    });
    try {
      expect(() => inspectMigrationConfigCoverage(root, ["first.json", "second.json"], [])).toThrow(
        "Config changed during migration preflight",
      );
    } finally {
      spy.mockRestore();
    }
  });
});

test("rejects malformed or circular inherited config graphs", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{"extends":["./shared.json"]}');
    writeFileSync(join(root, "shared.json"), '{"extends":["./cssdoc.json"]}');

    expect(() => findUnselectedLegacyConfigs(root, ["cssdoc.json"], [])).toThrow(
      "Circular config extends",
    );

    writeFileSync(join(root, "shared.json"), "{");

    expect(() => findUnselectedLegacyConfigs(root, ["cssdoc.json"], [])).toThrow(
      "Cannot parse config",
    );
  });
});
