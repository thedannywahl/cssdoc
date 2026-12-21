import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as indexApi from "@cssdoc/index";
import { expect, test, vi } from "vite-plus/test";

import { renderPage } from "../../../../emitters/html/src/index.ts";
import { renderJson } from "../../../../emitters/json/src/index.ts";
import { renderLlms } from "../../../../emitters/llms/src/index.ts";
import { renderEntry } from "../../../../emitters/markdown/src/index.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { createProjectLoader } from "../../src/project/load.ts";
import { createProjectTemplateLinker } from "../../src/project/template-linking.ts";

test("clears cached links when project evidence is incomplete or unusable", () => {
  const index = indexApi.createIndex("/** @component card */ .card {}");
  const source = {
    sourceKey: "card.ts",
    index,
    templateEvidenceAvailable: true,
    templates: {
      imports: [
        {
          importedName: "Button",
          specifier: "./button",
          owner: index.entries[0],
          start: 0,
          end: 1,
        },
      ],
      exports: [],
    },
  };
  const resolve = vi.spyOn(indexApi, "resolveTemplateImports");
  const link = createProjectTemplateLinker();
  try {
    link([source], true);
    link([source], true);

    expect(resolve).toHaveBeenCalledOnce();

    for (const [sources, complete] of [
      [[source], false],
      [[{ ...source, templateEvidenceAvailable: false }], true],
      [[{ ...source, sourceKey: "../card.ts" }], true],
      [[{ ...source, templates: undefined }], true],
    ] as const) {
      expect(link(sources, complete)).toEqual([{ sourceKey: sources[0].sourceKey, index }]);

      link([source], true);
    }

    expect(resolve).toHaveBeenCalledTimes(5);
  } finally {
    resolve.mockRestore();
  }
});

