import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import { parseReference } from "@cssdoc/core";
import type { JavaScriptCssScanner } from "@cssdoc/embedded";
import * as indexApi from "@cssdoc/index";
import { projectPublicModel, projectPublicSnapshot, resolveRecordReference } from "@cssdoc/index";
import { expect, test, vi } from "vite-plus/test";

import { buildHtml } from "../../../../emitters/html/src/index.ts";
import { renderJson, writeJson } from "../../../../emitters/json/src/index.ts";
import { renderLlms, writeLlms } from "../../../../emitters/llms/src/index.ts";
import { buildCssApi } from "../../../../emitters/markdown/src/build.ts";
import { toCem, writeCem } from "../../../../generators/cem/src/index.ts";
import { toDtcg, writeDtcg } from "../../../../generators/dtcg/src/index.ts";
import {
  cssCustomData,
  htmlCustomData,
  writeVscodeCustomData,
} from "../../../../generators/vscode-custom-data/src/index.ts";
import { emitCssApi } from "../../../../plugins/typedoc/src/emit.ts";
import { createOxcEmbeddedOptions } from "../../../embedded-estree/src/oxc.ts";
import { hoverForClass } from "../../../providers/src/index.ts";
import { CssDocConfigFile } from "../../src/CssDocConfigFile.ts";
import { loadProjectInputs } from "../../src/project/inputs.ts";
import { createProjectLoader, loadProject } from "../../src/project/load.ts";
import * as utf8 from "../../src/read-utf8.ts";

