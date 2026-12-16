import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ArkErrors, validateCssDocModelSnapshot } from "@cssdoc/core/schema";
import { expect, test } from "vite-plus/test";

import { renderPage } from "../../../../emitters/html/src/index.ts";
import { renderJson, writeJson } from "../../../../emitters/json/src/index.ts";
import { renderLlms } from "../../../../emitters/llms/src/index.ts";
import { renderEntry } from "../../../../emitters/markdown/src/render.ts";
import { toCem } from "../../../../generators/cem/src/index.ts";
import { htmlCustomData } from "../../../../generators/vscode-custom-data/src/index.ts";
import { createBabelEmbeddedOptions } from "../../../embedded-estree/src/babel.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { parseCssDocsFromSource, recoverCssDocsFromSource } from "../../../embedded/src/index.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { loadProject } from "../../src/project/load.ts";

test.each([createOxcEmbeddedOptions, createBabelEmbeddedOptions])(
  "recognizes generated component roots using parser ownership",
  (embedded) => {
    const source = [
      "// 😀",
      "/** @component card */",
      "export const Card = styled.div`",
      "color: var(--card-color);",
      "&:disabled { color: red; }",
      "& > .label { &:checked { color: red; } }",
      "`;",
      "/** @component shared */",
      "const shared = css`.shared {}`;",
      "/** @component secret {@private} */",
      "const Hidden = styled.div`/** @component visible */ .visible {}`;",
    ].join("\n");
    const options = { host: "js" as const, fileName: "fixture.ts", ...embedded("fixture.ts") };
    const entries = parseCssDocsFromSource(source, options);
    const recovered = recoverCssDocsFromSource(source, options);
    const card = entries.find((entry) => entry.name === "card")!;

    expect(card.className).toBeUndefined();
    expect(card.source?.binding?.name).toBe("Card");
    expect(card.states.map((state) => state.name)).toContain("disabled");
    expect(card.states.map((state) => state.name)).not.toContain("checked");
    expect(card.cssPropertiesConsumed.map((property) => property.name)).toContain("--card-color");

    for (const output of [
      renderPage(card),
      renderEntry(card),
      renderLlms([card]),
      renderJson([card]),
    ]) {
      expect(output).not.toContain("undefined");
      expect(output).not.toContain(".card");
    }

    expect(entries.find((entry) => entry.name === "shared")?.className).toBe(".shared");
    expect(entries.find((entry) => entry.name === "visible")?.source?.binding).toBeUndefined();
    expect(recovered.entries).toEqual(entries);
    expect(recovered.diagnostics).toEqual([]);
  },
);

test("direct embedded parsing applies ESTree host bindings", () => {
  const source = "/** @component card */ export const Card = styled.div`.card {}`;";
  const entries = parseCssDocsFromSource(source, {
    host: "js",
    fileName: "card.ts",
    ...createOxcEmbeddedOptions("card.ts"),
  });

  expect(entries[0].source?.binding).toEqual({
    name: "Card",
    kind: "component",
    exportedNames: ["Card"],
  });
  expect(
    parseCssDocsFromSource(source, {
      fileName: "card.ts",
      ...createOxcEmbeddedOptions("card.ts"),
    })[0].source?.binding?.name,
  ).toBe("Card");
});

test("direct JSON output retains public host bindings without disclosing private owners", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-direct-metadata-"));
  try {
    const css = [
      "/** @component card */ export const Card = styled.div`.card {}`;",
      "/** @component secret {@private} */",
      "const Hidden = styled.div`/** @component visible */ .visible {}`;",
    ].join("\n");
    const { modelPath } = writeJson({
      css,
      sourceKey: "card.ts",
      lang: "js",
      outDir: root,
      ...createOxcEmbeddedOptions("card.ts"),
    });
    const output = readFileSync(modelPath, "utf8");

    expect(output).toContain('"name": "Card"');
    expect(output).toContain('"name": "visible"');
    expect(output).not.toContain("Hidden");
    expect(output).not.toContain("secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("publishes binding metadata without revealing ambiguous private owners", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-template-metadata-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(
      join(root, "fixture.ts"),
      [
        "/** @component card */ export const Card = styled.div`color: red;`;",
        "/** @component secret {@private} */",
        "const Hidden = styled.div`/** @component visible */ .visible {}`;",
      ].join("\n"),
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const project = loadProject(config, { embedded: createOxcEmbeddedOptions });
    const output = renderJson(project);
    const snapshot: unknown = JSON.parse(output);

    expect(project.messages).toEqual([]);
    expect(validateCssDocModelSnapshot(snapshot)).not.toBeInstanceOf(ArkErrors);
    expect(project.workspace.sources[0].index.entries[0].className).toBeUndefined();
    expect(
      toCem(project).modules[0].declarations.find((entry) => entry.name === "card"),
    ).not.toHaveProperty("tagName");
    expect(
      htmlCustomData(project).globalAttributes[0].values.map((value) => value.name),
    ).not.toContain("card");
    expect(output).toContain('"name": "Card"');
    expect(output).toContain('"name": "visible"');
    expect(output).not.toContain("Hidden");
    expect(output).not.toContain("secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
