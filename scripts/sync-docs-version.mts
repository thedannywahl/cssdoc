import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { parseDocsVersions } from "../docs/.vitepress/version-registry.ts";
import { cssDocSchema } from "../packages/core/src/generated/model-schema.ts";
import { advanceDocsVersion } from "./release-version.mts";

/** Retained whenever a release rewrites the registry. */
const REGISTRY_HEADER =
  "// Release-managed file. Do not edit manually; the release hook updates this registry.\n";

/** Plans and writes a release registry update after capturing its immutable artifacts. */
export async function syncDocsVersion(
  root: string,
  version: string,
  npmTag?: string,
): Promise<void> {
  const registry = join(root, "docs/.vitepress/versions.jsonc");
  const state = parseDocsVersions(readFileSync(registry, "utf8"));
  const next = advanceDocsVersion(state, version, npmTag);
  const stable = !next.next;
  const key = next.next ?? next.latest;
  const releases = join(root, "docs/releases");
  const target = join(releases, version);
  const schemas = {
    cssdoc: readFileSync(join(root, "packages/config/cssdoc.schema.json"), "utf8"),
    model: `${JSON.stringify(cssDocSchema, null, 2)}\n`,
  };
  if (existsSync(target)) {
    verifySnapshot(target, schemas, stable);
  } else {
    mkdirSync(releases, { recursive: true });
    const staging = mkdtempSync(join(releases, ".staging-"));
    try {
      mkdirSync(join(staging, "snapshot"));
      for (const [name, content] of Object.entries(schemas)) {
        writeFileSync(join(staging, "snapshot", `${name}.schema.json`), content);
      }
      if (stable) {
        const { snapshotRelease } = await import("../docs/scripts/snapshot-release.mts");
        await snapshotRelease(root, staging, { key, version });
      }
      renameSync(staging, target);
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  }
  const writeRegistry = () => {
    const temporary = mkdtempSync(join(dirname(registry), ".registry-"));
    try {
      const file = join(temporary, "versions.jsonc");
      writeFileSync(file, `${REGISTRY_HEADER}${JSON.stringify(next, null, 2)}\n`);
      renameSync(file, registry);
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  };
  const archiveKey = state.latest === next.latest ? undefined : state.latest;
  if (stable) {
    promoteDocs(root, target, archiveKey, writeRegistry);
  } else {
    writeRegistry();
  }
}

/** Publishes a frozen current tree, restoring both source locations if promotion fails. */
function promoteDocs(
  root: string,
  snapshot: string,
  archiveKey: string | undefined,
  writeRegistry: () => void,
): void {
  const docs = join(root, "docs");
  const current = join(docs, "src");
  const archive = archiveKey ? join(docs, "archive", archiveKey) : undefined;
  if (archive && existsSync(archive)) throw new Error(`Refusing to overwrite archive ${archive}`);
  const staging = mkdtempSync(join(docs, ".promotion-"));
  const replacement = join(staging, "replacement");
  const previous = join(staging, "previous");
  let committed = false;
  try {
    cpSync(join(snapshot, "docs"), replacement, { recursive: true });
    renameSync(current, previous);
    try {
      renameSync(replacement, current);
      if (archive) {
        mkdirSync(dirname(archive), { recursive: true });
        renameSync(previous, archive);
      }
      writeRegistry();
      committed = true;
    } catch (error) {
      restoreDocs(current, previous, replacement, archive);
      throw error;
    }
  } finally {
    // Keep the backup if rollback itself fails.
    if (committed || !existsSync(previous)) rmSync(staging, { recursive: true, force: true });
  }
}

/** Restores the prior source locations after a failed promotion. */
function restoreDocs(
  current: string,
  previous: string,
  replacement: string,
  archive: string | undefined,
): void {
  if (archive && existsSync(archive)) renameSync(archive, previous);
  if (existsSync(current)) renameSync(current, replacement);
  renameSync(previous, current);
}

/** Rejects attempts to replace an already-captured release with different artifacts. */
function verifySnapshot(target: string, schemas: Record<string, string>, stable: boolean): void {
  for (const [name, content] of Object.entries(schemas)) {
    const existing = readFileSync(join(target, "snapshot", `${name}.schema.json`), "utf8");
    if (existing !== content) throw new Error(`Refusing to overwrite ${name} schema in ${target}`);
  }
  if (stable && !existsSync(join(target, "playground/dist/playground.js"))) {
    throw new Error(`Missing stable release playground in ${target}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const state = parseDocsVersions(
    readFileSync(join(root, "docs/.vitepress/versions.jsonc"), "utf8"),
  );
  if (process.argv[2] !== "--check") {
    throw new Error("Usage: node scripts/sync-docs-version.mts --check");
  }
  const { version } = type({ version: "string" }).assert(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
  );
  const active = state.versions[state.next ?? state.latest];
  if (active?.release !== version) {
    throw new Error(`Docs release does not match package version ${version}`);
  }
  for (const name of ["cssdoc", "model"]) {
    if (!existsSync(join(root, "docs/releases", version, "snapshot", `${name}.schema.json`))) {
      throw new Error(`Missing ${version} release ${name} schema`);
    }
  }
}
