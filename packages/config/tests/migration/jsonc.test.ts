import { parse } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import { migrateConfigText } from "../../src/migrate.ts";
import { removeValue, sourceKeyRange, sourceRange } from "../../src/migration/jsonc.ts";

test("reports a non-object configuration without inventing a source range", () => {
  const result = migrateConfigText("[]", { sourceVersion: "0.20.x", path: "cssdoc.json" });

  expect(result.content).toBe("[]");
  expect(result.report.files[0]?.issues[0]?.reason).toContain(
    "The config root must be a JSON object",
  );
  expect(result.report.files[0]?.issues[0]?.range).toBeUndefined();
});

test("returns no range for missing or numeric JSONC keys", () => {
  expect(sourceRange("{}", ["missing"])).toBeUndefined();
  expect(sourceRange("", ["missing"])).toBeUndefined();
  expect(sourceKeyRange('{"items":[1]}', ["items", 0])).toBeUndefined();
  expect(sourceKeyRange('{"items":[]}', ["missing"])).toBeUndefined();
});

test("removes array elements and retains unrelated JSONC values", () => {
  const result = removeValue('{"items":[1,2],"keep":true}', ["items", 0]);

  expect(parse(result)).toEqual({ items: [2], keep: true });
});
