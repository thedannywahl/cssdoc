import { expect } from "vite-plus/test";

import type { migrateCssDocDirectivesText } from "../../src/migrate.ts";

export function expectUnchangedNeedsReview(
  result: ReturnType<typeof migrateCssDocDirectivesText>,
  source: string,
  code?: string,
): void {
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    ...(code === undefined ? {} : { issues: [expect.objectContaining({ code })] }),
  });
}