test("project inputs retain dynamic selector boundaries", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-interpolation-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["fixture.ts"]}');
    writeFileSync(
      join(root, "fixture.ts"),
      "const style = css`/** @component button */ .button {} .button--${size} { color: ${color}; }`;",
    );
    const project = loadProjectInputs(CssDocConfigFile.loadFile(join(root, "cssdoc.json")));

    expect(project.messages).toEqual([]);

    const entry = project.workspace.sources[0].index.entries[0];

    expect(entry.name).toBe("button");
    expect(entry.modifiers).toEqual([
      expect.objectContaining({ name: "button--*", pattern: true }),
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("generated provider CSS stays out of default workspace discovery", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-generated-provider-"));
  try {
    const generated = join(root, "formats", "components", "generated");
    mkdirSync(generated, { recursive: true });
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        providers: [{ id: "utilities", path: "./formats/components/generated/utilities.css" }],
      }),
    );
    writeFileSync(join(root, "component.css"), "/** @component card */ .card {}");
    writeFileSync(join(generated, "utilities.css"), "/** @component utility */ .utility {}");

    const project = loadProjectInputs(CssDocConfigFile.loadFile(join(root, "cssdoc.json")));

    expect(project.workspace.sources.map(({ sourceKey }) => sourceKey)).toEqual(["component.css"]);
    expect(
      project.providers
        .get("utilities")
        ?.sources.flatMap(({ index }) => index.entries.map(({ name }) => name)),
    ).toEqual(["utility"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project input records do not absorb subsequent embedded templates", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-template-boundary-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["fixture.ts"]}');
    writeFileSync(
      join(root, "fixture.ts"),
      "const first = css`/** @component card */ .card {}`;\nconst second = css`.card--foreign {}`;",
    );
    const project = loadProjectInputs(CssDocConfigFile.loadFile(join(root, "cssdoc.json")));

    expect(project.messages).toEqual([]);
    expect(project.workspace.sources[0].index.entries[0].modifiers).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders apply injected interpolation resolution to disk and live sources", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-resolver-"));
  const file = join(root, "fixture.js");
  const source = (size: string) =>
    `const size = "${size}"; const style = css\`/** @component card */ .card {} .card--\${size} {}\`;`;
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["fixture.js"]}');
    writeFileSync(file, source("big"));
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const scanJavaScript = vi.fn<JavaScriptCssScanner>((text) => {
      const start = text.indexOf("`") + 1;
      const end = text.lastIndexOf("`");
      const mask = text.indexOf("${size}");
      return {
        regions: [{ start, end, host: "js" as const, dialect: "css" as const }],
        masks: [{ start: mask, end: mask + "${size}".length }],
        comments: [],
      };
    });
    const embedded = () => ({
      scanJavaScript,
      resolveInterpolations: (
        text: string,
        projection: { interpolations: Array<{ start: number; end: number }> },
      ) =>
        projection.interpolations.map(({ start, end }) => ({
          start,
          end,
          kind: "literal" as const,
          value: text.includes('"small"') ? "small" : "big",
        })),
    });
    const load = createProjectLoader({ embedded });
    const disk = load(config);
    const live = load(config, new Map([[file, source("small")]]));
    const direct = loadProject(config, { embedded });

    expect(disk.messages).toEqual([]);
    expect(scanJavaScript).toHaveBeenCalledWith(source("big"), expect.arrayContaining(["css"]));
    expect(disk.workspace.sources[0].index.entries[0].modifiers[0].name).toBe("card--big");
    expect(live.workspace.sources[0].index.entries[0].modifiers[0].name).toBe("card--small");
    expect(direct.workspace.sources[0].index.entries[0].modifiers[0].name).toBe("card--big");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders report invalid injected interpolation ranges", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-resolver-error-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["fixture.js"]}');
    writeFileSync(join(root, "fixture.js"), "const style = css`/** @component card */ .card {}`;");
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const project = loadProject(config, {
      embedded: () => ({
        resolveInterpolations: () => [{ start: 0, end: 1, kind: "dynamic" }],
      }),
    });

    expect(project.workspace.complete).toBe(false);
    expect(project.messages).toEqual([
      expect.stringContaining("Resolved interpolation ranges must match scanner ranges exactly"),
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders link imported selector contexts and re-link live changes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-template-links-"));
  const cardFile = join(root, "card.ts");
  const buttonFile = join(root, "button.ts");
  const card = (name: string) =>
    `import { ${name} } from "./button";\n/** @component card */\nconst Card = styled.div\`\${${name}}:hover .card {}\`;`;
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(cardFile, card("Button"));
    writeFileSync(
      buttonFile,
      "/** @component button */\nexport const Button = styled.button`.button {}`;",
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const findCard = (project: ReturnType<typeof load>) =>
      project.workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")?.index.entries[0];
    const disk = load(config);

    expect(disk.messages).toEqual([]);
    expect(findCard(disk)?.source?.binding).toEqual({
      name: "Card",
      kind: "component",
      exportedNames: [],
    });

    const button = disk.workspace.sources.find(({ sourceKey }) => sourceKey === "button.ts");

    expect(button?.index.entries[0].source?.binding).toEqual({
      name: "Button",
      kind: "component",
      exportedNames: ["Button"],
    });
    expect(findCard(disk)?.selectorContexts).toMatchObject([
      { target: { name: "button", sourceKey: "button.ts" } },
    ]);

    const changed = load(config, new Map([[cardFile, card("Missing")]]));

    expect(findCard(changed)?.selectorContexts).toBeUndefined();
    expect(findCard(load(config))?.selectorContexts).toMatchObject([
      { target: { name: "button" } },
    ]);

    const hidden = load(
      config,
      new Map([
        [
          buttonFile,
          "/** @component button {@private} */\nexport const Button = styled.button`.button {}`;",
        ],
      ]),
    );

    expect(findCard(hidden)?.selectorContexts).toHaveLength(1);

    const publicEntries = projectPublicSnapshot(
      hidden.workspace.sources.flatMap((source) => source.index.entries),
    );

    expect(publicEntries.find(({ name }) => name === "card")?.selectorContexts).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders retain same-file and imported selector contexts together", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-local-selectors-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(
      join(root, "button.ts"),
      "/** @component button */\nexport const Button = styled.button`.button {}`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      [
        'import { Button } from "./button";',
        "/** @component icon */ const Icon = styled.div`.icon {}`;",
        "/** @component card */ const Card = styled.div`${Icon}:hover ${Button} .card {}`;",
      ].join("\n"),
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
    const project = load(config);
    const card = project.workspace.sources
      .find(({ sourceKey }) => sourceKey === "card.ts")
      ?.index.entries.find(({ name }) => name === "card");

    expect(project.messages).toEqual([]);
    expect(card?.selectorContexts?.map(({ target }) => [target.name, target.sourceKey])).toEqual([
      ["icon", "card.ts"],
      ["button", "button.ts"],
    ]);
    expect(
      load(config)
        .workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")
        ?.index.entries.find(({ name }) => name === "card")?.selectorContexts,
    ).toHaveLength(2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders report host selector analysis that changes record identities", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-local-selector-error-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["card.js"]}');
    writeFileSync(join(root, "card.js"), "const Card = css`/** @component card */ .card {}`;");
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const project = loadProject(config, {
      embedded: () => ({
        applyLocalSelectorContexts: (_source, _projection, entries) =>
          entries.map((entry) => ({ ...entry, name: "other" })),
      }),
    });

    expect(project.workspace.complete).toBe(false);
    expect(project.messages).toEqual([
      expect.stringContaining("Host analysis must preserve record identities and order"),
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test.each([
  [
    "cross-realm error",
    (): unknown => runInNewContext('new TypeError("analysis failed")'),
    "analysis failed",
  ],
  ["native error", (): unknown => new TypeError("analysis failed"), "analysis failed"],
  ["non-error", (): unknown => "analysis rejected", "analysis rejected"],
  [
    "error-like object",
    (): unknown => Object.setPrototypeOf({ message: "analysis failed" }, Error.prototype),
    "Error: analysis failed",
  ],
])("reports a project source %s from an embedded callback", (_kind, makeError, message) => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-callback-error-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["bad.js","good.css"]}');
    writeFileSync(join(root, "bad.js"), "const Card = css`/** @component card */ .card {}`;");
    writeFileSync(join(root, "good.css"), "/** @component good */ .good {}");
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const project = loadProjectInputs(config, config.toConfiguration(), () => {
      throw makeError();
    });

    expect(project.workspace.complete).toBe(false);
    expect(project.workspace.sources.map(({ sourceKey }) => sourceKey)).toEqual(["good.css"]);
    expect(project.messages).toEqual([`Cannot load project source "bad.js": ${message}`]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project loaders accept a host resolver for template module aliases", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-module-alias-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(
      join(root, "button.ts"),
      "/** @component button */ export const Button = styled.button`.button {}`;",
    );
    writeFileSync(
      join(root, "card.ts"),
      'import { Button } from "@ui/button"; /** @component card */ const Card = styled.div`${Button} .card {}`;',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));
    const options = {
      embedded: createOxcEmbeddedOptions,
      resolveTemplateModule: (_source: string, specifier: string) =>
        specifier === "@ui/button" ? "button.ts" : undefined,
    };
    const projects = [
      loadProject(config, options),
      createProjectLoader(options)(config),
      loadProject(config, { embedded: createOxcEmbeddedOptions }),
    ];
    const contexts = projects.map(
      (project) =>
        project.workspace.sources.find(({ sourceKey }) => sourceKey === "card.ts")?.index.entries[0]
          .selectorContexts,
    );

    expect(contexts[0]).toMatchObject([{ target: { name: "button", sourceKey: "button.ts" } }]);
    expect(contexts[1]).toEqual(contexts[0]);
    expect(contexts[2]).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project membership policy selects the same parent in model and generated pages", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-membership-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: ["components.css"],
        membership: { conflicts: "prefer-child", reciprocity: "require" },
      }),
    );
    writeFileSync(
      join(root, "components.css"),
      `/** @component first
 * @member child {@restricted}
 */ .first {}
/** @component second */ .second {}
/** @component child
 * @memberOf second
 */ .child {}`,
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const child = project.workspace.sources[0].index.entries.find(
      (entry) => entry.name === "child",
    );

    expect(child?.membership).toMatchObject({
      status: "resolved",
      parent: { name: "second" },
      restricted: false,
      conflict: true,
      missingReciprocity: true,
    });

    const markdown = join(root, "markdown");
    const html = join(root, "html");
    buildCssApi({ project, outDir: markdown, baseHref: "/api/" });
    buildHtml({ project, outDir: html });

    expect(readFileSync(join(markdown, "second.md"), "utf8")).toContain("[child](/api/child.md)");
    expect(readFileSync(join(markdown, "first.md"), "utf8")).not.toContain("[child]");
    expect(readFileSync(join(html, "second.html"), "utf8")).toContain('href="./child.html"');
    expect(readFileSync(join(html, "first.html"), "utf8")).not.toContain('href="./child.html"');
    expect(renderJson(project)).toContain('"missingReciprocity": true');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test.each([
  ["button", "cssdoc.json", "button", "Triggers an action.", "--button-radius"],
  ["tabs-bem", "cssdoc.json", "tabs", "A tabbed interface", "--tabs-gap"],
  ["tabs-bare", "cssdoc.jsonc", "tabs", "A tabbed interface", "--tabs-gap"],
  ["tabs-rscss", "cssdoc.json", "tabs", "A tabbed interface", "--tabs-gap"],
  ["x-banner", "cssdoc.jsonc", "x-banner", "A dismissible announcement", "--banner-bg"],
] as const)(
  "shared %s scenario produces consistent public emitter output",
  (scenario, config, name, summary, property) => {
    const example = fileURLToPath(new URL(`../../../../examples/${scenario}/`, import.meta.url));
    const outDir = mkdtempSync(join(tmpdir(), "cssdoc-example-outputs-"));
    try {
      const project = loadProject(CssDocConfigFile.loadFile(join(example, config)));

      expect(project.messages).toEqual([]);

      const markdown = buildCssApi({ project, outDir: join(outDir, "markdown") });
      const html = buildHtml({ project, outDir: join(outDir, "html") });
      const json = renderJson(project);
      const llms = renderLlms(project);
      const typedoc = emitCssApi({ project, outputDirectory: join(outDir, "typedoc") });

      expect(markdown.entries.map((entry) => entry.name)).toEqual([name]);
      expect(html.entries).toEqual(markdown.entries);
      expect(typedoc.entries).toEqual(markdown.entries);

      const serializedEntries = JSON.stringify(markdown.entries);
      const expectedEntries: unknown = JSON.parse(serializedEntries);

      expect(JSON.parse(json)).toMatchObject({ entries: expectedEntries });

      for (const output of [
        readFileSync(markdown.pages[0], "utf8"),
        readFileSync(html.pages[0], "utf8"),
        json,
        llms,
        readFileSync(typedoc.pages[0], "utf8"),
      ]) {
        expect(output).toContain(summary);
        expect(output).toContain(property);
      }
      const cem = toCem(project);
      const htmlData = htmlCustomData(project);

      expect(cem.modules[0].declarations[0].description).toContain(summary);
      expect(htmlData.globalAttributes[0].values[0].description).toContain(summary);

      const { index } = project.workspace.sources[0];

      expect(hoverForClass(name, name, index, "full")?.contents.includes(summary) ?? false).toBe(
        Boolean(index.componentForClass(name)),
      );
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  },
);

test.each([
  ["config-bem", "button--primary"],
  ["config-rscss", "-color-secondary"],
  ["config-bare", "primary"],
  ["config-cube", '[data-variant="primary"]'],
] as const)("%s guide project recognizes its documented modifier", (scenario, modifier) => {
  const example = fileURLToPath(new URL(`../../../../examples/${scenario}/`, import.meta.url));
  const config = CssDocConfigFile.loadFile(join(example, "cssdoc.jsonc"));

  expect(config.getErrorSummary()).toBe("");

  const project = loadProject(config);

  expect(project.messages).toEqual([]);
  expect(project.workspace.sources[0].index.isModifier("button", modifier)).toBe(true);
});

test("the shadow-part guide project exports its documented part", () => {
  const example = fileURLToPath(new URL("../../../../examples/x-toggle/", import.meta.url));
  const project = loadProject(CssDocConfigFile.loadFile(join(example, "cssdoc.json")));

  expect(project.messages).toEqual([]);

  const declaration = toCem(project).modules[0].declarations[0];

  expect(declaration.name).toBe("x-toggle");
  expect(declaration.cssParts.map((part) => part.name)).toContain("label");
});

test("public outputs share link and privacy projection while author hover retains private prose", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-projection-outputs-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["fixture.css"]}');
    writeFileSync(
      join(root, "fixture.css"),
      `/** @component card - See {@link component:button | Button}, {@link component:missing | Missing}, and {@link component:secret | Hidden}.
 * @remarks - Public remarks.
 * @remarks {@private} - Private remarks.
 * @example docs - Public example.
 * @example docs {@private} - Private example.
 * @property --card-color - Public color.
 */ .card {}
@property --card-color { syntax: "<color>"; inherits: false; initial-value: red; }
/** @component button - Public button. */ .button {}
/** @component secret {@private} - Internal record. */ .secret {}`,
    );
    const project = loadProject(CssDocConfigFile.loadFile(join(root, "cssdoc.json")));

    expect(project.messages).toEqual([]);

    const markdown = buildCssApi({ project, outDir: join(root, "markdown") });
    const html = buildHtml({ project, outDir: join(root, "html") });
    const typedoc = emitCssApi({ project, outputDirectory: join(root, "typedoc") });
    const json = renderJson(project);
    const llms = renderLlms(project);
    const publicOutputs = [
      readFileSync(join(root, "markdown", "card.md"), "utf8"),
      readFileSync(join(root, "html", "card.html"), "utf8"),
      readFileSync(join(root, "typedoc", "css", "card.md"), "utf8"),
      json,
      llms,
      JSON.stringify(toCem(project)),
      JSON.stringify(toDtcg(project)),
      JSON.stringify(cssCustomData(project)),
      JSON.stringify(htmlCustomData(project)),
    ];

    expect(markdown.entries.map(({ name }) => name)).toEqual(["button", "card"]);
    expect(html.entries).toEqual(markdown.entries);
    expect(typedoc.entries).toEqual(markdown.entries);

    for (const output of publicOutputs) {
      expect(output).not.toContain("Private remarks");
      expect(output).not.toContain("Private example");
      expect(output).not.toContain("Internal record");
      expect(output).not.toContain("secret");
    }
    for (const output of publicOutputs.slice(0, 4)) {
      expect(output).toContain("Public remarks");
      expect(output).toContain("Public example");
      expect(output).toContain("Missing");
    }

    expect(publicOutputs[0]).toContain("[Button](/button.md)");
    expect(publicOutputs[1]).toContain('<a href="./button.html">Button</a>');

    const hover = hoverForClass(
      "card",
      "card",
      project.workspace.sources[0].index,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      {
        baseHref: "/",
        extension: ".md",
        providers: project.providers,
        lookupFor: project.lookupFor,
        view: "author",
      },
    )?.contents;

    expect(hover).toContain("Private remarks");
    expect(hover).toContain("Private example");
    expect(hover).toContain("not published");
    expect(hover).toContain("[Hidden](/secret.md)");

    const publicHover = hoverForClass("card", "card", project.workspace.sources[0].index)?.contents;

    expect(publicHover).toContain("Public remarks");
    expect(publicHover).not.toContain("Private remarks");
    expect(publicHover).not.toContain("secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("inherited provider references use the consumer prefix across emitters", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-provider-output-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: ["consumer.css"],
        providers: [{ id: "ui", path: "./provider.css", baseHref: "https://example.test/docs/" }],
      }),
    );
    writeFileSync(
      join(root, "consumer.css"),
      "/** @component child\n * @extends provider(ui)::component:base\n */ .child {}",
    );
    writeFileSync(
      join(root, "provider.css"),
      "/** @component base - See {@link component:button | Button}. */ .base {}\n/** @component button */ .button {}",
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));

    expect(
      project.workspace.sources[0].index.entries[0].prose?.[0].links?.[0].target,
    ).toMatchObject({
      scope: { kind: "provider", providerId: "ui" },
    });

    const markdown = buildCssApi({ project, outDir: join(root, "md") });
    const html = buildHtml({ project, outDir: join(root, "html") });

    expect(readFileSync(markdown.pages[0], "utf8")).toContain(
      "[Button](https://example.test/docs/button.md)",
    );
    expect(readFileSync(html.pages[0], "utf8")).toContain(
      '<a href="https://example.test/docs/button.html">Button</a>',
    );
    expect(renderLlms(project)).toContain("[Button](https://example.test/docs/button.md)");

    const hover = hoverForClass(
      "child",
      "child",
      project.workspace.sources[0].index,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      {
        baseHref: "/",
        extension: ".md",
        providers: project.providers,
        lookupFor: project.lookupFor,
      },
    );

    expect(hover?.contents).toContain("[Button](https://example.test/docs/button.md)");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("inherited surface links retain their author when identical local prose has another target", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-surface-provider-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: ["consumer.css"],
        providers: [{ id: "ui", path: "./provider.css", baseHref: "https://example.test/ui/" }],
      }),
    );
    writeFileSync(
      join(root, "consumer.css"),
      `/** @component child
 * @extends provider(ui)::component:base
 * @slot inherited
 * @slot local - See {@link component:target | target}.
 */ .child {}
/** @component target */ .target {}`,
    );
    writeFileSync(
      join(root, "provider.css"),
      `/** @component base
 * @slot inherited - See {@link component:target | target}.
 */ .base {}
/** @component target */ .target {}`,
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const markdown = buildCssApi({ project, outDir: join(root, "md"), baseHref: "/api/" });
    const html = buildHtml({ project, outDir: join(root, "html") });
    const md = readFileSync(join(root, "md", "child.md"), "utf8");
    const page = readFileSync(join(root, "html", "child.html"), "utf8");

    expect(markdown.entries.find((entry) => entry.name === "child")?.slots).toHaveLength(2);
    expect(html.entries).toEqual(markdown.entries);
    expect(md).toContain("[target](https://example.test/ui/target.md)");
    expect(md).toContain("[target](/api/target.md)");
    expect(page).toContain('<a href="https://example.test/ui/target.html">target</a>');
    expect(page).toContain('<a href="./target.html">target</a>');
    expect(renderJson(project)).toContain('"providerId": "ui"');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("private authoring output resolves links in a single-source snapshot", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-private-links-"));
  const css = `/** @component card - See {@link component:secret | Secret}.
 */ .card {}
/** @component secret {@private} */ .secret {}`;
  try {
    const markdown = buildCssApi({
      css,
      sourceKey: "input.css",
      outDir: join(root, "md"),
      includePrivate: true,
      includeInternal: true,
    });
    const html = buildHtml({
      css,
      sourceKey: "input.css",
      outDir: join(root, "html"),
      includePrivate: true,
      includeInternal: true,
    });
    const digest = renderLlms(markdown.entries, { includePrivate: true, includeInternal: true });

    expect(readFileSync(markdown.pages[0], "utf8")).toContain("[Secret](/secret.md)");
    expect(readFileSync(html.pages[0], "utf8")).toContain('<a href="./secret.html">Secret</a>');
    expect(digest).toContain("[Secret](./secret.md)");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/** Rejects mixing resolved project inputs with individual source inputs. */
function expectProjectInputConflicts(project: ReturnType<typeof loadProject>, root: string): void {
  expect(() => buildCssApi({ project, css: "", outDir: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => buildHtml({ project, entries: [], outDir: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => writeJson({ project, entries: [], outDir: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => writeJson({ project, sourceKey: "unused.css", outDir: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => renderJson(project, { lookupFor: project.lookupFor })).toThrow(/either a project/u);
  expect(() => writeLlms({ project, css: "", outFile: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => writeLlms({ project, sourceKey: "unused.css", outFile: join(root, "bad") })).toThrow(
    /either a project/u,
  );
  expect(() => renderLlms(project, { lookupFor: project.lookupFor })).toThrow(/either a project/u);
}

test("Markdown and HTML builds use the resolved project and source-qualified destinations", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-build-"));
  try {
    const configPath = join(root, "cssdoc.json");
    const styles = join(root, "styles");
    mkdirSync(styles);
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["styles/*.css"]}');
    writeFileSync(
      join(styles, "first.css"),
      `/** @component shared - First and {@link secret}.
 * @property --shared-color - See {@link secret}.
 */ .shared {}
@property --shared-color { syntax: "<color>"; inherits: false; initial-value: red; }
/** @component secret {@private} */ .secret {}`,
    );
    writeFileSync(
      join(styles, "second.css"),
      `/** @component shared - Second. */ .shared {}
/** @component child
 * @extends source("styles/first.css")::component:shared
 */ .child {}`,
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const destinations = {
      'source("styles/first.css")::component:shared': "first/shared",
      'source("styles/second.css")::component:shared': "second/shared",
    };

    expectProjectInputConflicts(project, root);

    const markdown = buildCssApi({ project, destinations, outDir: join(root, "markdown") });
    const html = buildHtml({ project, destinations, outDir: join(root, "html") });
    const json = renderJson(project);
    const llms = renderLlms(project);
    const writtenJson = writeJson({ project, outDir: join(root, "json") });
    const writtenLlms = writeLlms({ project, outFile: join(root, "digest", "llms.txt") });
    const cem = toCem(project);
    const tokens = toDtcg(project);
    const customData = { css: cssCustomData(project), html: htmlCustomData(project) };
    const cemFile = writeCem({ index: project, outFile: join(root, "cem", "model.json") });
    const tokensFile = writeDtcg({ index: project, outFile: join(root, "dtcg", "tokens.json") });
    const customFiles = writeVscodeCustomData({ index: project, outDir: join(root, "custom") });

    expect(markdown.entries.map((entry) => entry.name)).toEqual(["child", "shared", "shared"]);
    expect(html.entries.map((entry) => entry.name)).toEqual(["child", "shared", "shared"]);
    expect(json).toContain("First and reference.");
    expect(json).not.toContain("{@link secret}");
    expect(llms).toContain("First and reference.");
    expect(llms).not.toContain("{@link secret}");
    expect(readFileSync(writtenJson.modelPath, "utf8")).not.toContain("{@link secret}");
    expect(readFileSync(writtenLlms.outFile, "utf8")).toBe(llms);

    for (const output of [cem, tokens, customData]) {
      expect(JSON.stringify(output)).not.toContain("{@link secret}");
      expect(JSON.stringify(output)).toContain("reference");
    }

    expect(JSON.parse(readFileSync(cemFile.outFile, "utf8"))).toEqual(cem);
    expect(JSON.parse(readFileSync(tokensFile.outFile, "utf8"))).toEqual(tokens);
    expect(JSON.parse(readFileSync(customFiles.cssPath, "utf8"))).toEqual(customData.css);
    expect(JSON.parse(readFileSync(customFiles.htmlPath, "utf8"))).toEqual(customData.html);
    expect(readFileSync(join(root, "markdown", "first", "shared.md"), "utf8")).toContain(
      "First and reference.",
    );

    const markdownChild = readFileSync(join(root, "markdown", "child.md"), "utf8");

    expect(markdownChild).toContain("First and reference.");
    expect(markdownChild).not.toContain("secret");
    expect(readFileSync(join(root, "html", "first", "shared.html"), "utf8")).toContain(
      "First and reference.",
    );

    const htmlChild = readFileSync(join(root, "html", "child.html"), "utf8");

    expect(htmlChild).toContain("First and reference.");
    expect(htmlChild).not.toContain("secret");
    expect(readFileSync(join(root, "markdown", "second", "shared.md"), "utf8")).toContain(
      "Second.",
    );
    expect(readFileSync(join(root, "html", "second", "shared.html"), "utf8")).toContain("Second.");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project builds report source failures instead of publishing a partial model", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-build-error-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(root, "broken.css"), ".broken {");
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const outDir = join(root, "output");

    expect(() => buildCssApi({ project, outDir })).toThrow(/broken\.css/u);
    expect(() => buildHtml({ project, outDir })).toThrow(/broken\.css/u);
    expect(() => renderJson(project)).toThrow(/broken\.css/u);
    expect(() => writeJson({ project, outDir })).toThrow(/broken\.css/u);
    expect(() => renderLlms(project)).toThrow(/broken\.css/u);
    expect(() => writeLlms({ project, outFile: join(outDir, "llms.txt") })).toThrow(/broken\.css/u);
    expect(() => toCem(project)).toThrow(/broken\.css/u);
    expect(() => toDtcg(project)).toThrow(/broken\.css/u);
    expect(() => cssCustomData(project)).toThrow(/broken\.css/u);
    expect(() => htmlCustomData(project)).toThrow(/broken\.css/u);
    expect(() => writeCem({ index: project, outFile: join(outDir, "cem.json") })).toThrow(
      /broken\.css/u,
    );
    expect(() => writeDtcg({ index: project, outFile: join(outDir, "tokens.json") })).toThrow(
      /broken\.css/u,
    );
    expect(() => writeVscodeCustomData({ index: project, outDir })).toThrow(/broken\.css/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project precedence overrides reach indexed modifier lookups without changing the config", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-precedence-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      '{"configVersion": 1, "globalPrecedence": "base", "modifierConvention": "rscss"}',
    );
    writeFileSync(
      join(root, "components.css"),
      `/** @component button
 * @modifier -color-secondary - A lower-emphasis action.
 */ .button {}
.button.-color-secondary {}
/** @utility theme
 * @global
 * @modifier -color-secondary {@deprecated} {@replacement -color-primary}
 */
.theme {}
.theme.-color-secondary {}
.theme.-color-primary {}`,
    );
    const config = CssDocConfigFile.loadFile(configPath);
    const base = loadProject(config);
    const global = loadProject(config, { globalPrecedence: "global" });

    expect(
      base.workspace.sources[0].index.deprecationOf("button", "-color-secondary"),
    ).toBeUndefined();
    expect(
      global.workspace.sources[0].index.deprecationOf("button", "-color-secondary")?.canonical,
    ).toBe("-color-primary");
    expect(config.globalPrecedence).toBe("base");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("cached projects refresh sources and isolate returned indexes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-cache-"));
  const reads = vi.spyOn(utf8, "readUtf8File");
  try {
    const configPath = join(root, "cssdoc.json");
    const first = join(root, "first.css");
    const second = join(root, "second.css");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(first, "/** @component first - Original {@link second}. */ .first {}");
    const config = CssDocConfigFile.loadFile(configPath);
    const load = createProjectLoader();
    const original = load(config);

    expect(reads.mock.calls.filter(([path]) => path === first)).toHaveLength(1);
    expect(original.workspace.sources[0].index.entries[0].prose?.[0].links?.[0].status).toBe(
      "missing",
    );

    original.workspace.sources[0].index.records[0].entry.summary = "Changed by caller";
    original.workspace.sources[0].index.records[0].authoredParts.set("fake", ".fake");
    const again = load(config);

    expect(reads.mock.calls.filter(([path]) => path === first)).toHaveLength(1);
    expect(again.workspace.sources[0].index.entries[0].summary).toBe("Original {@link second}. ");
    expect(again.workspace.sources[0].index.records[0].authoredParts.has("fake")).toBe(false);

    writeFileSync(second, "/** @component second */ .second {}");
    const withSecond = load(config);

    expect(withSecond.workspace.sources).toHaveLength(2);
    expect(withSecond.workspace.sources[0].index.entries[0].prose?.[0].links?.[0].status).toBe(
      "resolved",
    );

    writeFileSync(first, "/** @component first - Updated. */ .first {}");

    expect(load(config).workspace.sources[0].index.entries[0].summary).toBe("Updated. ");

    unlinkSync(second);

    expect(load(config).workspace.sources).toHaveLength(1);

    writeFileSync(first, ".first {");
    const failed = load(config);

    expect(failed.workspace.complete).toBe(false);
    expect(failed.messages[0]).toContain("first.css");

    writeFileSync(first, "/** @component recovered */ .recovered {}");

    expect(load(config).workspace.sources[0].index.entries[0].name).toBe("recovered");

    const replacement = CssDocConfigFile.loadFile(configPath);
    const previousReads = reads.mock.calls.filter(([path]) => path === first).length;
    load(replacement);

    expect(reads.mock.calls.filter(([path]) => path === first)).toHaveLength(previousReads + 1);
  } finally {
    reads.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("cached projects report and recover provider failures without reparsing healthy providers", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-provider-cache-"));
  const reads = vi.spyOn(utf8, "readUtf8File");
  try {
    const configPath = join(root, "cssdoc.json");
    const vendor = join(root, "vendor");
    const source = join(vendor, "button.css");
    mkdirSync(vendor);
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: [],
        providers: [{ id: "ui", path: "./vendor/*.css" }],
      }),
    );
    writeFileSync(source, "/** @component button */ .button {}");
    const load = createProjectLoader();
    const config = CssDocConfigFile.loadFile(configPath);

    expect(load(config).providers.get("ui")?.complete).toBe(true);
    expect(load(config).providers.get("ui")?.complete).toBe(true);
    expect(reads.mock.calls.filter(([path]) => path === source)).toHaveLength(1);

    unlinkSync(source);

    expect(load(config).providers.get("ui")?.complete).toBe(false);

    writeFileSync(source, "/** @component restored */ .restored {}");
    const restored = load(config);

    expect(restored.messages).toEqual([]);
    expect(restored.providers.get("ui")?.sources[0].index.entries[0].name).toBe("restored");
  } finally {
    reads.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("project source overrides resolve cross-file links without changing cached disk sources", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-override-"));
  try {
    const configPath = join(root, "cssdoc.json");
    const source = join(root, "base.css");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(source, "/** @component original */ .original {}");
    writeFileSync(join(root, "child.css"), "/** @component child - {@link edited}. */ .child {}");
    const config = CssDocConfigFile.loadFile(configPath);
    const load = createProjectLoader();
    const linkStatus = (project: ReturnType<typeof load>) =>
      project.workspace.sources[1].index.entries[0].prose?.[0].links?.[0].status;

    expect(linkStatus(load(config))).toBe("missing");

    const edited = load(config, new Map([[source, "/** @component edited */ .edited {}"]]));

    expect(linkStatus(edited)).toBe("resolved");
    expect(edited.workspace.sources[0].index.entries[0].name).toBe("edited");
    expect(linkStatus(load(config))).toBe("missing");

    writeFileSync(source, ".broken {");

    expect(
      load(config, new Map([[source, "/** @component edited */ .edited {}"]])).messages,
    ).toEqual([]);
    expect(load(config).workspace.complete).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("cached live source overrides are isolated, refreshed, and released", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-live-source-cache-"));
  const create = vi.spyOn(indexApi, "createIndex");
  try {
    const configPath = join(root, "cssdoc.json");
    const source = join(root, "card.css");
    const text = "/** @component card - Live. */ .card {}";
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(source, "/** @component disk */ .disk {}");
    const config = CssDocConfigFile.loadFile(configPath);
    const overrides = new Map([[source, text]]);
    const load = createProjectLoader();
    const first = load(config, overrides);
    first.workspace.sources[0].index.entries[0].summary = "Mutated";

    expect(load(config, overrides).workspace.sources[0].index.entries[0].summary).toBe("Live. ");
    expect(create.mock.calls.filter(([input]) => input === text)).toHaveLength(1);

    const edited = "/** @component edited */ .edited {}";
    overrides.set(source, edited);

    expect(load(config, overrides).workspace.sources[0].index.entries[0].name).toBe("edited");
    expect(create.mock.calls.filter(([input]) => input === edited)).toHaveLength(1);

    load.forgetOverride(source);
    load(config, overrides);

    expect(create.mock.calls.filter(([input]) => input === edited)).toHaveLength(2);

    load(CssDocConfigFile.loadFile(configPath), overrides);

    expect(create.mock.calls.filter(([input]) => input === edited)).toHaveLength(3);
    expect(load(config).workspace.sources[0].index.entries[0].name).toBe("disk");
  } finally {
    create.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves inheritance and links across source files and provider scopes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-resolved-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: ["first.css", "second.css"],
        providers: [{ id: "ui", path: "./vendor.css" }],
      }),
    );
    writeFileSync(
      join(root, "first.css"),
      `/** @component child
 * @extends source("second.css")::component:base
 */ .child {}
/** @component provider-child
 * @extends provider(ui)::component:vendor
 */ .provider-child {}
/** @component broken
 * @extends missing
 */ .broken {}`,
    );
    writeFileSync(
      join(root, "second.css"),
      "/** @component base - See {@link target}. */ .base {}\n/** @component target */ .target {}",
    );
    writeFileSync(
      join(root, "vendor.css"),
      "/** @component vendor - See {@link vendor-target | details}. */ .vendor {}\n/** @component vendor-target {@private} */ .vendor-target {}",
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const records = project.workspace.sources.flatMap((source) => source.index.records);
    const record = (name: string) => {
      const found = records.find((item) => item.entry.name === name);
      if (!found) throw new Error(`Missing record: ${name}`);
      return found;
    };

    expect(project.messages).toEqual([]);
    expect(project.linkErrors).toEqual([]);
    expect(record("child").entry.inheritance).toEqual({ status: "resolved" });
    expect(record("broken").entry.inheritance).toEqual({ status: "missing" });
    expect(record("target").entry.inheritance).toBeUndefined();
    expect(record("child").entry.prose?.[0].links).toMatchObject([
      { label: "target", status: "resolved" },
    ]);
    expect(record("provider-child").entry.prose?.[0]).toMatchObject({
      inheritedFrom: { name: "vendor", file: "vendor.css", providerId: "ui" },
      links: [{ label: "details", status: "resolved" }],
    });

    const [publicChild] = projectPublicModel([record("provider-child").entry], {
      lookupFor: project.lookupFor,
    });

    expect(publicChild.summary).toBe("See details. ");
    expect(JSON.stringify(publicChild)).not.toContain("vendor-target");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("indexes selected stylesheet and embedded sources separately with portable keys", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.scss", "*.vue"]}');
    writeFileSync(
      join(root, "base.scss"),
      "/** @component base - Base. */\n.base { $color: red; color: $color; }\n/**\n * @component local\n * @extends base\n */\n.local {}",
    );
    writeFileSync(
      join(root, "child.vue"),
      '<template><div /></template>\n<style lang="scss">\n/**\n * @component child\n * @extends base\n */\n.child { $color: red; color: $color; }\n</style>\n<style lang="less">/** @component less */ .less { .mixin(); }</style>',
    );
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));

    expect(result.messages).toEqual([]);
    expect(result.workspace.complete).toBe(true);
    expect(result.workspace.sources.map((source) => source.sourceKey)).toEqual([
      "base.scss",
      "child.vue",
    ]);

    const [base, child] = result.workspace.sources;

    expect(base?.index.entries[0]).toMatchObject({
      name: "base",
      source: { file: "base.scss" },
    });
    expect(base?.index.entries[1]?.summary).toBeUndefined();
    expect(child?.index.entries[0]).toMatchObject({
      name: "child",
      extends: "base",
      source: { file: "child.vue" },
    });
    expect(child?.index.entries[0]?.summary).toBeUndefined();
    expect(child?.index.entries[1]?.name).toBe("less");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps unavailable project links distinct from definite missing links", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-links-"));
  try {
    const configPath = join(root, "cssdoc.json");
    const good = join(root, "good.css");
    const broken = join(root, "broken.css");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(good, "/** @component good - 😀 {@link absent}. */ .good {}");
    const config = CssDocConfigFile.loadFile(configPath);
    const complete = loadProject(config);

    expect(complete.workspace.sources[0].index.entries[0].prose?.[0].links).toMatchObject([
      { start: 3, label: "absent", status: "missing" },
    ]);

    writeFileSync(broken, ".broken {");
    const incomplete = loadProject(config);

    expect(incomplete.workspace.complete).toBe(false);
    expect(incomplete.workspace.sources[0].index.entries[0].prose?.[0].links).toMatchObject([
      { start: 3, label: "absent", status: "unavailable" },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("doesn't claim project completeness without a valid governing config", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    writeFileSync(join(root, "button.css"), "/** @component button */ .button {}");
    const absent = loadProjectInputs(CssDocConfigFile.loadForFolder(root));

    expect(absent.workspace).toEqual({ complete: false, sources: [] });
    expect(absent.messages).toEqual([expect.stringContaining("no cssdoc configuration")]);

    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": "invalid"}');
    const invalid = loadProjectInputs(CssDocConfigFile.loadFile(configPath));

    expect(invalid.workspace).toEqual({ complete: false, sources: [] });
    expect(invalid.messages).toEqual([expect.stringContaining("sources")]);

    const parsed = parseReference("button");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);

    expect(resolveRecordReference(parsed.reference, absent)).toMatchObject({
      status: "unavailable",
    });
    expect(resolveRecordReference(parsed.reference, invalid)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("retains healthy sources but marks the scope incomplete when a source cannot be parsed", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(root, "good.css"), "/** @component good */ .good {}");
    writeFileSync(join(root, "broken.css"), ".broken {");
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));

    expect(result.workspace.complete).toBe(false);
    expect(result.workspace.sources.map((source) => source.sourceKey)).toEqual(["good.css"]);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toContain("broken.css");

    const parsed = parseReference("missing");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);

    expect(resolveRecordReference(parsed.reference, result)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("marks a project incomplete when a selected source contains invalid UTF-8", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(root, "invalid.css"), Buffer.from([0xff]));
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));

    expect(result.workspace.complete).toBe(false);
    expect(result.workspace.sources).toEqual([]);
    expect(result.messages).toEqual([expect.stringContaining("invalid.css")]);

    const parsed = parseReference("missing");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);

    expect(resolveRecordReference(parsed.reference, result)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves provider-qualified references in independent provider scopes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: [],
        providers: [
          { id: "ui", path: "./provider.css", baseHref: "https://example.test/ui/" },
          { id: "failed", path: "./missing/*.css" },
        ],
      }),
    );
    writeFileSync(join(root, "provider.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    const reference = parseReference('provider(ui, "provider.css")::component:button');
    const missing = parseReference("provider(failed)::component:button");
    if (!reference.ok || !missing.ok) throw new Error("Expected valid references");

    expect(project.workspace.complete).toBe(true);
    expect(project.providers.get("ui")?.baseHref).toBe("https://example.test/ui/");
    expect(project.providers.get("failed")?.baseHref).toBeUndefined();
    expect(resolveRecordReference(reference.reference, project)).toMatchObject({
      status: "resolved",
      candidate: { providerId: "ui", sourceKey: "provider.css" },
    });

    expect(resolveRecordReference(missing.reference, project)).toMatchObject({
      status: "unavailable",
    });
    expect(project.messages).toEqual([expect.stringContaining("matched no files")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("loads ID-less providers without making them addressable by name", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      '{"configVersion": 1, "sources": [], "providers": [{"path": "./provider.css"}]}',
    );
    writeFileSync(join(root, "provider.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));

    expect(project.providers.size).toBe(0);
    expect(project.messages).toEqual([]);
    expect(project.workspace.complete).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves source-qualified identities without collapsing same-named records", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(join(root, "first.css"), "/** @component button */ .button {}");
    writeFileSync(join(root, "second.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    const qualified = parseReference('source("second.css")::component:button');
    const unqualified = parseReference("component:button");
    if (!qualified.ok || !unqualified.ok) throw new Error("Expected valid references");

    expect(resolveRecordReference(qualified.reference, project)).toMatchObject({
      status: "resolved",
      candidate: { sourceKey: "second.css" },
    });
    expect(resolveRecordReference(unqualified.reference, project)).toMatchObject({
      status: "ambiguous",
      candidates: [{ sourceKey: "first.css" }, { sourceKey: "second.css" }],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
