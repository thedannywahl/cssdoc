import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { compareReleases, releaseChannel, releaseTags } from "../release/release-version.mts";

/** Validates the bundled language server's package version. */
const PackageVersion = type({ version: "string" });
/** Validates the fields owned by the extension release hook. */
const ExtensionManifest = type({ version: "string", "cssdoc?": { serverVersion: "string" } });

/** A Marketplace preview version: a stable line and a patch in the reserved range. */
const PREVIEW_VERSION = /^(\d+\.\d+)\.(\d+)$/u;

/**
 * Allocates each preview tag, in tag creation order, the next reserved patch on the line of the
 * latest stable tag that existed before it and sorts below it. Counting every earlier preview on
 * that line, across release lines, keeps allocations unique and increasing; computing each one from
 * the tags that preceded it keeps a tagged release's allocation fixed when later stable tags appear.
 * An untagged candidate is allocated after every existing tag.
 */
function previewAllocations(tags: string[], candidate: string): Map<string, string> {
  const stables: string[] = [];
  const counts = new Map<string, number>();
  const allocations = new Map<string, string>();
  for (const tag of tags.includes(candidate) ? tags : [...tags, candidate]) {
    if (!releaseChannel(tag).prerelease) {
      stables.push(tag);
      continue;
    }
    const base = stables
      .filter((stable) => compareReleases(stable, tag) < 0)
      .toSorted(compareReleases)
      .at(-1);
    if (!base) continue;
    const { line } = releaseChannel(base);
    const count = counts.get(line) ?? 0;
    counts.set(line, count + 1);
    allocations.set(tag, `${line}.${1000 + count}`);
  }
  return allocations;
}

/** Derives the Marketplace allocation from the stable and prerelease Git tags. */
function extensionVersion(serverVersion: string, tags: string[]): string {
  const version = previewAllocations(tags, serverVersion).get(serverVersion);
  if (!version) {
    throw new Error(
      `No earlier stable release tag for VS Code preview ${serverVersion}; fetch tags with \`git fetch --tags origin\``,
    );
  }
  return version;
}

/** Rejects stable versions that would collide with the reserved preview range. */
function stableExtensionVersion(serverVersion: string): string {
  if (BigInt(serverVersion.split(".")[2]) >= 1000n) {
    throw new Error("Stable VS Code patch versions must be below the reserved preview range");
  }
  return serverVersion;
}

/**
 * Accepts an untagged preview's committed allocation without depending on tags created since. The
 * release hook reallocates it from the complete tag set; until then it must be a reserved patch on
 * an earlier stable line that no tagged preview already uses.
 */
function isPendingAllocation(version: string, serverVersion: string, tags: string[]): boolean {
  const match = PREVIEW_VERSION.exec(version);
  if (!match || BigInt(match[2]) < 1000n) return false;
  const lines = new Set(
    tags
      .filter((tag) => !releaseChannel(tag).prerelease && compareReleases(tag, serverVersion) < 0)
      .map((tag) => releaseChannel(tag).line),
  );
  const taken = [...previewAllocations(tags, serverVersion)]
    .filter(([tag]) => tag !== serverVersion)
    .map(([, allocation]) => allocation);
  return lines.has(match[1]) && !taken.includes(version);
}

/** Checks the committed manifest against the prepared release. */
function checkExtensionVersion(
  root: string,
  manifest: typeof ExtensionManifest.infer,
  serverVersion: string,
): void {
  let matches = manifest.cssdoc?.serverVersion === serverVersion;
  if (releaseChannel(serverVersion).prerelease) {
    const tags = releaseTags(root);
    matches &&= tags.includes(serverVersion)
      ? manifest.version === extensionVersion(serverVersion, tags)
      : isPendingAllocation(manifest.version, serverVersion, tags);
  } else {
    matches &&= manifest.version === stableExtensionVersion(serverVersion);
  }
  if (!matches) {
    throw new Error(
      `VS Code extension version does not match the prepared release ${serverVersion}`,
    );
  }
}

/** Synchronizes the Marketplace version and bundled server version from the prepared release. */
export function syncVsCodeVersion(root: string, check = false): void {
  const { version: serverVersion } = PackageVersion.assert(
    JSON.parse(readFileSync(join(root, "servers/language-server/package.json"), "utf8")),
  );
  const path = join(root, "servers/vscode/package.json");
  const manifest = ExtensionManifest.assert(JSON.parse(readFileSync(path, "utf8")));
  if (check) {
    checkExtensionVersion(root, manifest, serverVersion);
    return;
  }
  const version = releaseChannel(serverVersion).prerelease
    ? extensionVersion(serverVersion, releaseTags(root, { remote: true }))
    : stableExtensionVersion(serverVersion);
  writeFileSync(
    path,
    `${JSON.stringify({ ...manifest, version, cssdoc: { serverVersion } }, null, 2)}\n`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv[2] !== "--check") {
    throw new Error("Usage: node scripts/editor/sync-vscode-version.mts --check");
  }
  syncVsCodeVersion(fileURLToPath(new URL("../..", import.meta.url)), true);
}
