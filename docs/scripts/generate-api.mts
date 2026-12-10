import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { docsAuthoringSource } from "../.vitepress/versions/authoring-source.ts";
import { publishSchemas } from "./copy-schema.mts";

/** Generates the active authoring tree's API without creating an inactive preview directory. */
export function generateApi(
  root: string,
  source: "stable" | "next" = docsAuthoringSource(root),
): void {
  if (!existsSync(join(root, "docs", source))) {
    throw new Error(`Missing documentation authoring sources in docs/${source}`);
  }
  execFileSync("vp", ["exec", "typedoc", "--out", `${source}/api/packages`, "--docsRoot", source], {
    cwd: join(root, "docs"),
    stdio: "inherit",
  });
}

/** Runs API generation and publishes working schemas only for development previews. */
export function generateApiCli(root: string, args: readonly string[]): void {
  if (args.includes("--dev")) publishSchemas(join(root, "docs/public"));
  const source = args[0];
  if (source !== undefined && source !== "--dev" && source !== "stable" && source !== "next") {
    throw new Error(`Unknown documentation source: ${source}`);
  }
  generateApi(root, source === "--dev" ? undefined : source);
}

if (import.meta.main) {
  generateApiCli(fileURLToPath(new URL("../../", import.meta.url)), process.argv.slice(2));
}
