import { expect, test } from "vite-plus/test";

import { validatePackedManifest } from "./packed-manifest.mts";

test("packed manifests must contain the candidate versions and resolved protocols", () => {
  const manifest = {
    name: "@cssdoc/cssdoc",
    version: "1.0.0",
    dependencies: { "@cssdoc/core": "1.0.0", postcss: "8.0.0" },
  };
  const versions = new Map([["@cssdoc/core", "1.0.0"]]);

  expect(() => validatePackedManifest(manifest, manifest, versions)).not.toThrow();
  expect(() =>
    validatePackedManifest(
      { ...manifest, dependencies: { "@cssdoc/core": "0.20.1" } },
      manifest,
      versions,
    ),
  ).toThrow("non-candidate dependency");
  expect(() => validatePackedManifest(manifest, manifest, new Map())).toThrow("missing candidate");
  expect(() =>
    validatePackedManifest(
      { ...manifest, devDependencies: { tool: "catalog:" } },
      manifest,
      versions,
    ),
  ).toThrow("unresolved dependency protocol");
  expect(() =>
    validatePackedManifest({ ...manifest, version: "0.20.1" }, manifest, versions),
  ).toThrow("Expected values to be strictly equal");
});
