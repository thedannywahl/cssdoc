import { fileURLToPath } from "node:url";

import { docsVersions } from "../.vitepress/versions/versions-node.ts";
import { publishSchemas } from "./copy-schema.mts";
import { generateApi } from "./generate-api.mts";

/** Publishes schemas and generates the workspace API only while a preview is active. */
export function prepareBuild(outDir: string): void {
  publishSchemas(outDir);
  if (docsVersions.next !== undefined) {
    generateApi(fileURLToPath(new URL("../../", import.meta.url)), "next");
  }
}

if (process.argv[1] === import.meta.filename) {
  prepareBuild(fileURLToPath(new URL("../public/", import.meta.url)));
}
