import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  projectPublicSnapshot,
  resolveTemplateImports,
  withImportedSelectorContexts,
  withImportedSelectorContextsBySource,
  type TemplateModuleImport,
} from "../src/index.ts";

test("attaches only selector-classified component references and protects private targets", () => {
  const [card] = parseCssDocs("/** @component card */ .card {}", { fileName: "card.ts" });
  const [button, secret] = parseCssDocs(
    "/** @component button */ .button {} /** @component secret {@private} */ .secret {}",
    { fileName: "button.ts" },
  );
  const imported = (importedName: string, context?: "selector"): TemplateModuleImport => ({
    owner: card,
    specifier: "./button.ts",
    importedName,
    start: 5,
    end: 14,
    ...(context ? { context } : {}),
  });
  const modules = [
    {
      sourceKey: "card.ts",
      imports: [imported("Button", "selector"), imported("Secret", "selector"), imported("Button")],
      exports: [],
    },
    {
      sourceKey: "button.ts",
      imports: [],
      exports: [
        { exportedName: "Button", entry: button, kind: "component" as const },
        { exportedName: "Secret", entry: secret, kind: "component" as const },
      ],
    },
  ];
  const sources = [
    { sourceKey: "card.ts", entries: [card] },
    { sourceKey: "button.ts", entries: [button, secret] },
  ];
  const links = resolveTemplateImports(modules, { complete: true });
  const [result] = withImportedSelectorContexts("card.ts", sources, links);
  const batch = withImportedSelectorContextsBySource(sources, links);

  expect(result.selectorContexts?.map(({ target }) => target.name)).toEqual(["button", "secret"]);
  expect(batch.get("card.ts")).toEqual([result]);
  expect(batch.get("button.ts")).toEqual([button, secret]);
  expect(card.selectorContexts).toBeUndefined();
  expect(
    projectPublicSnapshot([result, button, secret])[0].selectorContexts?.map(
      ({ target }) => target.name,
    ),
  ).toEqual(["button"]);
});

test("refuses ambiguous targets and invalid source provenance", () => {
  const [card] = parseCssDocs("/** @component card */ .card {}", { fileName: "card.ts" });
  const [button, duplicate] = parseCssDocs(
    "/** @component button */ .one {} /** @component button */ .two {}",
    { fileName: "button.ts" },
  );
  const modules = [
    {
      sourceKey: "card.ts",
      imports: [
        {
          owner: card,
          specifier: "./button.ts",
          importedName: "Button",
          start: 0,
          end: 5,
          context: "selector" as const,
        },
      ],
      exports: [],
    },
    {
      sourceKey: "button.ts",
      imports: [],
      exports: [{ exportedName: "Button", entry: button, kind: "component" as const }],
    },
  ];
  const links = resolveTemplateImports(modules, { complete: true });
  const sources = [
    { sourceKey: "card.ts", entries: [card] },
    { sourceKey: "button.ts", entries: [button, duplicate] },
  ];

  expect(
    withImportedSelectorContexts("card.ts", sources, links)[0].selectorContexts,
  ).toBeUndefined();
  expect(() =>
    withImportedSelectorContexts("card.ts", [{ sourceKey: "wrong.ts", entries: [card] }], links),
  ).toThrow("matching record provenance");
});
