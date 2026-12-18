// VS Code loads the client as CommonJS. The separately forked language server runs as an ES module.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { build, type BuildOptions } from "esbuild";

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

// The checker loads lazily and needs TypeScript's standard library files beside its runtime.
/** Resolver scoped to the checker-owning language server package. */
const serverRequire = createRequire(new URL("../../language-server/package.json", import.meta.url));
/** TypeScript runtime and standard library location. */
const checkerDirectory = dirname(serverRequire.resolve("typescript-checker"));
mkdirSync("dist/typescript", { recursive: true });
for (const file of readdirSync(checkerDirectory)) {
  if (file === "typescript.js" || (file.startsWith("lib.") && file.endsWith(".d.ts"))) {
    copyFileSync(join(checkerDirectory, file), join("dist/typescript", file));
  }
}
copyFileSync(join(checkerDirectory, "../LICENSE.txt"), "dist/typescript/LICENSE.txt");
copyFileSync(join(checkerDirectory, "../package.json"), "dist/typescript/package.json");

/** Shared esbuild options for the two extension bundles. */
const common: BuildOptions = {
  bundle: true,
  platform: "node",
  target: "node24",
  minify: true,
  sourcemap: process.argv.includes("--sourcemap") ? "linked" : false,
  logLevel: "info",
};

await build({
  ...common,
  format: "cjs",
  entryPoints: ["src/index.ts"],
  external: ["vscode"],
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
