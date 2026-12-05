import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";
import { expect, test } from "vite-plus/test";

const root = fileURLToPath(new URL("../../..", import.meta.url));

async function bundledInputs(entry) {
  const result = await build({
    absWorkingDir: root,
    stdin: { contents: `import ${JSON.stringify(entry)};`, resolveDir: root },
    bundle: true,
    write: false,
    metafile: true,
    packages: "external",
    platform: "node",
    format: "esm",
    logLevel: "silent",
  });
  return Object.values(result.metafile.outputs).flatMap((output) => Object.keys(output.inputs));
}

async function checkPackageEntries(path) {
  const manifest = JSON.parse(readFileSync(join(root, path), "utf8"));
  if (manifest.private) return;
  const directory = join(root, dirname(path));
  /* oxlint-disable eslint/no-await-in-loop -- Keep esbuild jobs sequential to limit resource usage. */
  for (const target of Object.values(manifest.exports)) {
    if (typeof target !== "string" || !target.endsWith(".mjs")) continue;
    const entry = join(directory, target);

    await expect(bundledInputs(entry)).resolves.not.toContain(relative(root, entry));
  }
  for (const target of Object.values(manifest.bin ?? {})) {
    const entry = join(directory, target);

    await expect(bundledInputs(entry)).resolves.toContain(relative(root, entry));
  }
  /* oxlint-enable eslint/no-await-in-loop */
}

test("unused public modules are tree-shaken but executable entries are retained", async () => {
  const manifests = globSync(
    [
      "packages/*/package.json",
      "emitters/*/package.json",
      "generators/*/package.json",
      "plugins/*/package.json",
      "syntaxes/*/*/package.json",
      "servers/*/package.json",
    ],
    { cwd: root },
  );

  expect(manifests.length).toBeGreaterThan(0);

  /* oxlint-disable eslint/no-await-in-loop -- Keep esbuild jobs sequential to limit resource usage. */
  for (const path of manifests) {
    await checkPackageEntries(path);
  }
  /* oxlint-enable eslint/no-await-in-loop */
}, 120_000);
