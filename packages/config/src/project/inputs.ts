import { dirname, extname, relative, sep } from "node:path";

import { isPortableSourceKey, ModifierMatcher, type CssDocEntry } from "@cssdoc/core";
import { dialectForFilename, resolveParser, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  generatedRootOffsets,
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParser,
  resolveInterpolationRanges,
  type CssProjection,
  type EmbeddedOptions,
} from "@cssdoc/embedded";
import {
  createIndex,
  CssDocIndex,
  indexFromEntries,
  type ReferenceLookup,
  type ReferenceLookupScope,
  type ReferenceSource,
  type TemplateModuleExport,
  type TemplateModuleImport,
  type TemplateLocalComposition,
  type TemplateModuleResolver,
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
import {
  createProjectTemplateLinker,
  replaceSourceEntries,
  type ProjectSource,
  type ProjectTemplateLinker,
} from "./template-linking.ts";

/** Source indexes and errors collected before project-wide reference resolution. */
export interface ProjectInputs extends ReferenceLookup {
  providers: ReadonlyMap<string, ReferenceLookupScope>;
  /** Discovery/provider errors; nonempty messages mean the project is unsuitable for complete publication. */
  messages: readonly string[];
}

/** Selects parser-backed embedded options for one source path. */
export type ProjectEmbeddedOptions = (path: string) => Pick<
  EmbeddedOptions,
  | "resolveInterpolations"
  | "scanJavaScript"
  | "applyTemplateMetadata"
  | "findUndocumentedSelectorReferences"
> & {
  /** Optional host analysis, using the same parsed source as the scanner and resolver. */
  analyzeTemplates?: (
    source: string,
    projection: CssProjection,
    entries: readonly CssDocEntry[],
    options: EmbeddedOptions,
  ) => {
    imports: readonly TemplateModuleImport[];
    exports: readonly TemplateModuleExport[];
    compositions?: readonly TemplateLocalComposition[];
  };
  /** Optional same-file selector analysis. Entries must retain their order and identity fields. */
  applyLocalSelectorContexts?: (
    source: string,
    projection: CssProjection,
    entries: readonly CssDocEntry[],
    sourceKey: string,
    options: EmbeddedOptions,
  ) => CssDocEntry[];
};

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
  projection?: CssProjection;
  embeddedOptions: ReturnType<ProjectEmbeddedOptions> & EmbeddedOptions;
} {
  const host = detectEmbeddedHost(path);
  const embeddedOptions = { filename: path, host, ...(host ? embedded?.(path) : {}) };
  const projection = host ? projectCssWithInterpolations(text, embeddedOptions) : undefined;
  return {
    css: projection?.css ?? text,
    embeddedOptions,
    ...(projection ? { projection } : {}),
    parse: host ? projectionParser(text, embeddedOptions) : resolveParser(dialectForFilename(path)),
    ...(projection
      ? {
          interpolations: resolveInterpolationRanges(text, projection, embeddedOptions),
          recordEndOffsets: projectionRecordEnds(projection),
        }
      : {}),
  };
}

/** Rebuilds the index when host evidence identifies generated roots. */
function indexWithGeneratedRoots(
  css: string,
  text: string,
  projection: CssProjection | undefined,
  embeddedOptions: ReturnType<ProjectEmbeddedOptions> & EmbeddedOptions,
  indexOptions: NonNullable<Parameters<typeof createIndex>[1]>,
): CssDocIndex {
  const index = createIndex(css, indexOptions);
  if (embeddedOptions.host !== "js" || !projection || !embeddedOptions.applyTemplateMetadata) {
    return index;
  }
  const annotated = replaceSourceEntries(
    index,
    embeddedOptions.applyTemplateMetadata(text, projection, index.entries),
  );
  const roots = generatedRootOffsets(text, annotated.entries);
  return roots.length > 0
    ? createIndex(css, { ...indexOptions, generatedRootOffsets: roots })
    : index;
}

/** Parse one source independently, preserving its portable key and source positions. */
function indexProjectSource(
  path: string,
  root: string,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
  text = readUtf8File(path),
  embedded?: ProjectEmbeddedOptions,
): ProjectSource {
  const sourceKey = relative(root, path).split(sep).join("/");
  const host = detectEmbeddedHost(path);
  const extension = extname(path).toLowerCase();
  if (!host && ![".css", ".scss", ".sass", ".less"].includes(extension)) {
    throw new TypeError(`Unsupported project source type: ${sourceKey}`);
  }
  const { css, parse, interpolations, recordEndOffsets, projection, embeddedOptions } =
    projectSourceParsing(path, text, embedded);
  const indexOptions = {
    file: sourceKey,
    configuration,
    parse,
    interpolations,
    recordEndOffsets,
    deferInheritance: true,
  };
  const parsedIndex = indexWithGeneratedRoots(css, text, projection, embeddedOptions, indexOptions);
  const index = withHostMetadata(parsedIndex, text, projection, sourceKey, embeddedOptions);
  const templates =
    host === "js" && projection && embeddedOptions.analyzeTemplates
      ? embeddedOptions.analyzeTemplates(text, projection, index.entries, embeddedOptions)
      : undefined;
  return {
    sourceKey,
    index,
    templateEvidenceAvailable: host !== "js" || templates !== undefined,
    ...(templates ? { templates } : {}),
  };
}

