import { readFileSync } from "node:fs";

import { parseDocsVersions } from "./version-registry.ts";

/** Native Node reader for VitePress configuration and schema publication. */
export const docsVersions: ReturnType<typeof parseDocsVersions> = parseDocsVersions(
  readFileSync(new URL("./versions.jsonc", import.meta.url), "utf8"),
);
