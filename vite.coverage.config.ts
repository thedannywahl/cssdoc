import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import rootConfig from "./vite.config.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const manifests = globSync(
  ["{packages,emitters,generators,plugins,servers}/*/package.json", "syntaxes/*/*/package.json"],
  { cwd: root },
).sort();

/** Whether a parsed package manifest is an object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Resolve one public JavaScript export to its source entry point. */
function sourceAlias(
  file: string,
  packageName: string,
  key: string,
  target: unknown,
): { find: RegExp; replacement: string } | undefined {
  if (typeof target !== "string") throw new TypeError(`Unsupported export ${key} in ${file}`);
  if (!target.startsWith("./dist/")) return undefined;
  if (!target.endsWith(".mjs")) throw new Error(`Unsupported export ${key} in ${file}`);
  const source = join(dirname(file), "src", `${target.slice("./dist/".length, -".mjs".length)}.ts`);
  if (!existsSync(source)) throw new Error(`Missing source for ${packageName}${key}: ${source}`);
  const name = packageName + (key === "." ? "" : key.slice(1));
  return { find: new RegExp(`^${RegExp.escape(name)}$`), replacement: source };
}

/** Map public JavaScript exports to their source entry points for coverage collection. */
function sourceAliases(manifestPath: string): Array<{ find: RegExp; replacement: string }> {
  const file = resolve(root, manifestPath);
  const manifest: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isRecord(manifest) || typeof manifest.name !== "string") {
    throw new Error(`Invalid package manifest: ${manifestPath}`);
  }
  if (manifest.exports === undefined) return [];
  if (!isRecord(manifest.exports)) throw new Error(`Invalid exports in ${manifestPath}`);
  const aliases: Array<{ find: RegExp; replacement: string }> = [];
  for (const [key, target] of Object.entries(manifest.exports)) {
    const alias = sourceAlias(file, manifest.name, key, target);
    if (alias) aliases.push(alias);
  }
  return aliases;
}

const config: UserConfig = mergeConfig(rootConfig, {
  resolve: { alias: manifests.flatMap((manifest) => sourceAliases(manifest)) },
});

export default config;
