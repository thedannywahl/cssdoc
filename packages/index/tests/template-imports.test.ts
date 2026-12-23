import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { resolveTemplateImports, type TemplateModuleSource } from "../src/index.ts";

const [card, button, secret] = parseCssDocs(
  "/** @component card */ .card {} /** @component button */ .button {} /** @component secret {@private} */ .secret {}",
);

function source(
  sourceKey: string,
  imports: TemplateModuleSource["imports"] = [],
  exports: TemplateModuleSource["exports"] = [],
): TemplateModuleSource {
  return { sourceKey, imports, exports };
}

test("resolves relative named and default imports without projecting private records", () => {
  const imports = [
    { owner: card, importedName: "Action", specifier: "../button", start: 5, end: 14 },
    { owner: card, importedName: "default", specifier: "../secret.ts", start: 20, end: 29 },
  ];
  const modules = [
    source("ui/card/index.ts", imports),
    source("ui/button.tsx", [], [{ exportedName: "Action", entry: button, kind: "component" }]),
    source("ui/secret.ts", [], [{ exportedName: "default", entry: secret, kind: "composition" }]),
  ];

  expect(resolveTemplateImports(modules, { complete: true })).toMatchObject([
    { status: "resolved", targetSourceKey: "ui/button.tsx", target: { entry: { name: "button" } } },
    {
      status: "resolved",
      targetSourceKey: "ui/secret.ts",
      target: { entry: { visibility: "internal" } },
    },
  ]);
});

test("leaves missing, ambiguous, bare, and escaping imports unresolved", () => {
  const imports = [
    { owner: card, importedName: "Button", specifier: "./button", start: 1, end: 2 },
    { owner: card, importedName: "Missing", specifier: "./unique.ts", start: 3, end: 4 },
    { owner: card, importedName: "Button", specifier: "package/button", start: 5, end: 6 },
    { owner: card, importedName: "Button", specifier: "../../button", start: 7, end: 8 },
  ];
  const modules = [
    source("ui/card.ts", imports),
    source("ui/button.ts"),
    source("ui/button.js"),
    source("ui/unique.ts", [], [{ exportedName: "Button", entry: button, kind: "component" }]),
  ];

  expect(
    resolveTemplateImports(modules, { complete: true }).map((result) =>
      result.status === "unresolved" ? result.reason : result.status,
    ),
  ).toEqual(["ambiguous", "export", "module", "module"]);
});

test("uses a host resolver for aliases and rejects incomplete or invalid source data", () => {
  const imports = [
    { owner: card, importedName: "Button", specifier: "@ui/button", start: 1, end: 2 },
  ];
  const modules = [
    source("ui/card.ts", imports),
    source("ui/button.ts", [], [{ exportedName: "Button", entry: button, kind: "component" }]),
  ];

  expect(resolveTemplateImports(modules, { complete: false })[0].status).toBe("unavailable");
  expect(
    resolveTemplateImports(modules, {
      complete: true,
      resolveModule: (_sourceKey, specifier) =>
        specifier === "@ui/button" ? "ui/button.ts" : undefined,
    })[0].status,
  ).toBe("resolved");
  expect(() => resolveTemplateImports([...modules, modules[0]], { complete: true })).toThrow(
    "duplicate",
  );
  expect(() =>
    resolveTemplateImports(modules, {
      complete: true,
      resolveModule: () => "../outside.ts",
    }),
  ).toThrow("portable source key");
});

test("prefers an exact source and refuses duplicate export names", () => {
  const imports = [
    { owner: card, importedName: "Button", specifier: "./button.ts", start: 1, end: 2 },
  ];
  const named = { exportedName: "Button", entry: button, kind: "component" as const };
  const exact = source("ui/button.ts", [], [named]);
  const extension = source("ui/button.ts.js", [], [named]);
  const importer = source("ui/card.ts", imports);

  expect(resolveTemplateImports([importer, exact, extension], { complete: true })[0]).toMatchObject(
    {
      status: "resolved",
      targetSourceKey: "ui/button.ts",
    },
  );
  expect(
    resolveTemplateImports([importer, source("ui/button.ts", [], [named, named])], {
      complete: true,
    })[0],
  ).toMatchObject({ status: "unresolved", reason: "ambiguous" });
});

test.each([
  ["./button.js", "ui/button.ts"],
  ["./button.mjs", "ui/button.mts"],
  ["./button.cjs", "ui/button.cts"],
])("resolves %s to its TypeScript source", (specifier, targetSourceKey) => {
  const imports = [{ owner: card, importedName: "Button", specifier, start: 1, end: 2 }];
  const modules = [
    source("ui/card.ts", imports),
    source(targetSourceKey, [], [{ exportedName: "Button", entry: button, kind: "component" }]),
  ];

  expect(resolveTemplateImports(modules, { complete: true })[0]).toMatchObject({
    status: "resolved",
    targetSourceKey,
  });
});

test("does not resolve malformed relative specifiers or missing host-resolved sources", () => {
  const imports = [
    "./nested//button",
    "./button?raw",
    "./button#fragment",
    String.raw`./button\index`,
  ].map((specifier) => ({ owner: card, importedName: "Button", specifier, start: 1, end: 2 }));
  const modules = [source("ui/card.ts", imports)];

  expect(resolveTemplateImports(modules, { complete: true })).toMatchObject(
    imports.map(() => ({ status: "unresolved", reason: "module" })),
  );
  expect(
    resolveTemplateImports(modules, { complete: true, resolveModule: () => "ui/missing.ts" }),
  ).toMatchObject(imports.map(() => ({ status: "unresolved", reason: "module" })));
});