/** Applies injected same-file analysis only to portable JavaScript sources. */
function withHostMetadata(
  index: CssDocIndex,
  text: string,
  projection: CssProjection | undefined,
  sourceKey: string,
  options: ReturnType<ProjectEmbeddedOptions> & EmbeddedOptions,
): CssDocIndex {
  if (options.host !== "js" || !projection || !isPortableSourceKey(sourceKey)) {
    return index;
  }
  const annotated = options.applyTemplateMetadata
    ? replaceSourceEntries(index, options.applyTemplateMetadata(text, projection, index.entries))
    : index;
  return options.applyLocalSelectorContexts
    ? replaceSourceEntries(
        annotated,
        options.applyLocalSelectorContexts(text, projection, annotated.entries, sourceKey, options),
      )
    : annotated;
}

/** Indexes each discovered source, retaining successful files when others fail. */
function indexProjectSources(
  config: CssDocConfigFile,
  root: string,
  messages: string[],
  load: typeof indexProjectSource = indexProjectSource,
  configuration = config.toConfiguration(),
): ProjectSource[] {
  const sources: ProjectSource[] = [];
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
  linkTemplates: ProjectTemplateLinker = createProjectTemplateLinker(),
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
  const complete = messages.length === 0;
  const workspace = { sources: linkTemplates(sources, complete), complete };
  const resolvedProviders = loadProviders(config);
  const providers = new Map<string, ReferenceLookupScope>();
  for (const [id, provider] of resolvedProviders.byId) {
    const baseHref = config.providers.find((declaration) => declaration.id === id)?.baseHref;
    providers.set(id, providerScope(provider, baseHref));
  }
  messages.push(...resolvedProviders.messages);
  return { workspace, providers, messages };
}

/** Load source/provider indexes and template contexts before inheritance and prose resolution. */
export function loadProjectInputs(
  config: CssDocConfigFile,
  configuration: ReturnType<CssDocConfigFile["toConfiguration"]> = config.toConfiguration(),
  embedded?: ProjectEmbeddedOptions,
  resolveModule?: TemplateModuleResolver,
): ProjectInputs {
  return collectProjectInputs(
    config,
    (path, root, sourceConfiguration) =>
      indexProjectSource(path, root, sourceConfiguration, undefined, embedded),
    resolveProviders,
    configuration,
    createProjectTemplateLinker(resolveModule),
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

/** Discards sources no longer belonging to the active project. */
function pruneSourceCache<T>(cache: Map<string, T>, keep: (path: string) => boolean): void {
  for (const path of cache.keys()) {
    if (!keep(path)) cache.delete(path);
  }
}

/** Reuses parsed overrides until their text or owning configuration changes. */
function createLiveSourceLoader(embedded?: ProjectEmbeddedOptions) {
  const cache = new Map<
    string,
    { config: CssDocConfigFile; text: string; source: ProjectSource }
  >();
  const load = (
    path: string,
    root: string,
    configuration: ReturnType<CssDocConfigFile["toConfiguration"]>,
    config: CssDocConfigFile,
    text: string,
  ): ProjectSource => {
    const cached = cache.get(path);
    if (cached?.config === config && cached.text === text) return cached.source;
    const source = indexProjectSource(path, root, configuration, text, embedded);
    cache.set(path, { config, text, source });
    return source;
  };
  return { cache, load };
}

/** Caches successfully parsed sources while rechecking discovery and file versions on each call. */
export function createProjectInputLoader(
  embedded?: ProjectEmbeddedOptions,
  resolveModule?: TemplateModuleResolver,
): ProjectInputLoader {
  const loadProviders = createProviderResultLoader();
  const linkTemplates = createProjectTemplateLinker(resolveModule);
  const cache = new Map<
    string,
    { config: CssDocConfigFile; version: string; source: ProjectSource }
  >();
  const live = createLiveSourceLoader(embedded);
  let currentConfigPath: string | undefined;
  const load: ProjectInputLoader = (config, overrides) => {
    const configPath = config.filePath;
    if (currentConfigPath !== configPath || config.fileNotFound || config.hasErrors) {
      cache.clear();
      live.cache.clear();
      linkTemplates.clear();
      currentConfigPath = configPath;
    }
    const visited = new Set<string>();
    const result = collectProjectInputs(
      config,
      (path, root, configuration) => {
        visited.add(path);
        const override = overrides?.get(path);
        if (override !== undefined) {
          return live.load(path, root, configuration, config, override);
        }
        const version = configFileVersion(path);
        const cached = cache.get(path);
        if (cached?.config === config && cached.version === version) {
          return cached.source;
        }
        const source = indexProjectSource(path, root, configuration, undefined, embedded);
        cache.set(path, { config, version, source });
        return source;
      },
      loadProviders,
      config.toConfiguration(),
      (sources, complete) => linkTemplates(sources, complete).map((source) => copySource(source)),
    );
    pruneSourceCache(cache, (path) => visited.has(path));
    pruneSourceCache(live.cache, (path) => visited.has(path) && overrides?.has(path) === true);
    return result;
  };
  load.forgetOverride = (path) => {
    live.cache.delete(path);
    linkTemplates.clear();
  };
  return load;
}
