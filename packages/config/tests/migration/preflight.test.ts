import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { findUnselectedLegacyConfigs, inspectMigrationConfigCoverage } from "../../src/migrate.ts";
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
