import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { compareReleases, releaseChannel } from "./release-version.mts";

/** Validates the bundled language server's package version. */
const PackageVersion = type({ version: "string" });
/** Validates the fields owned by the extension release hook. */
const ExtensionManifest = type({ version: "string", "cssdoc?": { serverVersion: "string" } });
/** Valid release tags, excluding build metadata that cssdoc doesn't publish. */
const Semver = type("string.semver");

/** Derives the Marketplace allocation from the stable and prerelease Git tags. */
function extensionVersion(root: string, serverVersion: string): string {
  const channel = releaseChannel(serverVersion);
  if (!channel.prerelease) {
    if (BigInt(serverVersion.split(".")[2]) >= 1000n) {
      throw new Error("Stable VS Code patch versions must be below the reserved preview range");
    }
    return serverVersion;
  }
  const output = execFileSync("git", ["tag", "--list", "v*"], { cwd: root, encoding: "utf8" });
  const versions = output
    .split("\n")
    .filter((tag) => tag.startsWith("v"))
    .map((tag) => tag.slice(1))
    .filter((version) => Semver.allows(version) && !version.includes("+"));
  const stable = versions
    .filter(
      (version) =>
        !releaseChannel(version).prerelease && compareReleases(version, serverVersion) < 0,
    )
    .toSorted(compareReleases)
    .at(-1);
  if (!stable) {
    throw new Error(`No earlier stable release tag for VS Code preview ${serverVersion}`);
  }
  const count = versions.filter((version) => {
    const tag = releaseChannel(version);
    return (
      tag.line === channel.line &&
      tag.prerelease !== "" &&
      compareReleases(version, serverVersion) < 0
    );
  }).length;
  return `${releaseChannel(stable).line}.${1000 + count}`;
}

/** Synchronizes the Marketplace version and bundled server version from the prepared release. */
export function syncVsCodeVersion(root: string, check = false): void {
  const { version: serverVersion } = PackageVersion.assert(
    JSON.parse(readFileSync(join(root, "servers/language-server/package.json"), "utf8")),
  );
  const version = extensionVersion(root, serverVersion);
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
