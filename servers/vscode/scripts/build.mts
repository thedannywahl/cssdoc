// Bundle the extension for VS Code: two self-contained CommonJS files — the client (extension.cjs,
// with `vscode` external) and the language server (server.cjs, with @cssdoc/language-server and its
// deps inlined). VS Code loads extensions as CommonJS, so the format is cjs.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { sep } from "node:path";
import { fileURLToPath } from "node:url";

import { build, type BuildOptions } from "esbuild";

/** Resolver scoped to the VS Code extension package. */
const require = createRequire(import.meta.url);

// css-tree's ESM entry loads its data with `createRequire(import.meta.url)`, which is `undefined` in a
// CJS bundle — so the naive bundle throws at load and the language server never starts. Point esbuild at
// css-tree's CJS build instead: it uses plain `require` (no `import.meta.url`) and, unlike the standalone
// `dist/csstree` browser bundle, exposes `fork()` + `lexer` — which the `@property` value checks need to
// validate a value against its syntax. Resolve the extension's declared dependency with the require condition.
/** Resolved language-server entry from the extension's declared dependency. */
const languageServer = require.resolve("@cssdoc/language-server");
/** css-tree CommonJS entry bundled into the language server. */
const cssTreeBundle = require.resolve("css-tree");
/** Local compatibility shim that routes css-tree to its CommonJS entry. */
const cssTreeForkShim = fileURLToPath(new URL("../src/shims/css-tree.ts", import.meta.url));
/** Resolved css-tree tokenizer entry. */
const cssTreeTokenizer = require.resolve("css-tree/tokenizer");
/** Import specifier handled by the css-tree compatibility plugin. */
const CSS_TREE_IMPORT = /^css-tree$/;

// jsonc-parser (via @cssdoc/config) resolves to its UMD build by default, whose factory does a runtime
// `require("./impl/format")` esbuild can't follow. Point at its ESM build, which uses static imports.
/** ESM entry for jsonc-parser, whose UMD build can't be statically bundled. */
const jsoncParserEsm = (() => {
  const config = createRequire(languageServer).resolve("@cssdoc/config");
  const umd = createRequire(config).resolve("jsonc-parser"); // …/lib/umd/main.js
  return umd.replace(`${sep}umd${sep}`, `${sep}esm${sep}`);
})();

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

/** Shared esbuild options for the two CommonJS extension bundles. */
const common: BuildOptions = {
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node24",
  minify: true,
  sourcemap: process.argv.includes("--sourcemap") ? "linked" : false,
  logLevel: "info",
};

await build({
  ...common,
  entryPoints: ["src/index.ts"],
  external: ["vscode"],
  outfile: "dist/extension.cjs",
});
await build({
  ...common,
  entryPoints: ["src/server-main.ts"],
  alias: {
    "css-tree/tokenizer": cssTreeTokenizer,
    "jsonc-parser": jsoncParserEsm,
  },
  plugins: [
    {
      name: "css-tree-commonjs",
      setup(pluginBuild) {
        pluginBuild.onResolve({ filter: CSS_TREE_IMPORT }, ({ importer }) => ({
          path: importer === cssTreeForkShim ? cssTreeBundle : cssTreeForkShim,
        }));
      },
    },
  ],
  outfile: "dist/server.cjs",
});
