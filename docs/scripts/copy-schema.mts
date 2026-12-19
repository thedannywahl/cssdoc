/**
 * Publish release snapshots, development schemas, and latest-stable aliases.
 *
 * @module
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { cssDocSchema as modelSchema } from "../../packages/core/src/generated/model-schema.ts";
import { docsVersionPath } from "../.vitepress/versions/version-registry.ts";
import { docsVersions } from "../.vitepress/versions/versions-node.ts";

/** Schema names published by the documentation site. */
type SchemaName = "cssdoc" | "cssdocignore" | "model";

/** Immutable releases that predate ignore schema publication. */
const releasesBeforeIgnoreSchema = new Set([
  "0.18.1",
  "0.19.0",
  "0.20.1",
  "1.0.0-beta.1",
  "1.0.0-beta.2",
  "1.0.0-rc.1",
  "1.0.0-rc.2",
  "1.0.0",
  "1.1.0-beta.1",
  "1.1.0-beta.2",
  "1.1.0-beta.3",
]);

/** Older immutable releases predate the ignore text schema. */
function hasSnapshotSchema(snapshot: string, name: SchemaName, release: string): boolean {
  if (name !== "cssdocignore" || existsSync(join(snapshot, `${name}.schema.json`))) return true;
  if (releasesBeforeIgnoreSchema.has(release)) return false;
  throw new Error(`Missing ${name} schema for ${release}`);
}

/** Reads the appropriate working-tree schema. */
function workingSchema(name: SchemaName): unknown {
  if (name === "model") return modelSchema;
  return JSON.parse(
    readFileSync(new URL(`../../packages/config/${name}.schema.json`, import.meta.url), "utf8"),
  );
}

/** Validates the schema document before assigning its canonical published ID. */
function schemaContent(source: unknown, name: string, release: string): string {
  if (
    source === null ||
    typeof source !== "object" ||
    Array.isArray(source) ||
    !("$schema" in source) ||
    source.$schema !== "http://json-schema.org/draft-07/schema#" ||
    !("type" in source || "$ref" in source)
  ) {
    throw new TypeError(`Invalid ${name} schema for ${release}`);
  }
  return `${JSON.stringify(
    {
      ...source,
      $id: `https://cssdoc.dev/schemas/${release}/${name}.schema.json`,
    },
    null,
    2,
  )}\n`;
}

/**
 * Publishes each schema with the canonical ID of the version it represents. The `schemas/` folder is
 * generated output, so it's cleared first: a release that's no longer registered, or a preview that
 * has ended, leaves nothing behind.
 */
export function publishSchemas(outDir: string): void {
  const docsRoot = fileURLToPath(new URL("../", import.meta.url));
  rmSync(join(outDir, "schemas"), { recursive: true, force: true });
  const snapshots = schemaSnapshots(docsRoot);
  for (const [release, snapshot] of snapshots) {
    for (const name of ["cssdoc", "cssdocignore", "model"] as const) {
      if (!hasSnapshotSchema(snapshot, name, release)) continue;
      const content = schemaContent(readSnapshot(snapshot, name), name, release);
      writeSchema(join(outDir, "schemas", release, `${name}.schema.json`), content);
    }
  }
  publishLineSchemas(outDir, snapshots);
  const latest = docsVersions.versions[docsVersions.latest];
  const snapshot = snapshots.get(latest.release);
  if (!snapshot) throw new Error(`Missing latest schemas for ${docsVersions.latest}`);
  for (const name of ["cssdoc", "cssdocignore", "model"] as const) {
    publishPreview(outDir, name);
    if (!hasSnapshotSchema(snapshot, name, latest.release)) continue;
    const content = schemaContent(readSnapshot(snapshot, name), name, latest.release);
    writeSchema(join(outDir, "schemas", `${name}.schema.json`), content);
    writeSchema(join(outDir, `${name}.schema.json`), content);
  }
}

/** Publishes each stable line's latest registered patch under its own schema ID. */
function publishLineSchemas(outDir: string, snapshots: Map<string, string>): void {
  for (const [line, version] of Object.entries(docsVersions.versions)) {
    if (line === docsVersions.next) continue;
    const snapshot = snapshots.get(version.release);
    if (!snapshot) throw new Error(`Missing schemas for documentation line ${line}`);
    for (const name of ["cssdoc", "cssdocignore", "model"] as const) {
      if (!hasSnapshotSchema(snapshot, name, version.release)) continue;
      writeSchema(
        join(outDir, "schemas", line, `${name}.schema.json`),
        schemaContent(readSnapshot(snapshot, name), name, line),
      );
    }
  }
}

/** Collects historical schemas even after their release is no longer a switcher entry. */
function schemaSnapshots(docsRoot: string): Map<string, string> {
  const snapshots = new Map<string, string>();
  for (const [key, version] of Object.entries(docsVersions.versions)) {
    const releaseSnapshot = join(docsRoot, "releases", version.release, "snapshot");
    const snapshot = existsSync(releaseSnapshot)
      ? releaseSnapshot
      : join(docsRoot, docsVersionPath(docsVersions, key), "snapshot");
    snapshots.set(version.release, snapshot);
  }
  const releases = join(docsRoot, "releases");
  if (existsSync(releases)) {
    for (const entry of readdirSync(releases, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        snapshots.set(entry.name, join(releases, entry.name, "snapshot"));
      }
    }
  }
  return snapshots;
}

/** Publishes preview schemas only while the registry has an active preview. */
function publishPreview(outDir: string, name: SchemaName): void {
  if (!docsVersions.next) return;
  writeSchema(
    join(outDir, "schemas", "next", `${name}.schema.json`),
    schemaContent(workingSchema(name), name, "next"),
  );
}

/** Writes a schema after creating its release directory. */
function writeSchema(target: string, content: string): void {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

/** Reads an exact release schema without substituting a newer working-tree schema. */
function readSnapshot(directory: string, name: string): unknown {
  return JSON.parse(readFileSync(join(directory, `${name}.schema.json`), "utf8"));
}

if (process.argv[1] === import.meta.filename) {
  publishSchemas(fileURLToPath(new URL("../public/", import.meta.url)));
  console.log("Published versioned config and model schemas");
}
