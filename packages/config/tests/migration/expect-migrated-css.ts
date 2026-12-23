import { parseCssDocs } from "@cssdoc/core";
import { expect } from "vite-plus/test";

import type { migrateCssDocDirectivesText } from "../../src/migrate.ts";

export function expectMigratedCss(
  result: ReturnType<typeof migrateCssDocDirectivesText>,
): ReturnType<typeof parseCssDocs>[number] {
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });

  const entry = parseCssDocs(result.content)[0];
  if (entry === undefined) throw new Error("Missing migrated CSS documentation entry");
  return entry;
}
