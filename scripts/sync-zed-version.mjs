import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { RELEASE_VERSION } from "../packages/regex/src/definitions/tier-1-common.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const LANGUAGE_SERVER_VERSION = RELEASE_VERSION;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
const ZED_EXTENSION_VERSION =
  /** @type {import("../packages/regex/src/types.ts").NamedRegExp<import("./generated/regex-capture-names.ts").CaptureNames["sync-zed-version.ZED_EXTENSION_VERSION"]>} */ (
    /^(?<prefix>version = ")(?<version>[^"]+)(?<suffix>")$/gmu
  );
const ZED_CARGO_VERSION =
  /** @type {import("../packages/regex/src/types.ts").NamedRegExp<import("./generated/regex-capture-names.ts").CaptureNames["sync-zed-version.ZED_CARGO_VERSION"]>} */ (
    /^(?<prefix>\[package\]\nname = "cssdoc-zed"\nversion = ")(?<version>[^"]+)(?<suffix>")$/gmu
  );
const ZED_LOCK_VERSION =
  /** @type {import("../packages/regex/src/types.ts").NamedRegExp<import("./generated/regex-capture-names.ts").CaptureNames["sync-zed-version.ZED_LOCK_VERSION"]>} */ (
    /^(?<prefix>\[\[package\]\]\nname = "cssdoc-zed"\nversion = ")(?<version>[^"]+)(?<suffix>")$/gmu
  );
const ZED_RUST_VERSION =
  /** @type {import("../packages/regex/src/types.ts").NamedRegExp<import("./generated/regex-capture-names.ts").CaptureNames["sync-zed-version.ZED_RUST_VERSION"]>} */ (
    /^(?<prefix>const VERSION: &str = ")(?<version>[^"]+)(?<suffix>";)$/gmu
  );
/* oxlint-enable typescript/no-unsafe-type-assertion */
const fields = [
  ["servers/zed/extension.toml", ZED_EXTENSION_VERSION],
  ["servers/zed/Cargo.toml", ZED_CARGO_VERSION],
  ["servers/zed/Cargo.lock", ZED_LOCK_VERSION],
  ["servers/zed/src/lib.rs", ZED_RUST_VERSION],
];

export function syncZedVersion(directory, write = false) {
  const packagePath = resolve(directory, "servers/language-server/package.json");
  const { version } = JSON.parse(readFileSync(packagePath, "utf8"));
  if (typeof version !== "string" || !LANGUAGE_SERVER_VERSION.test(version)) {
    throw new Error(`Invalid language-server version in ${packagePath}: ${version}`);
  }

  const changes = fields.map(([path, pattern]) => {
    const file = resolve(directory, path);
    const content = readFileSync(file, "utf8");
    const matches = [...content.matchAll(pattern)];
    if (matches.length !== 1) throw new Error(`Expected one version field in ${path}`);
    const current = matches[0].groups.version;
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
    throw new Error("Usage: node scripts/sync-zed-version.mjs --write|--check");
  }
  syncZedVersion(root, mode === "--write");
}
