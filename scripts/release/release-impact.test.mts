import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import { readWorkspaceLock, releaseImpact } from "./release-impact.mts";

const core = { path: "packages/core", manifest: { name: "@cssdoc/core" } };
const html = { path: "packages/html", manifest: { name: "@cssdoc/html" } };
const docs = { path: "docs", manifest: { name: "@cssdoc/docs", private: true } };

test("keeps moved shared build inputs equivalent while excluding tests and Zed packaging", () => {
  const packages = [core, html, docs];
  const oldSharedInputs = ["scripts/package-version.mts", "scripts/sync-schema.mts"];
  const movedSharedInputs = [
    "scripts/package/package-version.mts",
    "scripts/generation/sync-schema.mts",
  ];

  const oldImpact = releaseImpact(oldSharedInputs, packages, packages);

  expect(oldImpact).toEqual(["@cssdoc/core", "@cssdoc/html"]);
  expect(releaseImpact(movedSharedInputs, packages, packages)).toEqual(oldImpact);
  expect(
    releaseImpact(
      [
        "scripts/package/package-version.test.mts",
        "scripts/generation/sync-schema.test.mts",
        "scripts/release/release-notes.mts",
      ],
      packages,
      packages,
    ),
  ).toEqual([]);
  expect(
    releaseImpact(["scripts/package-zed.sh", "scripts/editor/package-zed.sh"], packages, packages),
  ).toEqual([]);
});

test("distinguishes shipped changes from tests, docs, and development-only manifests", () => {
  const after = {
    ...core,
    manifest: { ...core.manifest, devDependencies: { vitest: "5.1.2" } },
  };

  expect(
    releaseImpact(
      [
        "packages/core/tests/parse.test.ts",
        "packages/core/README.md",
        "packages/core/package.json",
      ],
      [core, docs],
      [after, docs],
    ),
  ).toEqual([]);
  expect(
    releaseImpact(["packages/core/src/parse.ts", "docs/src/page.md"], [core, docs], [core, docs]),
  ).toEqual(["@cssdoc/core"]);
  expect(
    releaseImpact(
      ["packages/core/package.json"],
      [core],
      [{ ...core, manifest: { ...core.manifest, scripts: { prepack: "node prepare.mts" } } }],
    ),
  ).toEqual(["@cssdoc/core"]);
  expect(releaseImpact(["scripts/editor/package-zed.sh"], [core, docs], [core, docs])).toEqual([]);
  expect(releaseImpact(["scripts/generation/sync-schema.mts"], [core, docs], [core, docs])).toEqual(
    ["@cssdoc/core"],
  );
});

test("detects runtime transitive and integrity changes without requiring releases for dev lock churn", () => {
  const lock = {
    importers: {
      "packages/core": { dependencies: { runtime: { specifier: "^1", version: "1.0.0" } } },
    },
    packages: { "runtime@1.0.0": { resolution: { integrity: "original" } } },
    snapshots: { "runtime@1.0.0": {} },
  };
  const devOnly = { ...lock, packages: { ...lock.packages, "dev@2": {} } };

  expect(
    releaseImpact(["pnpm-lock.yaml"], [core], [core], { before: lock, after: devOnly }),
  ).toEqual([]);

  const modified = {
    ...lock,
    packages: { "runtime@1.0.0": { resolution: { integrity: "modified" } } },
  };

  expect(
    releaseImpact(["pnpm-lock.yaml"], [core], [core], { before: lock, after: modified }),
  ).toEqual(["@cssdoc/core"]);

  const transitive = {
    ...lock,
    packages: { ...lock.packages, "child@1.0.0": {} },
    snapshots: { "runtime@1.0.0": { dependencies: { child: "1.0.0" } }, "child@1.0.0": {} },
  };

  expect(
    releaseImpact(["pnpm-lock.yaml"], [core], [core], { before: lock, after: transitive }),
  ).toEqual(["@cssdoc/core"]);
  expect(() =>
    releaseImpact([], [core], [core], { before: lock, after: { ...lock, snapshots: {} } }),
  ).toThrow("Missing runtime lock entry");
});

test("reads the actual multi-document pnpm lock and rejects missing or invalid lock documents", () => {
  const lock = readWorkspaceLock(
    readFileSync(new URL("../../pnpm-lock.yaml", import.meta.url), "utf8"),
  );
  const languageServer = {
    path: "servers/language-server",
    manifest: { name: "@cssdoc/language-server" },
  };

  expect(releaseImpact([], [core], [core], { before: lock, after: lock })).toEqual([]);
  expect(
    releaseImpact([], [languageServer], [languageServer], { before: lock, after: lock }),
  ).toEqual([]);
  expect(() => readWorkspaceLock("bad: [")).toThrow("Flow sequence");
  expect(() => readWorkspaceLock("importers: {}")).toThrow("Expected one workspace");
});
