import { readFileSync } from "node:fs";

/**
 * Read a version string from a package manifest.
 *
 * @param path - Package manifest path.
 * @returns The manifest's version string.
 */
export function readPackageVersion(path: string): string {
  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    Array.isArray(manifest) ||
    !("version" in manifest) ||
    typeof manifest.version !== "string"
  ) {
    throw new TypeError(`Invalid package manifest: ${path}.`);
  }
  return manifest.version;
}
