import { dirname, extname, relative, sep } from "node:path";

import { ModifierMatcher, type CssDocEntry } from "@cssdoc/core";
import { dialectForFilename, resolveParser, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParser,
  resolveInterpolationRanges,
  type EmbeddedOptions,
} from "@cssdoc/embedded";
import {
  createIndex,
  CssDocIndex,
  indexFromEntries,
  type ReferenceLookup,
  type ReferenceLookupScope,
  type ReferenceSource,
} from "@cssdoc/index";

import { configFileVersion } from "../config/loader.ts";
import type { CssDocConfigFile } from "../CssDocConfigFile.ts";
import {
  createProviderResultLoader,
  resolveProviders,
  type ResolvedProvider,
} from "../providers.ts";
import { readUtf8File } from "../read-utf8.ts";
import { discoverProjectSources } from "./sources.ts";

/** Source indexes and errors collected before project-wide reference resolution. */
export interface ProjectInputs extends ReferenceLookup {
  providers: ReadonlyMap<string, ReferenceLookupScope>;
  /** Discovery/provider errors; nonempty messages mean the project is unsuitable for complete publication. */
  messages: readonly string[];
}

/** Selects parser-backed embedded options for one source path. */
export type ProjectEmbeddedOptions = (
  path: string,
) => Pick<EmbeddedOptions, "resolveInterpolations" | "scanJavaScript">;

/** Groups provider records by their original source key without guessing missing provenance. */
function providerScope(provider: ResolvedProvider, baseHref?: string): ReferenceLookupScope {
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
  return { sources, complete: provider.complete, ...(baseHref === undefined ? {} : { baseHref }) };
}

/** Projects embedded styles and selects the parser used for a project source. */
function projectSourceParsing(
  path: string,
  text: string,
  embedded?: ProjectEmbeddedOptions,
): {
  css: string;
  parse: CssParse;
  interpolations?: ReturnType<typeof projectCssWithInterpolations>["interpolations"];
  recordEndOffsets?: number[];
} {
  const host = detectEmbeddedHost(path);
  const embeddedOptions = { filename: path, host, ...(host ? embedded?.(path) : {}) };
  const projection = host ? projectCssWithInterpolations(text, embeddedOptions) : undefined;
  return {
    css: projection?.css ?? text,
    parse: host ? projectionParser(text, embeddedOptions) : resolveParser(dialectForFilename(path)),
    ...(projection
      ? {
          interpolations: resolveInterpolationRanges(text, projection, embeddedOptions),
          recordEndOffsets: projectionRecordEnds(projection),
        }
      : {}),
  };
}

/** Parse one source independently, preserving its portable key and source positions. */
function indexProjectSource(
  path: string,
  root: string,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
  text = readUtf8File(path),
  embedded?: ProjectEmbeddedOptions,
): ReferenceSource {
  const sourceKey = relative(root, path).split(sep).join("/");
  const host = detectEmbeddedHost(path);
  const extension = extname(path).toLowerCase();
  if (!host && ![".css", ".scss", ".sass", ".less"].includes(extension)) {
    throw new TypeError(`Unsupported project source type: ${sourceKey}`);
  }
  const { css, parse, interpolations, recordEndOffsets } = projectSourceParsing(
    path,
    text,
    embedded,
  );
  return {
    sourceKey,
    index: createIndex(css, {
      file: sourceKey,
      configuration,
      parse,
      interpolations,
      recordEndOffsets,
      deferInheritance: true,
    }),
  };
}

/** Indexes each discovered source, retaining successful files when others fail. */
function indexProjectSources(
  config: CssDocConfigFile,
  root: string,
  messages: string[],
  load: typeof indexProjectSource = indexProjectSource,
  configuration = config.toConfiguration(),
): ReferenceSource[] {
  const sources: ReferenceSource[] = [];
  for (const path of discoverProjectSources(config)) {
    try {
      sources.push(load(path, root, configuration));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      messages.push(`Cannot load project source "${relative(root, path)}": ${message}`);
    }
  }
  return sources;
}

