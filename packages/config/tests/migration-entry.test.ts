import { expect, test } from "vite-plus/test";

import * as config from "../src/index.ts";
import * as migration from "../src/migrate.ts";

test("keeps migration APIs on their separate entry point", () => {
  expect(config).not.toHaveProperty("migrateConfigText");
  expect(config).not.toHaveProperty("migrateConfigFiles");
  expect(migration.migrateConfigText).toBeTypeOf("function");
  expect(migration.migrateConfigFiles).toBeTypeOf("function");
});
