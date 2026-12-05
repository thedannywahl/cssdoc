import { parseDocsVersions } from "./version-registry.ts";
import source from "./versions.jsonc?raw";

/** Release-managed documentation lines, exact versions, and playground runtimes. */
export const siteDocsVersions: ReturnType<typeof parseDocsVersions> =
  typeof cssdocSiteVersions === "undefined" ? parseDocsVersions(source) : cssdocSiteVersions;
