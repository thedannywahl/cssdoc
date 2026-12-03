import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";

import { releaseChannel } from "./release-version.mts";

/** Release-owned publication metadata, independent of documentation versions. */
const ReleaseChannel = type({ version: "string", npmTag: "string" });

/** Records the exact npm channel selected by the release hook. */
export function writeReleaseChannel(root: string, version: string, requestedTag?: string): void {
  const { npmTag } = releaseChannel(version, requestedTag);
  const path = join(root, "release-channel.json");
  if (existsSync(path)) {
    const recorded = ReleaseChannel.assert(JSON.parse(readFileSync(path, "utf8")));
    if (recorded.version === version && recorded.npmTag !== npmTag) {
      throw new Error(`Publication channel for ${version} is already ${recorded.npmTag}`);
    }
  }
  writeFileSync(path, `${JSON.stringify({ version, npmTag }, null, 2)}\n`);
}

/** Reads the committed channel and checks that it belongs to the candidate release. */
export function readReleaseChannel(root: string, version: string): string {
  const path = join(root, "release-channel.json");
  if (!existsSync(path)) throw new Error(`Missing publication channel for ${version}`);
  const recorded = ReleaseChannel.assert(JSON.parse(readFileSync(path, "utf8")));
  if (recorded.version !== version) {
    throw new Error(`No prepared publication channel for ${version}`);
  }
  return releaseChannel(version, recorded.npmTag).npmTag;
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
