import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { parseDocsVersions } from "../docs/.vitepress/version-registry.ts";
import { releaseChannel } from "./release-version.mts";

/** Reads the committed channel so CI publishes exactly the release prepared locally. */
export function publishRelease(root: string, mode?: string): void {
  const { version } = type({ version: "string" }).assert(
    JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")),
  );
  const state = parseDocsVersions(
    readFileSync(resolve(root, "docs/.vitepress/versions.jsonc"), "utf8"),
  );
  const entry = state.versions[state.next ?? state.latest];
  if (entry?.release !== version || !entry.npmTag) {
    throw new Error(`No prepared publication channel for ${version}`);
  }
  const channel = releaseChannel(version, entry.npmTag);
  if (env.GITHUB_REF_NAME && env.GITHUB_REF_NAME !== `v${version}`) {
    throw new Error(`Git tag ${env.GITHUB_REF_NAME} does not match package version ${version}`);
  }
  if (mode === "--metadata") {
    console.log(`npm-tag=${channel.npmTag}\nprerelease=${Boolean(channel.prerelease)}`);
    return;
  }
  if (mode !== undefined && mode !== "--dry-run") throw new Error(`Unknown publish mode: ${mode}`);
  execFileSync(
    "vp",
    [
      "pm",
      "publish",
      "-r",
      "--provenance",
      "--access",
      "public",
      "--no-git-checks",
      "--tag",
      channel.npmTag,
      ...(mode ? ["--dry-run"] : []),
    ],
    { cwd: root, stdio: "inherit" },
  );
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  publishRelease(fileURLToPath(new URL("..", import.meta.url)), process.argv[2]);
}
