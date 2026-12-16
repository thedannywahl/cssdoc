import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { detectEmbeddedHost, projectCss } from "@cssdoc/embedded";

/** Reads indexable CSS, preferring unsaved host documents. */
export function createIndexableReader(
  openText: (uri: string) => string | undefined,
  warn: (message: string) => void,
): (path: string) => string {
  return (path) => {
    let raw = openText(pathToFileURL(path).href);
    if (raw === undefined) {
      try {
        raw = readFileSync(path, "utf8");
      } catch (error) {
        warn(`Cannot read ${path}: ${String(error)}`);
        return "";
      }
    }
    const host = detectEmbeddedHost(path);
    return host ? projectCss(raw, { host }) : raw;
  };
}
