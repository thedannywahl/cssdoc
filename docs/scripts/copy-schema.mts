/**
 * Publish release snapshots, development schemas, and latest-stable aliases.
 *
 * @module
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { cssDocSchema as modelSchema } from "../../packages/core/src/generated/model-schema.ts";
import { docsVersions } from "../.vitepress/versions.ts";

/** Publishes each schema with the canonical ID of the version it represents. */
export function publishSchemas(outDir: string): void {
  const docsRoot = fileURLToPath(new URL("../", import.meta.url));
  const aliases = new Map<string, string>();
  for (const [docsVersion, version] of Object.entries(docsVersions.versions)) {
    for (const name of ["cssdoc", "model"] as const) {
      const source: unknown =
        version.release === "next"
          ? name === "cssdoc"
            ? JSON.parse(
                readFileSync(
                  new URL("../../packages/config/cssdoc.schema.json", import.meta.url),
                  "utf8",
                ),
              )
            : modelSchema
          : JSON.parse(
              readFileSync(join(docsRoot, version.path, "snapshot", `${name}.schema.json`), "utf8"),
            );
      if (
        source === null ||
        typeof source !== "object" ||
        Array.isArray(source) ||
        !("$schema" in source) ||
        source.$schema !== "http://json-schema.org/draft-07/schema#" ||
        !("type" in source || "$ref" in source)
      ) {
        throw new TypeError(`Invalid ${name} schema for ${version.release}`);
      }
      const schema = {
        ...source,
        $id: `https://cssdoc.dev/schemas/${version.release}/${name}.schema.json`,
      };
      const content = `${JSON.stringify(schema, null, 2)}\n`;
      const target = join(outDir, "schemas", version.release, `${name}.schema.json`);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
      if (docsVersion === docsVersions.latest) aliases.set(name, content);
    }
  }
  for (const name of ["cssdoc", "model"] as const) {
    const content = aliases.get(name);
    if (!content) throw new Error(`Missing latest ${name} schema for ${docsVersions.latest}`);
    writeFileSync(join(outDir, "schemas", `${name}.schema.json`), content);
    writeFileSync(join(outDir, `${name}.schema.json`), content);
  }
}

if (process.argv[1] === import.meta.filename) {
  publishSchemas(fileURLToPath(new URL("../public/", import.meta.url)));
  console.log("Published versioned config and model schemas");
}
