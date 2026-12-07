import assert from "node:assert/strict";

import { type } from "arktype";

/** Manifest fields that determine installed candidate resolution. */
const manifestDefinition = {
  name: "string",
  version: "string",
  "private?": "boolean",
  "dependencies?": "Record<string, string>",
  "optionalDependencies?": "Record<string, string>",
  "peerDependencies?": "Record<string, string>",
  "devDependencies?": "Record<string, string>",
  "bin?": "string | Record<string, string>",
} as const;
/** Candidate metadata shared by packing and isolated consumer validation. */
export const CandidateManifest: type.instantiate<typeof manifestDefinition> =
  type(manifestDefinition);

/** Dependency fields that affect installed runtime resolution. */
export function runtimeDependencyRanges(
  manifest: typeof CandidateManifest.infer,
): Record<string, string> {
  return {
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  };
}

/** Reject unresolved protocols or cssdoc dependencies outside the candidate set. */
export function validatePackedManifest(
  input: unknown,
  expected: { name: string; version: string },
  versions: ReadonlyMap<string, string>,
): void {
  const packed = CandidateManifest.assert(input);
  assert.equal(packed.name, expected.name);
  assert.equal(packed.version, expected.version);
  for (const specifier of Object.values({
    ...runtimeDependencyRanges(packed),
    ...packed.devDependencies,
  })) {
    assert.ok(
      !["workspace:", "catalog:", "link:"].some((protocol) => specifier.startsWith(protocol)),
      `${packed.name}: unresolved dependency protocol ${specifier}`,
    );
  }
  for (const [name, version] of Object.entries(runtimeDependencyRanges(packed))) {
    if (!name.startsWith("@cssdoc/")) continue;
    assert.ok(versions.has(name), `${packed.name}: missing candidate dependency ${name}`);
    assert.equal(version, versions.get(name), `${packed.name}: non-candidate dependency ${name}`);
  }
}