test("resolves standalone imported statements against documented composition templates", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-composition-link-"));
  const resolve = vi.spyOn(indexApi, "resolveTemplateImports");
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(
      join(root, "shared.ts"),
      "/** @component shared */ export const shared = css`.shared { --tone: red; }`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      'import { shared } from "./shared"; /** @component card */ const Card = styled.div`${shared};`;',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const project = load(config);

    expect(project.messages).toEqual([]);
    expect(resolve).toHaveBeenCalledOnce();
    expect(resolve.mock.results[0].value).toMatchObject([
      {
        status: "resolved",
        sourceKey: "card.ts",
        targetSourceKey: "shared.ts",
        reference: { context: "statement", owner: { name: "card" } },
        target: { kind: "composition", entry: { name: "shared" } },
      },
    ]);
  } finally {
    resolve.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("propagates local and imported composition properties without leaking private origins", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-composition-properties-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    const shared = [
      "/** @component shared",
      " * @property --tone - Shared tone.",
      " */",
      "export const shared = css`@property --tone { syntax: '<color>'; inherits: false; initial-value: red; }`;",
    ].join("\n");
    const card = [
      'import { shared } from "./shared";',
      "/** @component secret {@private}",
      " * @property --secret - Hidden.",
      " */",
      "const secret = css`@property --secret { syntax: '*'; inherits: true; }`;",
      "/** @component card */",
      "const Card = styled.div`",
      "  ${shared};",
      "  ${secret};",
      "`;",
    ].join("\n");
    writeFileSync(join(root, "shared.ts"), shared);
    writeFileSync(join(root, "card.ts"), card);
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const first = load(config);
    const cardEntry = (project: ReturnType<typeof load>) =>
      project.workspace.sources
        .find(({ sourceKey }) => sourceKey === "card.ts")!
        .index.entries.find(({ name }) => name === "card")!;

    expect(first.messages).toEqual([]);
    expect(cardEntry(first).cssPropertiesDeclared).toMatchObject([
      { name: "--secret", composedFrom: [{ name: "secret", sourceKey: "card.ts" }] },
      { name: "--tone", composedFrom: [{ name: "shared", sourceKey: "shared.ts" }] },
    ]);

    const output = renderJson(first);

    expect(output).toContain("--tone");
    expect(output).not.toContain("--secret");
    expect(output).not.toContain('"name": "secret"');

    for (const rendered of [
      renderEntry(cardEntry(first), { lookupFor: first.lookupFor }),
      renderPage(cardEntry(first), { lookupFor: first.lookupFor }),
      renderLlms(first),
    ]) {
      expect(rendered).toContain("--tone");
      expect(rendered).not.toContain("--secret");
    }

    const changed = load(
      config,
      new Map([[join(root, "shared.ts"), shared.replaceAll("--tone", "--color")]]),
    );

    expect(cardEntry(changed).cssPropertiesDeclared.map(({ name }) => name)).toEqual([
      "--color",
      "--secret",
    ]);
    expect(cardEntry(load(config)).cssPropertiesDeclared.map(({ name }) => name)).toEqual([
      "--secret",
      "--tone",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refreshes transitive compositions and removes them when composition evidence disappears", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-composition-transitive-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    const base = [
      "/** @component base",
      " * @property --tone - Tone.",
      " */",
      "export const base = css`@property --tone { syntax: '*'; inherits: true; }`;",
    ].join("\n");
    const middle =
      'import { base } from "./base"; /** @component middle */ export const middle = css`${base};`;';
    const card =
      'import { middle } from "./middle"; /** @component card */ const Card = styled.div`${middle};`;';
    for (const [file, contents] of [
      ["base.ts", base],
      ["middle.ts", middle],
      ["card.ts", card],
    ]) {
      writeFileSync(join(root, file), contents);
    }
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const properties = (project: ReturnType<typeof load>) =>
      project.workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")!.index.entries[0]
        .cssPropertiesDeclared;

    expect(properties(load(config))).toMatchObject([
      { name: "--tone", composedFrom: [{ name: "middle" }, { name: "base" }] },
    ]);

    const changed = load(
      config,
      new Map([[join(root, "base.ts"), base.replaceAll("--tone", "--color")]]),
    );

    expect(properties(changed).map(({ name }) => name)).toEqual(["--color"]);

    const withoutComposition = load(
      config,
      new Map([
        [join(root, "middle.ts"), middle.replace("${base};", "")],
        [join(root, "card.ts"), card.replace("${middle};", "")],
      ]),
    );

    expect(properties(withoutComposition)).toEqual([]);
    expect(properties(load(config)).map(({ name }) => name)).toEqual(["--tone"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("relinks changed templates and their importers without relinking unrelated sources", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-template-link-cache-"));
  const resolve = vi.spyOn(indexApi, "resolveTemplateImports");
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.{js,ts}"]}');
    writeFileSync(
      join(root, "button.ts"),
      "/** @component button */ export const Button = styled.div`.button {}`;",
    );
    writeFileSync(
      join(root, "other.ts"),
      "/** @component other */ export const Other = styled.div`.other {}`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      'import { Button } from "./button"; /** @component card */ const Card = styled.div`${Button} .card {}`;',
    );
    writeFileSync(
      join(root, "panel.ts"),
      'import { Other } from "./other"; /** @component panel */ const Panel = styled.div`${Other} .panel {}`;',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const context = (project: ReturnType<typeof load>, key: string) =>
      project.workspace.sources.find(({ sourceKey }) => sourceKey === key)?.index.entries[0]
        .selectorContexts;
    const first = load(config);

    expect(context(first, "card.ts")).toMatchObject([{ target: { name: "button" } }]);
    expect(context(first, "panel.ts")).toMatchObject([{ target: { name: "other" } }]);
    expect(resolve).toHaveBeenCalledOnce();

    context(first, "card.ts")![0].target.name = "mutated";

    expect(context(load(config), "card.ts")?.[0].target.name).toBe("button");
    expect(resolve).toHaveBeenCalledOnce();

    const edited = load(
      config,
      new Map([
        [
          join(root, "other.ts"),
          "/** @component updated */ export const Other = styled.div`.updated {}`;",
        ],
      ]),
    );

    expect(context(edited, "panel.ts")).toMatchObject([{ target: { name: "updated" } }]);
    expect(context(edited, "card.ts")).toMatchObject([{ target: { name: "button" } }]);
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(
      resolve.mock.calls[1][0]
        .filter((module) => module.imports.length)
        .map((module) => module.sourceKey),
    ).toEqual(["panel.ts"]);

    const undocumented = load(
      config,
      new Map([[join(root, "other.ts"), "export const Other = styled.div`.other {}`;"]]),
    );

    expect(context(undocumented, "panel.ts")).toBeUndefined();
    expect(context(load(config), "panel.ts")).toMatchObject([{ target: { name: "other" } }]);

    writeFileSync(
      join(root, "button.js"),
      "/** @component alternate */ export const Button = styled.div`.alternate {}`;",
    );

    expect(context(load(config), "card.ts")).toBeUndefined();

    unlinkSync(join(root, "button.js"));

    expect(context(load(config), "card.ts")).toMatchObject([{ target: { name: "button" } }]);
  } finally {
    resolve.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("custom template module resolvers are rerun even when sources don't change", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-template-link-resolver-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(
      join(root, "button.ts"),
      "/** @component button */ export const Button = styled.div`.button {}`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      'import { Button } from "@ui/button"; /** @component card */ const Card = styled.div`${Button} .card {}`;',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    let target: string | undefined = "button.ts";
    const load = createProjectLoader({
      embedded: createOxcEmbeddedOptions,
      resolveTemplateModule: () => target,
    });

    const context = () =>
      load(config).workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")?.index
        .entries[0].selectorContexts;

    expect(context()).toHaveLength(1);

    target = undefined;

    expect(context()).toBeUndefined();

    target = "button.ts";

    expect(context()).toHaveLength(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reuses unchanged source parses and links in projects larger than 256 sources", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-large-template-cache-"));
  const resolve = vi.spyOn(indexApi, "resolveTemplateImports");
  const embedded = vi.fn<typeof createOxcEmbeddedOptions>(createOxcEmbeddedOptions);
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    for (let index = 0; index < 260; index++) {
      writeFileSync(join(root, `unused-${index}.ts`), `const value${index} = ${index};`);
    }
    writeFileSync(
      join(root, "button.ts"),
      "/** @component button */ export const Button = styled.div`.button {}`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      'import { Button } from "./button"; /** @component card */ const Card = styled.div`${Button} .card {}`;',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded });
    const context = (project: ReturnType<typeof load>) =>
      project.workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")?.index.entries[0]
        .selectorContexts;

    expect(context(load(config))).toMatchObject([{ target: { name: "button" } }]);
    expect(embedded).toHaveBeenCalledTimes(262);
    expect(resolve).toHaveBeenCalledOnce();

    expect(context(load(config))).toMatchObject([{ target: { name: "button" } }]);
    expect(embedded).toHaveBeenCalledTimes(262);
    expect(resolve).toHaveBeenCalledOnce();

    const edited = load(
      config,
      new Map([
        [
          join(root, "button.ts"),
          "/** @component updated */ export const Button = styled.div`.updated {}`;",
        ],
      ]),
    );

    expect(context(edited)).toMatchObject([{ target: { name: "updated" } }]);
    expect(embedded).toHaveBeenCalledTimes(263);
    expect(
      resolve.mock.calls[1][0]
        .filter((module) => module.imports.length)
        .map((module) => module.sourceKey),
    ).toEqual(["card.ts"]);
  } finally {
    resolve.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("releases cached sources when discovery or the active project changes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-cache-lifecycle-"));
  const embedded = vi.fn<typeof createOxcEmbeddedOptions>(createOxcEmbeddedOptions);
  try {
    const other = join(root, "other");
    mkdirSync(other);
    for (const dir of [root, other]) {
      writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
      writeFileSync(join(dir, "card.ts"), "const Card = styled.div`color:red;`;");
    }
    const first = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const second = CssDocConfigFile.loadFile(join(other, "cssdoc.json"));
    const load = createProjectLoader({ embedded });
    load(first);

    expect(embedded).toHaveBeenCalledOnce();

    unlinkSync(join(root, "card.ts"));
    load(first);
    writeFileSync(join(root, "card.ts"), "const Card = styled.div`color:red;`;");
    load(first);

    expect(embedded).toHaveBeenCalledTimes(2);

    load(second);
    load(first);

    expect(embedded).toHaveBeenCalledTimes(4);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
