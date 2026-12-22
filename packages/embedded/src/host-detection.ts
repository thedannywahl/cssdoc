import { FILE_EXTENSION } from "@cssdoc/regex";

import type { EmbeddedHost } from "./host-types.ts";

/** Detects an embedded host from its filename, or returns undefined for plain stylesheets. */
export const detectEmbeddedHost = (filename?: string): EmbeddedHost | undefined => {
  const ext =
    filename === undefined
      ? undefined
      : FILE_EXTENSION.exec(filename.toLowerCase())?.groups.extension;
  if (!ext) return undefined;
  if (["js", "jsx", "ts", "tsx", "mjs", "cjs", "mts", "cts"].includes(ext)) return "js";
  if (["html", "htm", "vue", "svelte", "astro"].includes(ext)) return "html";
  if (["md", "mdx", "markdown"].includes(ext)) return "markdown";
  return undefined;
};

/** Uses an explicit host unless automatic detection was requested. */
export function resolveEmbeddedHost(
  host: EmbeddedHost | "auto" | undefined,
  filename?: string,
): EmbeddedHost | undefined {
  return host && host !== "auto" ? host : detectEmbeddedHost(filename);
}
