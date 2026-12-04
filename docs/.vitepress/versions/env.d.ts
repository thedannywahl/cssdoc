import type { parseDocsVersions } from "./version-registry.ts";

declare global {
  /** Effective registry injected into the site client, including local-only preview metadata. */
  const cssdocSiteVersions: ReturnType<typeof parseDocsVersions>;
}
