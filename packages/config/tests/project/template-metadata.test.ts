import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ArkErrors, validateCssDocModelSnapshot } from "@cssdoc/core/schema";
import { expect, test } from "vite-plus/test";

import { renderJson } from "../../../../emitters/json/src/index.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { loadProject } from "../../src/project/load.ts";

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