/** Loads sources and providers using the supplied source parser. */
function collectProjectInputs(
  config: CssDocConfigFile,
  load?: typeof indexProjectSource,
  loadProviders = resolveProviders,
  configuration = config.toConfiguration(),
): ProjectInputs {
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
  const sources = indexProjectSources(config, root, messages, load, configuration);
  const workspace = { sources, complete: messages.length === 0 };
  const resolvedProviders = loadProviders(config);
  const providers = new Map<string, ReferenceLookupScope>();
  for (const [id, provider] of resolvedProviders.byId) {
    const baseHref = config.providers.find((declaration) => declaration.id === id)?.baseHref;
    providers.set(id, providerScope(provider, baseHref));
  }
  messages.push(...resolvedProviders.messages);
  return { workspace, providers, messages };
}

/** Load the configured sources and providers without resolving inheritance or cross-source links. */
export function loadProjectInputs(
  config: CssDocConfigFile,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]> = config.toConfiguration(),
  embedded?: ProjectEmbeddedOptions,
): ProjectInputs {
  return collectProjectInputs(
    config,
    (path, root, sourceConfiguration) =>
      indexProjectSource(path, root, sourceConfiguration, undefined, embedded),
    resolveProviders,
    configuration,
  );
}

/** Copies cached source facts so project consumers can't mutate the cache. */
function copySource(source: ReferenceSource): ReferenceSource {
  const { index } = source;
  return {
    ...source,
    index: new CssDocIndex(
      structuredClone([...index.records]),
      index.file,
      new ModifierMatcher(structuredClone(index.matcher.convention)),
      new Map(index.customPropertyValues),
      index.globalPrecedence,
      [...index.releaseStages],
    ),
  };
}

/** A source loader with explicit cleanup for cached live document overrides. */
interface ProjectInputLoader {
  (config: CssDocConfigFile, overrides?: ReadonlyMap<string, string>): ProjectInputs;
  forgetOverride: (path: string) => void;
}

/** Caches successfully parsed sources while rechecking discovery and file versions on each call. */
export function createProjectInputLoader(embedded?: ProjectEmbeddedOptions): ProjectInputLoader {
  const loadProviders = createProviderResultLoader();
  const cache = new Map<
    string,
    { config: CssDocConfigFile; version: string; source: ReferenceSource }
  >();
  const live = new Map<
    string,
    { config: CssDocConfigFile; text: string; source: ReferenceSource }
  >();
  const loadLiveSource = (
    path: string,
    root: string,
    configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
    config: CssDocConfigFile,
    text: string,
  ): ReferenceSource => {
    const cached = live.get(path);
    if (cached?.config === config && cached.text === text) {
      live.delete(path);
      live.set(path, cached);
      return copySource(cached.source);
    }
    const source = indexProjectSource(path, root, configuration, text, embedded);
    live.set(path, { config, text, source });
    if (live.size > 256) live.delete(live.keys().next().value!);
    return copySource(source);
  };
  const load: ProjectInputLoader = (config, overrides) =>
    collectProjectInputs(
      config,
      (path, root, configuration) => {
        const override = overrides?.get(path);
        if (override !== undefined) {
          return loadLiveSource(path, root, configuration, config, override);
        }
        const version = configFileVersion(path);
        const cached = cache.get(path);
        if (cached?.config === config && cached.version === version) {
          cache.delete(path);
          cache.set(path, cached);
          return copySource(cached.source);
        }
        const source = indexProjectSource(path, root, configuration, undefined, embedded);
        cache.set(path, { config, version, source });
        if (cache.size > 256) cache.delete(cache.keys().next().value!);
        return copySource(source);
      },
      loadProviders,
    );
  load.forgetOverride = (path) => {
    live.delete(path);
  };
  return load;
}
