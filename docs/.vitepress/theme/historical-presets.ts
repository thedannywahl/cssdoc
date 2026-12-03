/// <reference types="vite/client" />

import { docsVersions } from "../versions/versions.ts";
import { createPresets } from "./playground/model/playground-presets.ts";
import type { Preset } from "./playground/model/playground-presets.ts";

/** Frozen legacy files, keyed by their build-time import paths. */
const examples = import.meta.glob<string>(
  [
    "../../archive/*/examples/tabs*.css",
    "../../archive/*/examples/cssdoc*.json",
    "../../archive/*/examples/cssdoc*.jsonc",
    "../../releases/*/examples/tabs*.css",
    "../../releases/*/examples/cssdoc*.json",
    "../../releases/*/examples/cssdoc*.jsonc",
    "../../../fixtures/migration/*/tabs*.css",
    "../../../fixtures/migration/*/cssdoc*.json",
    "../../../fixtures/migration/*/cssdoc*.jsonc",
  ],
  { eager: true, import: "default", query: "?raw" },
);

/** Load the frozen inputs specified by a historical documentation version. */
export function historicalPresets(version: string): Record<string, Preset> {
  const directory = docsVersions.versions[version]?.examples;
  if (directory === undefined) {
    throw new Error(`Missing examples for documentation version: ${version}`);
  }
  const read = (file: string): string => {
    const value = examples[`../../${directory}/${file}`];
    if (value === undefined) throw new Error(`Missing ${version} playground example: ${file}`);
    return value;
  };
  return createPresets({
    bem: { css: read("tabs.css"), config: read("cssdoc.json") },
    rscss: { css: read("tabs.rscss.css"), config: read("cssdoc.rscss.json") },
    bare: { css: read("tabs.bare.css"), config: read("cssdoc.bare.jsonc") },
  });
}
