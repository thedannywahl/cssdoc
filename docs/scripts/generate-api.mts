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

if (import.meta.main) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  if (process.argv.includes("--dev")) publishSchemas(join(root, "docs/public"));
  const source = process.argv[2];
  if (source !== undefined && source !== "--dev" && source !== "stable" && source !== "next") {
    throw new Error(`Unknown documentation source: ${source}`);
  }
  generateApi(root, source === "--dev" ? undefined : source);
}
