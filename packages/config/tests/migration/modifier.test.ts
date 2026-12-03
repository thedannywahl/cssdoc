import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";

test("reports standalone interaction and alias tags for CSS-backed migration", () => {
  const source = [
    "/**",
    " * @component button",
    " * @interaction Script toggles the busy state.",
    " * @alias .button--subtle maps to .button--quiet.",
    " */",
    ".button {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  const issues = result.report.files[0]?.issues ?? [];
  expect(issues).toHaveLength(2);
  expect(issues.map(({ code }) => code)).toEqual([
    "ambiguous-legacy-syntax",
    "ambiguous-legacy-syntax",
  ]);
  expect(issues[0]?.reason.includes('"{@interaction}"')).toBe(true);
  expect(issues[1]?.reason.includes('"{@alias target}"')).toBe(true);
});

test.each(["interaction", "global"])(
  "migrates a legacy modifier %s marker to header metadata",
  (marker) => {
    const source = [
      "/**",
      " * @component button - Button.",
      ` * @modifier .button--busy - @${marker} Toggled by JavaScript.`,
      " */",
      ".button {}",
      ".button--busy {}",
    ].join("\n");
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "src/button.css",
    });

    expect(result.content).toContain(
      `@modifier .button--busy {@${marker}} - Toggled by JavaScript.`,
    );
    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    const after = parseCssDocs(result.content)[0]?.modifiers.find(
      ({ name }) => name === "button--busy",
    );
    expect(after).toMatchObject({ [marker]: true, description: "Toggled by JavaScript." });
    const rerun = migrateCssDocDirectivesText(result.content, {
      sourceVersion: "0.20.x",
      path: "src/button.css",
    });
    expect(rerun.content).toBe(result.content);
  },
);

test("migrates a modifier flag with no prose without leaving an empty divider", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy - @interaction\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain("@modifier .button--busy {@interaction}\n");
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.map(({ code }) => code)).toEqual([
    "post-migration-warning",
  ]);
  expect(result.report.files[0]?.issues[0]?.reason).toContain(".button--busy");
  expect(parseCssDocs(result.content)[0]?.modifiers[0]).toMatchObject({ interaction: true });
});

test("migrates an inline effect only when both CSS-backed endpoints are unique", () => {
  const source = [
    "/**",
    " * @component table - Table.",
    " * @modifier .table--stacked - @affects cell.before - Adds a label.",
    " */",
    ".table {}",
    ".table--stacked {}",
    "/** @component cell - Cell. */",
    ".cell::before {}",
  ].join("\n");
  const options = { sourceVersion: "0.20.x" as const, path: "table.css" };
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.content).toContain(
    "@modifier .table--stacked\n * @affects modifier(.table--stacked) -> cell#pseudo-element(::before) - Adds a label.",
  );
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.map(({ code }) => code)).toEqual([
    "post-migration-warning",
    "post-migration-warning",
  ]);
  expect(result.report.files[0]?.issues[0]?.reason).toContain("::before");
  expect(result.report.files[0]?.issues[1]?.reason).toContain(".table--stacked");
  expect(parseCssDocs(result.content)[0].modifiers[0].affects).toEqual([
    { target: "cell#pseudo-element(::before)", description: "Adds a label." },
  ]);
  expect(migrateCssDocDirectivesText(result.content, options).content).toBe(result.content);
});

test("reports an unresolvable legacy inline effect without changing it", () => {
  const source = `/** @component table - Table.
 * @modifier .table--stacked - @affects cell.before - Adds a label.
 */
.table--stacked {}
/** @component cell - Cell. */
.cell {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "table.css",
  });
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "ambiguous-legacy-syntax" })],
  });
});

test("does not interpret modifier prose as legacy metadata when the header has metadata", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy {@global} - @interaction is prose.\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("migrates a modifier flag whose description starts on the next line", () => {
  const source = [
    "/**",
    " * @component button - Button.",
    " * @modifier .button--busy - @interaction",
    " *   Toggled by JavaScript.",
    " */",
    ".button--busy {}",
  ].join("\r\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain(
    "@modifier .button--busy {@interaction} - \r\n *   Toggled by JavaScript.",
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  const after = parseCssDocs(result.content)[0]?.modifiers.find(
    ({ name }) => name === "button--busy",
  );
  expect(after).toMatchObject({ interaction: true, description: "Toggled by JavaScript." });
});

test("migrates a legacy modifier flag followed directly by punctuation", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy - @interaction: toggled.\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain("@modifier .button--busy {@interaction} - : toggled.");
  expect(parseCssDocs(result.content)[0]?.modifiers[0]).toMatchObject({
    interaction: true,
    description: ": toggled.",
  });
});

test("migrates a bare legacy modifier deprecation marker without guessing guidance", () => {
  const source = [
    "/** @component button - Button.",
    " * @modifier .button--old - @deprecated",
    " */",
    ".button {}",
    ".button--old {}",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x" as const, path: "src/button.css" };
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(result.content).toContain("@modifier .button--old {@deprecated}\r\n");
  expect(parseCssDocs(result.content)[0].modifiers[0]).toMatchObject({ deprecated: {} });
  expect(migrateCssDocDirectivesText(result.content, options).content).toBe(result.content);
});
