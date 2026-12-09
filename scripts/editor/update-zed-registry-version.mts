import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { RELEASE_VERSION as REGEX_RELEASE_VERSION } from "../../packages/regex/src/index.ts";

/** Release-version pattern shared with the regex package. */
const RELEASE_VERSION = REGEX_RELEASE_VERSION;
/** Matches the single language-server entry in Zed's registry file. */
const REGISTRY_SECTION = /^\[cssdoc-language-server\]\s*$/gmu;
/** Matches the next registry entry after the language-server section. */
const NEXT_SECTION = /^\[/mu;
/** Matches the expected Zed extension submodule declaration. */
const REGISTRY_SUBMODULE = /^submodule = "extensions\/cssdoc-language-server"$/mu;
/** Matches the expected Zed extension path declaration. */
const REGISTRY_PATH = /^path = "servers\/zed"$/mu;
/** Matches a version declaration inside the language-server entry. */
const REGISTRY_VERSION = /^version = "[^"]+"$/gmu;

/**
 * Update the version of the cssdoc language-server entry in a Zed registry file.
 *
 * @param content - Complete Zed registry file contents.
 * @param version - Valid release version to write.
 * @returns Updated registry file contents.
 */
export function updateRegistryVersion(content: string, version: string): string {
  if (!RELEASE_VERSION.test(version)) {
    throw new Error(`Invalid release version: ${version}`);
  }
  const sections = [...content.matchAll(REGISTRY_SECTION)];
  if (sections.length !== 1) throw new Error("Expected one cssdoc-language-server registry entry");
  const start = sections[0].index;
  const next = content.slice(start + sections[0][0].length).search(NEXT_SECTION);
  const end = next < 0 ? content.length : start + sections[0][0].length + next;
  const entry = content.slice(start, end);
  if (!REGISTRY_SUBMODULE.test(entry)) {
    throw new Error("Unexpected Zed registry submodule");
  }
  if (!REGISTRY_PATH.test(entry)) {
    throw new Error("Unexpected Zed registry extension path");
  }
  const versions = [...entry.matchAll(REGISTRY_VERSION)];
  if (versions.length !== 1) throw new Error("Expected one Zed registry version");
  return (
    content.slice(0, start) +
    entry.replace(versions[0][0], `version = "${version}"`) +
    content.slice(end)
  );
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const [file, version] = process.argv.slice(2);
  if (!file || !version) {
    throw new Error("Usage: node update-zed-registry-version.mts <extensions.toml> <version>");
  }
  const content = readFileSync(file, "utf8");
  writeFileSync(file, updateRegistryVersion(content, version));
}
