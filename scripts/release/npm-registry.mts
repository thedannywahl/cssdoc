import { execFileSync } from "node:child_process";

import { type } from "arktype";

/** Public npm tags and version inventories are validated before release decisions. */
const DistributionTags = type("Record<string, string>");
/** Published versions, including prerelease identifiers. */
const PublishedVersions = type("string.semver[]");
/** Only explicit missing-package responses authorize first-publication behavior. */
const parseMissingPackageError = type("string.json.parse").to({
  error: { code: "'ERR_PNPM_FETCH_404' | 'E404'" },
});

/** Recognizes process errors whose captured output is available as text. */
export function hasStringStdout(error: unknown): error is Error & { stdout: string } {
  return error instanceof Error && "stdout" in error && typeof error.stdout === "string";
}

/** Allow bounded registry propagation without hiding read failures or repeating writes. */
export function verifyRegistryWrite(
  description: string,
  isVisible: () => boolean,
  timeoutMs: number = 5 * 60_000,
): void {
  const delay = new Int32Array(new SharedArrayBuffer(4));
  const attempts = Math.ceil(timeoutMs / 10_000);
  const deadline = performance.now() + timeoutMs;
  for (let attempt = 0; attempt <= attempts; attempt++) {
    if (isVisible()) return;
    const remaining = deadline - performance.now();
    if (attempt === attempts || remaining <= 0) break;
    console.error(
      `Waiting for npm registry visibility: ${description} (${attempt + 1}/${attempts}).`,
    );
    Atomics.wait(delay, 0, 0, Math.min(10_000, remaining));
  }
  throw new Error(
    `Npm registry write wasn't visible after ${timeoutMs / 60_000} minutes: ${description}`,
  );
}

/** Read a registry field without hiding authentication, transport, or parsing failures. */
function registryField(root: string, name: string, field: string, allowMissing: boolean): unknown {
  let output: string;
  try {
    output = execFileSync("vp", ["pm", "view", name, field, "--json"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (
      allowMissing &&
      hasStringStdout(error) &&
      !(parseMissingPackageError(error.stdout) instanceof type.errors)
    ) {
      console.error(`Registry entry ${name} is absent; treating it as a first publication.`);
      return undefined;
    }
    throw error;
  }
  return JSON.parse(output);
}

/** A registry 404 is allowed only during first-release preflight. */
export function distributionTags(
  root: string,
  name: string,
  allowMissing = false,
): Record<string, string> {
  const tags = registryField(root, name, "dist-tags", allowMissing);
  if (Array.isArray(tags)) throw new TypeError("Npm dist-tags must be an object, not an array.");
  return DistributionTags.assert(tags === undefined ? {} : tags);
}

/** Return integrity only for an existing version, never interpreting network failure as absence. */
export function publishedIntegrity(
  root: string,
  name: string,
  version: string,
  allowMissing: boolean,
): string | undefined {
  const value = registryField(root, name, "versions", allowMissing);
  const versions = PublishedVersions.assert(value === undefined ? [] : value);
  if (!versions.includes(version)) return undefined;
  return type("string > 0").assert(
    registryField(root, `${name}@${version}`, "dist.integrity", false),
  );
}
