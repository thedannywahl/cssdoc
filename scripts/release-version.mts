import { type } from "arktype";

import type { parseDocsVersions } from "../docs/.vitepress/versions/version-registry.ts";

/** Release versions supported by npm and the synchronized Zed manifests. */
const ReleaseVersion = type("string.semver").narrow(
  (value, context) =>
    !value.includes("+") || context.reject("a release version without build metadata"),
);
/** npm channel names accepted by the release command. */
const NPM_TAG = /^[a-z][a-z0-9-]*$/u;
/** Numeric SemVer prerelease identifiers sort before nonnumeric identifiers. */
const NUMERIC_IDENTIFIER = /^\d+$/u;
/** Validated documentation release registry. */
type DocsReleaseState = ReturnType<typeof parseDocsVersions>;

/** Selects the prepared registry entry for a stable or prerelease version. */
export function docsReleaseEntry(
  state: DocsReleaseState,
  version: string,
): DocsReleaseState["versions"][string] | undefined {
  const key = releaseChannel(version).prerelease ? state.next : state.latest;
  return key === undefined ? undefined : state.versions[key];
}

/** Resolves the release line and npm channel without allowing prereleases onto latest. */
export function releaseChannel(
  version: string,
  requestedTag?: string,
): { version: string; line: string; key: string; npmTag: string; prerelease: string } {
  ReleaseVersion.assert(version);
  const [core, ...suffix] = version.split("-");
  const prerelease = suffix.join("-");
  const identifiers = prerelease.split(".");
  const defaultTag = NUMERIC_IDENTIFIER.test(identifiers[0]) ? "next" : identifiers[0];
  const npmTag = requestedTag ?? (prerelease ? defaultTag : "latest");
  if (!NPM_TAG.test(npmTag) || (npmTag === "latest") === Boolean(prerelease)) {
    throw new Error(`Invalid npm tag ${npmTag} for ${version}`);
  }
  const [major, minor] = core.split(".");
  return { version, line: `${major}.${minor}`, key: `${major}.${minor}.0`, npmTag, prerelease };
}

/** Compares validated release versions, including SemVer prerelease identifiers. */
export function compareReleases(left: string, right: string): number {
  ReleaseVersion.assert(left);
  ReleaseVersion.assert(right);
  const [leftCore, ...leftSuffix] = left.split("-");
  const [rightCore, ...rightSuffix] = right.split("-");
  const a = leftCore.split(".").map(BigInt);
  const b = rightCore.split(".").map(BigInt);
  for (const [index, value] of a.entries()) {
    if (value !== b[index]) return value > b[index] ? 1 : -1;
  }
  return comparePrereleases(leftSuffix.join("-"), rightSuffix.join("-"));
}

/** Compares suffixes after equal major, minor, and patch versions. */
function comparePrereleases(left: string, right: string): number {
  if (left === right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  const a = left.split(".");
  const b = right.split(".");
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const result = compareIdentifiers(a[index], b[index]);
    if (result !== 0) return result;
  }
  return 0;
}

/** Orders one pair of numeric, textual, or absent prerelease identifiers. */
function compareIdentifiers(left: string | undefined, right: string | undefined): number {
  if (left === right) return 0;
  if (left === undefined) return -1;
  if (right === undefined) return 1;
  const leftNumeric = NUMERIC_IDENTIFIER.test(left);
  const rightNumeric = NUMERIC_IDENTIFIER.test(right);
  if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1;
  if (leftNumeric) return BigInt(left) > BigInt(right) ? 1 : -1;
  return left > right ? 1 : -1;
}

/** Rejects invalid registry pointers and release regressions. */
function assertNewerRelease(version: string, previous: string, location: "current" | "next"): void {
  const order = compareReleases(version, previous);
  if (order === 0) throw new Error(`Release ${version} is already ${location}`);
  if (order < 0) {
    const hint = location === "next" ? "; use its release branch" : "";
    throw new Error(`Release ${version} is older than ${location} ${previous}${hint}`);
  }
}

