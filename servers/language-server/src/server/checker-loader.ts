import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import type * as ts from "typescript-checker";

/** Loads the installed compiler or the copy packaged beside the VS Code server bundle. */
export function loadTypeScriptChecker(): typeof ts {
  const bundled = join(import.meta.dirname, "typescript", "typescript.js");
  const specifier = existsSync(bundled) ? bundled : "typescript-checker";
  const loaded: unknown = createRequire(import.meta.url)(specifier);
  if (
    typeof loaded !== "object" ||
    loaded === null ||
    !("createLanguageService" in loaded) ||
    typeof loaded.createLanguageService !== "function"
  ) {
    throw new TypeError("The installed TypeScript checker does not expose its compiler API.");
  }
  /* oxlint-disable typescript/no-unsafe-type-assertion -- The declared dependency owns this API. */
  return loaded as typeof ts;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
}
