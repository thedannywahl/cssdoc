import { readFileSync } from "node:fs";
import { join } from "node:path";

import { releaseChannel } from "./release-version.mts";

/** The published config schema ID for a release: its stable line, or `next` for a prerelease. */
export function schemaId(version: string): string {
  const channel = releaseChannel(version);
  const path = channel.prerelease ? "next" : channel.line;
  return `https://cssdoc.dev/schemas/${path}/cssdoc.schema.json`;
}

/** Reads the version shared by the root package and generated schemas. */
export function rootPackageVersion(directory: string): string {
  const pkg: unknown = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
  const version =
    pkg !== null && typeof pkg === "object" && "version" in pkg ? pkg.version : undefined;
  if (typeof version !== "string") throw new TypeError("Missing root package version");
  return version;
}
