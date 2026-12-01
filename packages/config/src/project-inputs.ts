import { readFileSync } from "node:fs";
import { dirname, extname, relative, sep } from "node:path";

import { dialectForFilename, resolveParser } from "@cssdoc/dialects";
import { detectEmbeddedHost, projectCss, projectionDialect } from "@cssdoc/embedded";
import { createIndex, type ReferenceLookupScope, type ReferenceSource } from "@cssdoc/index";

import type { CssDocConfigFile } from "./CssDocConfigFile.ts";
import { discoverProjectSources } from "./project-sources.ts";

/** Source indexes and errors collected before project-wide reference resolution. */
export interface ProjectInputs {
  workspace: ReferenceLookupScope;
  messages: readonly string[];
}

/** Parse one source independently, preserving its portable key and source positions. */
function indexProjectSource(
  path: string,
  root: string,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
): ReferenceSource {
  const sourceKey = relative(root, path).split(sep).join("/");
  const text = readFileSync(path, "utf8");
  const host = detectEmbeddedHost(path);
  const extension = extname(path).toLowerCase();
  if (!host && ![".css", ".scss", ".sass", ".less"].includes(extension)) {
    throw new TypeError(`Unsupported project source type: ${sourceKey}`);
  }
  const embeddedOptions = { filename: path, host };
  const css = host ? projectCss(text, embeddedOptions) : text;
  const dialect = host ? projectionDialect(text, embeddedOptions) : dialectForFilename(path);
  return {
    sourceKey,
    index: createIndex(css, {
      file: sourceKey,
      configuration,
      parse: resolveParser(dialect),
      deferInheritance: true,
    }),
  };
}

/** Load the configured sources without resolving inheritance or cross-source links. */
export function loadProjectInputs(config: CssDocConfigFile): ProjectInputs {
  const paths = discoverProjectSources(config);
  const root = dirname(config.filePath);
  const configuration = config.toConfiguration();
  const sources: ReferenceSource[] = [];
  const messages: string[] = [];
  for (const path of paths) {
    try {
      sources.push(indexProjectSource(path, root, configuration));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      messages.push(`Cannot load project source "${relative(root, path)}": ${message}`);
    }
  }
  return { workspace: { sources, complete: messages.length === 0 }, messages };
}
