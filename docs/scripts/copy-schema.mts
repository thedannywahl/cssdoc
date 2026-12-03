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

/** Reads the immutable release snapshot or the appropriate working-tree schema. */
function workingSchema(name: "cssdoc" | "model"): unknown {
  if (name === "model") return modelSchema;
  return JSON.parse(
    readFileSync(new URL("../../packages/config/cssdoc.schema.json", import.meta.url), "utf8"),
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

/** Publishes each schema with the canonical ID of the version it represents. */
export function publishSchemas(outDir: string): void {
  publishNextRedirect(outDir);
  const docsRoot = fileURLToPath(new URL("../", import.meta.url));
  const snapshots = schemaSnapshots(docsRoot);
  for (const [release, snapshot] of snapshots) {
    for (const name of ["cssdoc", "model"] as const) {
      const content = schemaContent(readSnapshot(snapshot, name), name, release);
      writeSchema(join(outDir, "schemas", release, `${name}.schema.json`), content);
    }
  }
  publishLineSchemas(outDir, snapshots);
  const latest = docsVersions.versions[docsVersions.latest];
  const snapshot = snapshots.get(latest.release);
  if (!snapshot) throw new Error(`Missing latest schemas for ${docsVersions.latest}`);
  for (const name of ["cssdoc", "model"] as const) {
    publishPreview(outDir, name);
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
    for (const name of ["cssdoc", "model"] as const) {
      writeSchema(
        join(outDir, "schemas", line, `${name}.schema.json`),
        schemaContent(readSnapshot(snapshot, name), name, line),
      );
    }
  }
}

/** Keeps the package README preview URL available across preview and stable releases. */
export function publishNextRedirect(outDir: string): void {
  const file = join(outDir, "next", "index.html");
  const target = docsVersions.next ?? docsVersions.latest;
  if (target === "next") {
    rmSync(file, { force: true });
    return;
  }
  const href = `../${encodeURIComponent(target)}/`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `<!doctype html>\n<meta http-equiv="refresh" content="0; url=${href}">\n<title>cssdoc documentation</title>\n<a href="${href}">Continue to the documentation</a>\n`,
  );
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

/** Updates or removes preview aliases when the registry gains or loses next. */
function publishPreview(outDir: string, name: "cssdoc" | "model"): void {
  const preview = join(outDir, "schemas", "next", `${name}.schema.json`);
  if (docsVersions.next) {
    writeSchema(preview, schemaContent(workingSchema(name), name, "next"));
  } else {
    rmSync(preview, { force: true });
  }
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
