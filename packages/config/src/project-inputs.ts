import { dirname, extname, relative, sep } from "node:path";

import type { CssDocEntry } from "@cssdoc/core";
import { dialectForFilename, resolveParser } from "@cssdoc/dialects";
import { detectEmbeddedHost, projectCss, projectionDialect } from "@cssdoc/embedded";
import {
  createIndex,
  indexFromEntries,
  type ReferenceLookup,
  type ReferenceLookupScope,
  type ReferenceSource,
} from "@cssdoc/index";

import type { CssDocConfigFile } from "./CssDocConfigFile.ts";
import { discoverProjectSources } from "./project-sources.ts";
import { resolveProviders, type ResolvedProvider } from "./providers.ts";
import { readUtf8File } from "./read-utf8.ts";

/** Source indexes and errors collected before project-wide reference resolution. */
export interface ProjectInputs extends ReferenceLookup {
  providers: ReadonlyMap<string, ReferenceLookupScope>;
  messages: readonly string[];
}

/** Groups provider records by their original source key without guessing missing provenance. */
function providerScope(provider: ResolvedProvider): ReferenceLookupScope {
  const groups = new Map<string | undefined, CssDocEntry[]>();
  for (const entry of provider.entries) {
    const key = entry.source?.file;
    const group = groups.get(key) ?? [];
    group.push(entry);
    groups.set(key, group);
  }
  const sources: ReferenceSource[] = [];
  for (const [sourceKey, entries] of groups) {
    sources.push({
      index: indexFromEntries(entries),
      ...(sourceKey === undefined ? {} : { sourceKey }),
    });
  }
  return { sources, complete: provider.complete };
}

/** Parse one source independently, preserving its portable key and source positions. */
function indexProjectSource(
  path: string,
  root: string,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
): ReferenceSource {
  const sourceKey = relative(root, path).split(sep).join("/");
  const text = readUtf8File(path);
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

/** Indexes each discovered source, retaining successful files when others fail. */
function indexProjectSources(
  config: CssDocConfigFile,
  root: string,
  messages: string[],
): ReferenceSource[] {
  const configuration = config.toConfiguration();
  const sources: ReferenceSource[] = [];
  for (const path of discoverProjectSources(config)) {
    try {
      sources.push(indexProjectSource(path, root, configuration));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      messages.push(`Cannot load project source "${relative(root, path)}": ${message}`);
    }
  }
  return sources;
}

/** Load the configured sources and providers without resolving inheritance or cross-source links. */
export function loadProjectInputs(config: CssDocConfigFile): ProjectInputs {
  if (config.fileNotFound || config.hasErrors) {
    return {
      workspace: { sources: [], complete: false },
      providers: new Map(),
      messages: [
        config.fileNotFound
          ? `Cannot load project: no cssdoc configuration was found at "${config.filePath}".`
          : `Cannot load project: ${config.getErrorSummary()}`,
      ],
    };
  }
  const root = dirname(config.filePath);
  const messages: string[] = [];
  const sources = indexProjectSources(config, root, messages);
  const workspace = { sources, complete: messages.length === 0 };
  const resolvedProviders = resolveProviders(config);
  const providers = new Map<string, ReferenceLookupScope>();
  for (const [id, provider] of resolvedProviders.byId) providers.set(id, providerScope(provider));
  messages.push(...resolvedProviders.messages);
  for (const provider of config.providers) {
    if (!provider.id) {
      messages.push(`Provider "${provider.path}" has no ID and cannot be referenced by name.`);
    }
  }
  return { workspace, providers, messages };
}
