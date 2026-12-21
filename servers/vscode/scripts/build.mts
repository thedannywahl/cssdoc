// VS Code loads the client as CommonJS. The separately forked language server runs as an ES module.
import { copyFileSync, cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { build, type BuildOptions } from "esbuild";

import tsconfig from "../../../tsconfig.base.json" with { type: "json" };

/** Resolver scoped to the VS Code extension package. */
const require = createRequire(import.meta.url);

// css-tree's lib entry reads data relative to import.meta.url, which points at the bundle after
// bundling. Its standalone dist entry inlines that data and supplies the same parser and lexer APIs.
/** Self-contained css-tree ESM entry from the extension's declared dependency. */
const cssTreeBundle = require.resolve("css-tree/dist/csstree.esm");

rmSync("dist", { recursive: true, force: true });

// Vendor the cssdoc injection grammar into the extension. vsce packages with --no-dependencies, so the
// grammar can't come from node_modules; copy the single source of truth from @cssdoc/tmlanguage.
mkdirSync("syntaxes", { recursive: true });
copyFileSync(
  new URL("../../../syntaxes/cssdoc/tmlanguage/cssdoc.injection.tmLanguage.json", import.meta.url),
  "syntaxes/cssdoc.injection.tmLanguage.json",
);
copyFileSync(
  new URL(
    "../../../syntaxes/cssdoc/tmlanguage/cssdoc.atrules.injection.tmLanguage.json",
    import.meta.url,
  ),
  "syntaxes/cssdoc.atrules.injection.tmLanguage.json",
);

// Vendor the config JSON schema so the editor validates/completes cssdoc.json + cssdoc.jsonc.
mkdirSync("schemas", { recursive: true });
copyFileSync(
  new URL("../../../packages/config/cssdoc.schema.json", import.meta.url),
  "schemas/cssdoc.schema.json",
);

// TypeScript's API package stays external so its native compiler can be selected per VSIX target.
/** Copies the TypeScript API runtime into the extension bundle. */
function vendorTypeScriptRuntime(): void {
  const serverRequire = createRequire(
    new URL("../../language-server/package.json", import.meta.url),
  );
  const typescriptPackage = serverRequire.resolve("typescript/package.json");
  const typescriptDirectory = dirname(typescriptPackage);
  const vendoredTypeScript = "dist/node_modules/typescript";
  cpSync(join(typescriptDirectory, "dist"), join(vendoredTypeScript, "dist"), { recursive: true });
  cpSync(join(typescriptDirectory, "enums"), join(vendoredTypeScript, "enums"), {
    recursive: true,
  });
  mkdirSync(join(vendoredTypeScript, "lib"), { recursive: true });
  copyFileSync(
    join(typescriptDirectory, "lib/getExePath.js"),
    join(vendoredTypeScript, "lib/getExePath.js"),
  );
  copyFileSync(typescriptPackage, join(vendoredTypeScript, "package.json"));
  for (const file of ["LICENSE", "NOTICE.txt"]) {
    copyFileSync(join(typescriptDirectory, file), join(vendoredTypeScript, file));
  }
}
vendorTypeScriptRuntime();

/** Shared esbuild options for the two extension bundles. */
const common: BuildOptions = {
  bundle: true,
  platform: "node",
  target: "node24",
  // esbuild doesn't recognize es2026; its separate node24 target controls the emitted syntax.
  tsconfigRaw: {
    ...tsconfig,
    compilerOptions: { ...tsconfig.compilerOptions, target: "esnext" },
  },
  minify: true,
  external: ["typescript/*"],
  sourcemap: process.argv.includes("--sourcemap") ? "linked" : false,
  logLevel: "info",
};

await build({
  ...common,
  format: "cjs",
  entryPoints: ["src/index.ts"],
  external: ["vscode", "typescript/*"],
  outfile: "dist/extension.cjs",
});
await build({
  ...common,
  format: "esm",
  entryPoints: ["src/server-main.ts"],
  mainFields: ["module", "main"],
  banner: {
    js: 'import { createRequire as __cssdocCreateRequire } from "node:module"; const require = __cssdocCreateRequire(import.meta.url);',
  },
  alias: {
    "css-tree": cssTreeBundle,
    "css-tree/generator": require.resolve("css-tree/generator"),
    "css-tree/selector-parser": require.resolve("css-tree/selector-parser"),
    "css-tree/tokenizer": cssTreeBundle,
    "css-tree/utils": cssTreeBundle,
    "css-tree/walker": require.resolve("css-tree/walker"),
  },
  outfile: "dist/server.mjs",
});
