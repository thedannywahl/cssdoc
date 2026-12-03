import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { parseDocsVersions } from "../docs/.vitepress/versions/version-registry.ts";
import { readReleaseChannel } from "./release-channel.mts";
import { compareReleases, docsReleaseEntry, releaseChannel } from "./release-version.mts";

/** Workspace projects reported by the package manager. */
const WorkspaceProjects = type({ name: "string", version: "string", private: "boolean" }).array();
/** Public npm distribution tags. */
const DistributionTags = type("Record<string, string>");
/** Parses pnpm's structured missing-package response. */
const parseMissingPackageError = type("string.json.parse").to({
  error: { code: "'ERR_PNPM_FETCH_404' | 'E404'" },
});

/** Finds the public packages that recursive publication will publish. */
function publicPackages(root: string, version: string): string[] {
  const output = execFileSync("vp", ["pm", "list", "--", "-r", "--depth=-1", "--json"], {
    cwd: root,
    encoding: "utf8",
  });
  const projects = WorkspaceProjects.assert(JSON.parse(output)).filter(
    (project) => !project.private,
  );
  if (projects.length === 0) throw new Error("No public workspace packages found");
  for (const project of projects) {
    if (!project.name.startsWith("@cssdoc/") || project.version !== version) {
      throw new Error(`Unexpected public package ${project.name}@${project.version}`);
    }
  }
  if (new Set(projects.map(({ name }) => name)).size !== projects.length) {
    throw new Error("Duplicate public package names in the workspace");
  }
  return projects.map(({ name }) => name).toSorted();
}

/** Reads the current public tags, treating a missing package as an unpublished first release. */
function distributionTags(
  root: string,
  name: string,
  allowMissing = false,
): Record<string, string> {
  let output: string;
  try {
    output = execFileSync("vp", ["pm", "view", name, "dist-tags", "--json"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (
      allowMissing &&
      error instanceof Error &&
      "stdout" in error &&
      typeof error.stdout === "string" &&
      !(parseMissingPackageError(error.stdout) instanceof type.errors)
    ) {
      console.error(`Package ${name} is not published yet; treating it as a first release.`);
      return {};
    }
    throw error;
  }
  return DistributionTags.assert(JSON.parse(output));
}

/** Prevents a release or retry from moving the public next tag backwards. */
function assertNextProgress(name: string, current: string | undefined, target: string): void {
  if (current !== undefined && compareReleases(current, target) > 0) {
    throw new Error(`Package ${name} has newer next ${current} than release ${target}`);
  }
}

/** Moves or removes next, then verifies each public package against the documentation registry. */
function syncNextTags(
  root: string,
  names: string[],
  progressVersion: string,
  nextVersion: string | undefined,
): void {
  for (const name of names) {
    const current = distributionTags(root, name).next;
    assertNextProgress(name, current, progressVersion);
    if (current === nextVersion) continue;
    const args = nextVersion ? ["add", `${name}@${nextVersion}`, "next"] : ["rm", name, "next"];
    execFileSync("vp", ["pm", "dist-tag", ...args], { cwd: root, stdio: "inherit" });
  }
  for (const name of names) {
    const actual = distributionTags(root, name).next;
    if (actual !== nextVersion) {
      throw new Error(
        `Package ${name} next is ${actual ?? "absent"}; expected ${nextVersion ?? "absent"}`,
      );
    }
  }
}

/** Reads the committed channel so CI publishes exactly the release prepared locally. */
function preparedRelease(root: string) {
  const { version } = type({ version: "string" }).assert(
    JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")),
  );
  const state = parseDocsVersions(
    readFileSync(resolve(root, "docs/.vitepress/versions/versions.jsonc"), "utf8"),
  );
  const entry = docsReleaseEntry(state, version);
  if (entry?.release !== version) {
    throw new Error(`No prepared publication channel for ${version}`);
  }
  const channel = releaseChannel(version, readReleaseChannel(root, version));
  if (env.GITHUB_REF_NAME && env.GITHUB_REF_NAME !== `v${version}`) {
    throw new Error(`Git tag ${env.GITHUB_REF_NAME} does not match package version ${version}`);
  }
  const nextVersion = state.next ? state.versions[state.next]?.release : undefined;
  if (state.next && !nextVersion) throw new Error("Missing next documentation release");
  return { version, channel, nextVersion };
}

/** Publishes a prepared release and synchronizes its npm next tag. */
export function publishRelease(root: string, mode?: string): void {
  const { version, channel, nextVersion } = preparedRelease(root);
  if (mode === "--metadata") {
    console.log(`npm-tag=${channel.npmTag}\nprerelease=${Boolean(channel.prerelease)}`);
    return;
  }
  if (mode !== undefined && mode !== "--dry-run" && mode !== "--sync-tags") {
    throw new Error(`Unknown publish mode: ${mode}`);
  }
  const names = mode === "--dry-run" ? [] : publicPackages(root, version);
  const progressVersion = nextVersion ?? version;
  for (const name of names) {
    assertNextProgress(
      name,
      distributionTags(root, name, mode !== "--sync-tags").next,
      progressVersion,
    );
  }
  if (mode === "--sync-tags") {
    syncNextTags(root, names, progressVersion, nextVersion);
    return;
  }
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
  if (mode !== "--dry-run") syncNextTags(root, names, progressVersion, nextVersion);
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  publishRelease(fileURLToPath(new URL("..", import.meta.url)), process.argv[2]);
}
