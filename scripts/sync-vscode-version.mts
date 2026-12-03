import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { parseDocsVersions } from "../docs/.vitepress/versions/version-registry.ts";
import { docsReleaseEntry, releaseChannel } from "./release-version.mts";

/** Validates the bundled language server's package version. */
const PackageVersion = type({ version: "string" });
/** Validates the fields owned by the extension release hook. */
const ExtensionManifest = type({ version: "string", "cssdoc?": { serverVersion: "string" } });

/** Reads the stored Marketplace allocation for a preview or the npm version for a stable release. */
function extensionVersion(
  entry: ReturnType<typeof parseDocsVersions>["versions"][string],
  serverVersion: string,
): string {
  if (!releaseChannel(serverVersion).prerelease) {
    if (BigInt(serverVersion.split(".")[2]) >= 1000n) {
      throw new Error("Stable VS Code patch versions must be below the reserved preview range");
    }
    return serverVersion;
  }
  if (!entry.vscode || entry.vscode.serverVersion !== serverVersion) {
    throw new Error(`Missing VS Code preview allocation for ${serverVersion}`);
  }
  return entry.vscode.version;
}

/** Synchronizes the Marketplace version and bundled server version from the prepared release. */
export function syncVsCodeVersion(root: string, check = false): void {
  const registry = parseDocsVersions(
    readFileSync(join(root, "docs/.vitepress/versions/versions.jsonc"), "utf8"),
  );
  const { version: serverVersion } = PackageVersion.assert(
    JSON.parse(readFileSync(join(root, "servers/language-server/package.json"), "utf8")),
  );
  const entry = docsReleaseEntry(registry, serverVersion);
  if (entry === undefined || entry.release !== serverVersion) {
    throw new Error(`Docs release does not match language server version ${serverVersion}`);
  }
  const version = extensionVersion(entry, serverVersion);
  const path = join(root, "servers/vscode/package.json");
  const manifest = ExtensionManifest.assert(JSON.parse(readFileSync(path, "utf8")));
  if (check) {
    if (manifest.version !== version || manifest.cssdoc?.serverVersion !== serverVersion) {
      throw new Error(
        `VS Code extension version does not match the prepared release ${serverVersion}`,
      );
    }
    return;
  }
  writeFileSync(
    path,
    `${JSON.stringify({ ...manifest, version, cssdoc: { serverVersion } }, null, 2)}\n`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv[2] !== "--check") {
    throw new Error("Usage: node scripts/sync-vscode-version.mts --check");
  }
  syncVsCodeVersion(fileURLToPath(new URL("..", import.meta.url)), true);
}
