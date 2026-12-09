import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { CSSDOC_MODEL_SCHEMA_VERSION } from "../../packages/core/src/model-version.ts";
import { releaseChannel } from "./release-version.mts";

/** Prevents stable releases from publishing a preview model contract. */
export function assertReleaseModelVersion(version: string, modelVersion: string): void {
  if (!releaseChannel(version).prerelease && modelVersion.includes("-")) {
    throw new Error(`A stable release cannot publish a preview model schema (${modelVersion}).`);
  }
}

if (import.meta.main) {
  const manifest: unknown = JSON.parse(
    readFileSync(fileURLToPath(new URL("../../package.json", import.meta.url)), "utf8"),
  );
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    !("version" in manifest) ||
    typeof manifest.version !== "string"
  ) {
    throw new TypeError("Missing root package version");
  }
  assertReleaseModelVersion(manifest.version, CSSDOC_MODEL_SCHEMA_VERSION);
}
