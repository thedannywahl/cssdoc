import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { docsVersions } from "../.vitepress/versions/versions-node.ts";
import { publishSchemas } from "./copy-schema.mts";

/** Publishes schemas and generates the workspace API only while a preview is active. */
export function prepareBuild(outDir: string): void {
  publishSchemas(outDir);
  if (docsVersions.next !== undefined) {
    execFileSync("vp", ["exec", "typedoc"], {
      cwd: fileURLToPath(new URL("../", import.meta.url)),
      stdio: "inherit",
    });
  }
}

if (process.argv[1] === import.meta.filename) {
  prepareBuild(fileURLToPath(new URL("../public/", import.meta.url)));
}
