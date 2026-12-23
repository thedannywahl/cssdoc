import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { applyReleasePlan } from "@changesets/apply-release-plan";
import { readConfig } from "@changesets/config";
import { getReleasePlan } from "@changesets/get-release-plan";
import { getPackages } from "@manypkg/get-packages";
import { type } from "arktype";

import { compareReleases, releaseChannel } from "./release-version.mts";

/** Supported release-line preparation modes, shared with the CLI. */
const releaseModeDefinition = "'beta' | 'rc' | 'stable'";
/** Parse preparation modes without silently choosing a release channel. */
export const ReleasePreparationMode: type.instantiate<typeof releaseModeDefinition> =
  type(releaseModeDefinition);
/** Native preparation input inferred from its runtime contract. */
type ReleaseMode = typeof ReleasePreparationMode.infer;
/** Native prerelease state; published history isn't reconstructed. */
const PreState = type({ mode: "'pre' | 'exit'", tag: "string" });
/** Root metadata synchronized after the fixed group is versioned. */
const RootManifest = type({ version: "string.semver" });
/** Local native CLI for supported prerelease state transitions. */
const cli = join(
  createRequire(import.meta.url).resolve("@changesets/cli/package.json"),
  "../bin.js",
);

/** Enter or exit native prerelease mode without manufacturing earlier release notes. */
function configureMode(root: string, mode: ReleaseMode): void {
  const path = join(root, ".changeset/pre.json");
  const state = existsSync(path)
    ? PreState.assert(JSON.parse(readFileSync(path, "utf8")))
    : undefined;
  const run = (...args: string[]): void => {
    execFileSync(process.execPath, [cli, "pre", ...args], { cwd: root, stdio: "inherit" });
  };
  if (state?.mode === "pre") {
    if (mode !== "stable" && state.tag === mode) return;
    run("exit");
  }
  if (mode !== "stable") run("enter", mode);
}

/** Start a new prerelease channel at .1; Changesets chooses base versions and notes. */
function normalizeFirstPrerelease(
  plan: Awaited<ReturnType<typeof getReleasePlan>>,
  mode: "beta" | "rc",
): void {
  for (const release of plan.releases) {
    if (release.type === "none") continue;
    const previous = releaseChannel(release.oldVersion);
    if (previous.prerelease.split(".")[0] !== mode) {
      release.newVersion = `${release.newVersion.split("-")[0]}-${mode}.1`;
    }
  }
}

/** Validate the native plan's complete synchronized release package set. */
function fixedPlanVersion(
  plan: Awaited<ReturnType<typeof getReleasePlan>>,
  releasePackages: Awaited<ReturnType<typeof getPackages>>["packages"],
  initial: string,
): string {
  const releases = plan.releases.filter((release) => release.type !== "none");
  const names = new Set(releases.map((release) => release.name));
  const versions = new Set(releases.map((release) => release.newVersion));
  if (
    releases.length !== releasePackages.length ||
    names.size !== releasePackages.length ||
    releasePackages.some((pkg) => !names.has(pkg.packageJson.name)) ||
    versions.size !== 1
  ) {
    throw new Error("Changesets didn't produce exactly one fixed workspace package release.");
  }
  const version = releases[0].newVersion;
  if (compareReleases(version, initial) <= 0) {
    throw new Error(`Release ${version} doesn't advance ${initial}.`);
  }
  return version;
}

/** Apply a fixed workspace release plan; callers separately synchronize snapshots and validate. */
export async function versionWithChangesets(
  root: string,
  mode: ReleaseMode,
  beforeApply?: (
    plan: Awaited<ReturnType<typeof getReleasePlan>>,
    version: string,
  ) => Promise<void> | void,
): Promise<string> {
  const packages = await getPackages(root);
  const publicPackages = packages.packages.filter((pkg) => !pkg.packageJson.private);
  const releasePackages = packages.packages.filter(
    (pkg) => !pkg.packageJson.private || pkg.packageJson.name.startsWith("@cssdoc/"),
  );
  if (publicPackages.length === 0) {
    throw new Error("Preparation requires a synchronized nonempty workspace package group.");
  }
  const initial = publicPackages[0].packageJson.version;
  if (typeof initial !== "string") throw new TypeError("Public package version is missing.");
  const oldVersions = new Set(releasePackages.map((pkg) => pkg.packageJson.version));
  if (oldVersions.size !== 1) {
    throw new Error("Preparation requires a synchronized nonempty workspace package group.");
  }
  const result = await readConfig(root, packages);
  if (result.errors || result.warnings.length > 0) {
    throw new Error(
      `Invalid Changesets configuration: ${[...result.warnings, ...(result.errors ?? [])].join("; ")}`,
    );
  }
  const { config } = result;
  const pending = await getReleasePlan(root, undefined, config);
  if (mode !== "stable" && pending.changesets.length === 0) {
    throw new Error("No pending Changesets to prepare.");
  }
  configureMode(root, mode);
  const plan = await getReleasePlan(root, undefined, config);
  if (plan.changesets.length === 0) throw new Error("No pending Changesets to prepare.");
  if (mode !== "stable") normalizeFirstPrerelease(plan, mode);
  const version = fixedPlanVersion(plan, releasePackages, initial);
  await beforeApply?.(structuredClone(plan), version);
  await applyReleasePlan(plan, packages, config, undefined, root);
  const rootPath = join(root, "package.json");
  const manifest = RootManifest.assert(JSON.parse(readFileSync(rootPath, "utf8")));
  writeFileSync(rootPath, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
  return version;
}
