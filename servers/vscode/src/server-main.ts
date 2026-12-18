import { detectEmbeddedHost } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
/**
 * The bundled server entry. esbuild bundles this (and all of `@cssdoc/language-server` + its deps) into
 * `dist/server.mjs`, which the extension spawns as a child process. Kept separate from the extension
 * bundle so the client and server are two self-contained files inside the VSIX.
 *
 * @module
 */
import { startLanguageServer } from "@cssdoc/language-server";

startLanguageServer((path) =>
  detectEmbeddedHost(path) === "js" ? createBabelEmbeddedOptions(path) : {},
);
