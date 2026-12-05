import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test, vi } from "vite-plus/test";

import { usageDiagnostics } from "../../src/service/usage.ts";

vi.mock(import("@cssdoc/providers"), async (importOriginal) => ({
  ...(await importOriginal()),
  checkClassUsage: () => [
    { aspect: "modifier", rule: "custom-rule", message: "Custom diagnostic", severity: "warning" },
  ],
}));

test("usage diagnostics preserve unknown rule IDs without inventing documentation URLs", () => {
  const index = createIndex("/** @component card */ .card {}");
  const scope = { dir: "", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} };
  const diagnostics = usageDiagnostics(
    '<div class="card"></div>',
    scope,
    new Set(),
    DEFAULT_RULE_SEVERITIES,
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ code: "custom-rule", message: "Custom diagnostic" });
  expect(diagnostics[0]).not.toHaveProperty("codeDescription");
});
