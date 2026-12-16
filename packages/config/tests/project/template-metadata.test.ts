import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ArkErrors, validateCssDocModelSnapshot } from "@cssdoc/core/schema";
import { expect, test } from "vite-plus/test";

import { renderJson, writeJson } from "../../../../emitters/json/src/index.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { parseCssDocsFromSource } from "../../../embedded/src/index.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { loadProject } from "../../src/project/load.ts";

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
    expect(output).toContain('"name": "Card"');
    expect(output).toContain('"name": "visible"');
    expect(output).not.toContain("Hidden");
    expect(output).not.toContain("secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
