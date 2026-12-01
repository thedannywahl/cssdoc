import { type } from "arktype";

/** Release versions supported by npm and the synchronized Zed manifests. */
const ReleaseVersion = type("string.semver").narrow(
  (value, context) =>
    !value.includes("+") || context.reject("a release version without build metadata"),
);
/** npm channel names accepted by the release command. */
const NPM_TAG = /^[a-z][a-z0-9-]*$/u;
/** Numeric SemVer prerelease identifiers sort before nonnumeric identifiers. */
const NUMERIC_IDENTIFIER = /^\d+$/u;
/** Persistent documentation release registry. */
const docsVersionsDefinition = {
  latest: "string",
  "next?": "string",
  versions: {
    "[string]": {
      release: "string",
      path: "string",
      label: "string",
      runtime: "string",
      "npmTag?": "string",
    },
  },
} as const;
/** Runtime validator with an explicit, definition-derived declaration type. */
const DocsVersions: type.instantiate<typeof docsVersionsDefinition> = type(docsVersionsDefinition);
/** Validated documentation release registry. */
type DocsReleaseState = typeof DocsVersions.infer;

/** Validates registry data before release tooling uses its paths and version pointers. */
export function readDocsVersions(value: unknown): DocsReleaseState {
  return DocsVersions.assert(value);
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
  const stable = state.versions[state.latest];
  if (compareReleases(candidate.version, stable.release) < 0) {
    throw new Error(`Release ${candidate.version} is older than current ${stable.release}`);
  }
  const next = state.next ? state.versions[state.next] : undefined;
  if (next && compareReleases(candidate.version, next.release) < 0) {
    throw new Error(
      `Release ${candidate.version} is older than next ${next.release}; use its release branch`,
    );
  }
}

/** Keeps stable patches on their existing route while allowing a patch preview beside them. */
function docsVersionKey(
  state: DocsReleaseState,
  candidate: ReturnType<typeof releaseChannel>,
): string {
  const stable = state.versions[state.latest];
  if (candidate.line !== releaseChannel(stable.release).line) return candidate.key;
  return candidate.prerelease ? "next" : state.latest;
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
  versions[key] = {
    release: version,
    path: candidate.prerelease ? "src" : `releases/${version}/docs`,
    label: candidate.prerelease ? `${candidate.key} (next)` : key,
    runtime: candidate.prerelease
      ? "workspace"
      : `releases/${version}/playground/dist/playground.js`,
    npmTag: candidate.npmTag,
  };
  if (state.next && state.next !== key) delete versions[state.next];
  if (candidate.prerelease) {
    return { latest: state.latest, next: key, versions };
  }
  return { latest: key, versions };
}