/** Rejects invalid registry pointers and release regressions. */
function assertReleaseProgress(
  state: DocsReleaseState,
  candidate: ReturnType<typeof releaseChannel>,
): void {
  if (!Object.hasOwn(state.versions, state.latest)) {
    throw new Error(`Missing current documentation version: ${state.latest}`);
  }
  if (state.next && !Object.hasOwn(state.versions, state.next)) {
    throw new Error(`Missing next documentation version: ${state.next}`);
  }
  assertNewerRelease(candidate.version, state.versions[state.latest].release, "current");
  const next = state.next ? state.versions[state.next] : undefined;
  const stablePatch =
    !candidate.prerelease &&
    candidate.line === releaseChannel(state.versions[state.latest].release).line;
  if (next && !(stablePatch && compareReleases(candidate.version, next.release) < 0)) {
    assertNewerRelease(candidate.version, next.release, "next");
  }
}

/** Keeps stable patches on their existing route while allowing a patch preview beside them. */
function docsVersionKey(
  state: DocsReleaseState,
  candidate: ReturnType<typeof releaseChannel>,
): string {
  const stable = state.versions[state.latest];
  if (candidate.line !== releaseChannel(stable.release).line) {
    return candidate.prerelease ? candidate.key : candidate.line;
  }
  return candidate.prerelease ? "next" : state.latest;
}

/** Validates the stored Marketplace allocation before incrementing it. */
function storedPreviewPatch(
  previous: DocsReleaseState["versions"][string],
  stableLine: string,
): number {
  if (!previous.vscode || previous.vscode.serverVersion !== previous.release) {
    throw new Error("Missing stored VS Code preview version for next release");
  }
  const components = previous.vscode.version.split(".");
  if (components.length !== 3 || `${components[0]}.${components[1]}` !== stableLine) {
    throw new Error("Stored VS Code preview version doesn't match the current stable line");
  }
  const patch = Number(components[2]);
  if (!NUMERIC_IDENTIFIER.test(components[2]) || !Number.isSafeInteger(patch) || patch < 1000) {
    throw new Error("Invalid stored VS Code preview version");
  }
  return patch;
}

/** Allocates the next Marketplace preview version from the previously stored allocation. */
function previewEditorVersion(
  state: DocsReleaseState,
  candidate: ReturnType<typeof releaseChannel>,
): { version: string; serverVersion: string } {
  const stable = releaseChannel(state.versions[state.latest].release);
  const previous = state.next ? state.versions[state.next] : undefined;
  const priorPatch = previous ? storedPreviewPatch(previous, stable.line) : 999;
  const patch = priorPatch + 1;
  if (!Number.isSafeInteger(patch)) throw new TypeError("VS Code preview version exhausted");
  return { version: `${stable.line}.${patch}`, serverVersion: candidate.version };
}

/** Retains an unrelated newer preview while preparing a stable patch. */
function retainNewerPreview(state: DocsReleaseState, candidate: ReturnType<typeof releaseChannel>) {
  return (
    state.next !== undefined &&
    !candidate.prerelease &&
    compareReleases(candidate.version, state.versions[state.next].release) < 0
  );
}

/** Builds the metadata for one published documentation version. */
function versionEntry(
  state: DocsReleaseState,
  candidate: ReturnType<typeof releaseChannel>,
  key: string,
): DocsReleaseState["versions"][string] {
  return {
    release: candidate.version,
    path: candidate.prerelease ? "next" : "current",
    label: candidate.prerelease ? `${candidate.version.split("-")[0]} (next)` : key,
    runtime: candidate.prerelease
      ? "workspace"
      : `releases/${candidate.version}/playground/dist/playground.js`,
    ...(candidate.prerelease ? { examples: "../examples" } : {}),
    npmTag: candidate.npmTag,
    ...(candidate.prerelease ? { vscode: previewEditorVersion(state, candidate) } : {}),
  };
}

/** Applies a release to the registry while retaining the existing stable and archive sources. */
export function advanceDocsVersion(
  state: DocsReleaseState,
  version: string,
  npmTag?: string,
): DocsReleaseState {
  const candidate = releaseChannel(version, npmTag);
  assertReleaseProgress(state, candidate);
  const versions = structuredClone(state.versions);
  const key = docsVersionKey(state, candidate);
  if (!candidate.prerelease && key !== state.latest) {
    versions[state.latest].path = `archive/${state.latest}`;
  }
  versions[key] = versionEntry(state, candidate, key);
  const preserveNext = retainNewerPreview(state, candidate);
  if (state.next && state.next !== key && !preserveNext) delete versions[state.next];
  if (candidate.prerelease) {
    return { latest: state.latest, next: key, versions };
  }
  return { latest: key, ...(preserveNext ? { next: state.next } : {}), versions };
}
