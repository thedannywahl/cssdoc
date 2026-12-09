import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { RELEASE_VERSION } from "../../packages/regex/src/index.ts";
import type { NamedRegExp } from "../../packages/regex/src/index.ts";
import type { CaptureNames } from "../generated/regex-capture-names.ts";

/** Generated named-capture contract shared by the version field patterns. */
/** A version field path and its typed matching pattern. */
type VersionField = readonly [path: string, pattern: NamedRegExp<string>];
/** A validated version-file update planned by the sync operation. */
type VersionChange = { file: string; path: string; current: string; content: string };

/** Workspace root inferred from this script's location. */
const root = fileURLToPath(new URL("../..", import.meta.url));
/** Release-version pattern shared with the regex package. */
const LANGUAGE_SERVER_VERSION = RELEASE_VERSION;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture names come from generated regex declarations. */
/** Matches the extension manifest's version declaration. */
const ZED_EXTENSION_VERSION =
  /^(?<prefix>version = ")(?<version>[^"]+)(?<suffix>")$/gmu as NamedRegExp<
    CaptureNames["editor/sync-zed-version.ZED_EXTENSION_VERSION"]
  >;
/** Matches the cssdoc-zed Cargo manifest version declaration. */
const ZED_CARGO_VERSION =
  /^(?<prefix>\[package\]\nname = "cssdoc-zed"\nversion = ")(?<version>[^"]+)(?<suffix>")$/gmu as NamedRegExp<
    CaptureNames["editor/sync-zed-version.ZED_CARGO_VERSION"]
  >;
/** Matches the cssdoc-zed Cargo lockfile version declaration. */
const ZED_LOCK_VERSION =
  /^(?<prefix>\[\[package\]\]\nname = "cssdoc-zed"\nversion = ")(?<version>[^"]+)(?<suffix>")$/gmu as NamedRegExp<
    CaptureNames["editor/sync-zed-version.ZED_LOCK_VERSION"]
  >;
/** Matches the Zed extension's Rust version constant. */
const ZED_RUST_VERSION =
  /^(?<prefix>const VERSION: &str = ")(?<version>[^"]+)(?<suffix>";)$/gmu as NamedRegExp<
    CaptureNames["editor/sync-zed-version.ZED_RUST_VERSION"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Zed files whose versions must match the language-server package version. */
const fields: readonly VersionField[] = [
  ["servers/zed/extension.toml", ZED_EXTENSION_VERSION],
  ["servers/zed/Cargo.toml", ZED_CARGO_VERSION],
  ["servers/zed/Cargo.lock", ZED_LOCK_VERSION],
  ["servers/zed/src/lib.rs", ZED_RUST_VERSION],
];

/**
 * Validate or synchronize the version across Zed extension files.
 *
 * @param directory - Workspace root containing the Zed extension.
 * @param write - Whether to write mismatched version fields.
 * @returns Validated language-server package version.
 */
export function syncZedVersion(directory: string, write: boolean = false): string {
  const packagePath = resolve(directory, "servers/language-server/package.json");
  const manifest: unknown = JSON.parse(readFileSync(packagePath, "utf8"));
  const version =
    manifest !== null && typeof manifest === "object" && "version" in manifest
      ? manifest.version
      : undefined;
  if (typeof version !== "string" || !LANGUAGE_SERVER_VERSION.test(version)) {
    throw new Error(`Invalid language-server version in ${packagePath}: ${String(version)}`);
  }

  const changes: VersionChange[] = fields.map(([path, pattern]) => {
    const file = resolve(directory, path);
    const content = readFileSync(file, "utf8");
    const matches = [...content.matchAll(pattern)];
    const current = matches[0]?.groups?.version;
    if (matches.length !== 1 || typeof current !== "string") {
      throw new Error(`Expected one version field in ${path}`);
    }
    return {
      file,
      path,
      current,
      content: content.replace(pattern, `$<prefix>${version}$<suffix>`),
    };
  });

  const mismatches = changes.filter(({ current }) => current !== version);
  if (!write && mismatches.length > 0) {
    throw new Error(
      `Zed versions differ from ${version}: ${mismatches.map(({ path, current }) => `${path} (${current})`).join(", ")}`,
    );
  }
  if (write) {
    for (const { file, content } of mismatches) writeFileSync(file, content);
  }
  return version;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const mode = process.argv[2];
  if (mode !== "--write" && mode !== "--check") {
    throw new Error("Usage: node scripts/editor/sync-zed-version.mts --write|--check");
  }
  syncZedVersion(root, mode === "--write");
}
