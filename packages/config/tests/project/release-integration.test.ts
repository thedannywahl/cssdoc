import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { highlightDocComments } from "@cssdoc/providers/highlighting";
import { expect, test } from "vite-plus/test";

import { renderPage } from "../../../../emitters/html/src/index.ts";
import { renderJson } from "../../../../emitters/json/src/index.ts";
import { renderLlms } from "../../../../emitters/llms/src/index.ts";
import { renderEntry } from "../../../../emitters/markdown/src/index.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { projectCss } from "../../../embedded/src/index.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { createProjectLoader } from "../../src/project/load.ts";

function writeFixture(root: string): string {
  writeFileSync(
    join(root, "cssdoc.json"),
    JSON.stringify({
      configVersion: 1,
      sources: ["card.ts"],
      providers: [{ id: "ui", path: "./provider.css" }],
      tagDefinitions: [
        {
          tagName: "priority",
          syntaxKind: "block",
          customBlock: {
            identity: "example/priority",
            revision: 1,
            placement: "header",
            value: { kind: "enum", values: ["high", "classified-priority"] },
            inlineTags: ["private"],
          },
        },
      ],
    }),
  );
  writeFileSync(join(root, "provider.css"), "/** @component base - Provider base. */ .base {}");
  const source = [
    "// 😀 UTF-16 offsets",
    "/** @component shared",
    " * @property --tone - Shared tone.",
    " */",
    "const shared = css`@property --tone { syntax: '*'; inherits: true; }`;",
    "/** @component card",
    " * @extends provider(ui)::component:base",
    " * @priority classified-priority {@private} - Secret priority.",
    " * @part .card__body {@as body} - Body.",
    " * @pseudo body::before - Decoration.",
    " * @cssstate body:disabled - Disabled.",
    " * @modifier .card__body--compact - Compact.",
    " */",
    "const card = css`",
    "  ${shared};",
    "  .card {}",
    "  .card__body::before {}",
    "  .card__body:disabled {}",
    "  .card__body--compact {}",
    "  .card__body--${variant} {}",
    "`;",
  ].join("\n");
  writeFileSync(join(root, "card.ts"), source);
  return source;
}

test("combines interpolation, providers, typed privacy, part surfaces, highlighting, and output", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-integration-"));
  try {
    const source = writeFixture(root);
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const project = createProjectLoader({ embedded: createOxcEmbeddedOptions })(config);
    const card = project.workspace.sources[0].index.entries.find((entry) => entry.name === "card")!;

    expect(project.messages).toEqual([]);
    expect(card.summary?.trim()).toBe("Provider base.");
    expect(card.customBlockData?.occurrences).toContainEqual(
      expect.objectContaining({ state: "valid", value: "classified-priority", private: true }),
    );

    const body = card.parts.find(({ name }) => name === "body");

    expect(body).toMatchObject({
      pseudoElements: [{ name: "before", description: "Decoration." }],
      states: [{ name: "disabled", description: "Disabled." }],
    });
    expect(body?.modifiers).toContainEqual(
      expect.objectContaining({ name: "card__body--compact", description: "Compact." }),
    );
    expect(body?.modifiers).toContainEqual(
      expect.objectContaining({ name: "card__body--*", pattern: true }),
    );
    expect(card.cssPropertiesDeclared).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "--tone" })]),
    );

    const tokens = highlightDocComments(
      projectCss(source, { host: "js" }),
      config.toConfiguration(),
    );

    expect(
      tokens.some(
        ({ start, end, role }) =>
          role === "argument" && source.slice(start, end) === "body::before",
      ),
    ).toBe(true);
    expect(
      tokens.some(
        ({ start, end, role }) =>
          role === "argument" && source.slice(start, end) === "body:disabled",
      ),
    ).toBe(true);

    for (const rendered of [
      renderEntry(card, { lookupFor: project.lookupFor }),
      renderPage(card, { lookupFor: project.lookupFor }),
      renderLlms(project),
      renderJson(project),
    ]) {
      expect(rendered).toContain("Decoration.");
      expect(rendered).toContain("Disabled.");
      expect(rendered).toContain("Compact.");
      expect(rendered).not.toContain("Secret priority.");
      expect(rendered).not.toContain("classified-priority");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
