import { lintCssDocsFromSource } from "@cssdoc/embedded";
import { expect, test, vi } from "vite-plus/test";

import { createBabelEmbeddedOptions } from "../src/babel.ts";
import { createOxcEmbeddedOptions } from "../src/oxc.ts";

test.each([createOxcEmbeddedOptions, createBabelEmbeddedOptions])(
  "reports only enabled, unsuppressed local selector evidence",
  (create) => {
    const source = [
      'const label = "😀";',
      "const Missing = styled.button`color: red;`;",
      "/** @component known {@private} */",
      "const Known = styled.div`color: blue;`;",
      "const Card = styled.div`",
      "  /* cssdoc-disable-next-line undocumented-template-selector */",
      "  ${Missing}:hover .card {}",
      "  ${Missing}:focus .card { color: ${Missing}; }",
      "  ${Known}:hover .card {}",
      "`;",
    ].join("\r\n");
    const adapter = create("fixture.ts");
    const find = vi.fn<typeof adapter.findUndocumentedSelectorReferences>(
      adapter.findUndocumentedSelectorReferences,
    );
    const options = { ...adapter, host: "js" as const, findUndocumentedSelectorReferences: find };

    expect(
      lintCssDocsFromSource(source, options).some(
        (item) => item.rule === "undocumented-template-selector",
      ),
    ).toBe(false);
    expect(find).not.toHaveBeenCalled();

    for (const severity of ["warn", "error"] as const) {
      const diagnostics = lintCssDocsFromSource(source, {
        ...options,
        rules: { "undocumented-template-selector": severity },
      }).filter((item) => item.rule === "undocumented-template-selector");

      expect(diagnostics).toHaveLength(1);
      expect(diagnostics[0]).toMatchObject({
        severity: severity === "warn" ? "warning" : "error",
        span: { start: { line: 8, column: 3 }, end: { line: 8, column: 13 } },
      });
    }
  },
);
