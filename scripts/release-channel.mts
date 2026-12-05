import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";

import { compareReleases, releaseChannel, releaseTags } from "./release-version.mts";

/** Release-owned publication metadata, independent of documentation versions. */
const releaseChannelDefinition = {
  version: "string",
  npmTag: "string",
  "nextVersion?": "string",
} as const;
/** Validates the release metadata read by publication. */
const ReleaseChannel: type.instantiate<typeof releaseChannelDefinition> =
  type(releaseChannelDefinition);

/** Selects the newest unreleased preview using the release tags, not the docs registry. */
function nextRelease(version: string, tags: string[]): string | undefined {
  const candidate = releaseChannel(version);
  const stable = [
    ...tags.filter((tag) => !tag.includes("-")),
    ...(candidate.prerelease ? [] : [version]),
  ]
    .toSorted(compareReleases)
    .at(-1);
  const previews = [
    ...tags.filter((tag) => tag.includes("-")),
    ...(candidate.prerelease ? [version] : []),
  ]
    .filter((tag) => stable === undefined || compareReleases(tag, stable) > 0)
    .toSorted(compareReleases);
  const next = previews.at(-1);
  if (candidate.prerelease && next !== version) {
    throw new Error(`Release ${version} isn't the newest preview tag`);
  }
  return next;
}

/** Records the exact npm channel selected by the release hook. */
export function writeReleaseChannel(root: string, version: string, requestedTag?: string): void {
  const { npmTag } = releaseChannel(version, requestedTag);
  const path = join(root, "release-channel.json");
  if (existsSync(path)) {
    const recorded = ReleaseChannel.assert(JSON.parse(readFileSync(path, "utf8")));
    if (recorded.version === version && recorded.npmTag !== npmTag) {
      throw new Error(`Publication channel for ${version} is already ${recorded.npmTag}`);
    }
    if (recorded.version === version) {
      readReleaseChannel(root, version);
      return;
    }
  }
  // Stale or shallow tags would silently drop a newer preview and its npm `next` tag.
  const nextVersion = nextRelease(version, releaseTags(root, { remote: true }));
  writeFileSync(
    path,
    `${JSON.stringify({ version, npmTag, ...(nextVersion ? { nextVersion } : {}) }, null, 2)}\n`,
  );
}

/** Reads the committed channel and checks that it belongs to the candidate release. */
export function readReleaseChannel(root: string, version: string): typeof ReleaseChannel.infer {
  const path = join(root, "release-channel.json");
  if (!existsSync(path)) throw new Error(`Missing publication channel for ${version}`);
  const recorded = ReleaseChannel.assert(JSON.parse(readFileSync(path, "utf8")));
  if (recorded.version !== version) {
    throw new Error(`No prepared publication channel for ${version}`);
  }
  const channel = releaseChannel(version, recorded.npmTag);
  if (recorded.nextVersion !== undefined) {
    if (
      !recorded.nextVersion ||
      !releaseChannel(recorded.nextVersion).prerelease ||
      compareReleases(recorded.nextVersion, version) < 0 ||
      (channel.prerelease && recorded.nextVersion !== version)
    ) {
      throw new Error(`Invalid next release for ${version}`);
    }
  } else if (channel.prerelease) {
    throw new Error(`Missing next release for ${version}`);
  }
  return recorded;
}

/** Reads an existing allocation when retrying an untagged prepared preview. */
export function previewReleaseChannel(root: string, version: string): string {
  const path = join(root, "release-channel.json");
  if (!existsSync(path)) return releaseChannel(version).npmTag;
  const recorded = ReleaseChannel.assert(JSON.parse(readFileSync(path, "utf8")));
  return recorded.version === version
    ? releaseChannel(version, recorded.npmTag).npmTag
    : releaseChannel(version).npmTag;
}
