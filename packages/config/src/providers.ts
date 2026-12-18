/**
 * Resolve the upstream cssdoc **providers** a `cssdoc.json` declares (its `providers` field) into a flat
 * set of {@link CssDocEntry} plus a cross-link resolver. This is how a consumer scope learns another
 * provider's documented components — so the consumer's lint, hover, and docs recognize (and link to)
 * vendor classes it composes, without a `structureIgnore` escape hatch.
 *
 * A provider is consumed via its published, versioned model (`model.json`) or a source stylesheet
 * parsed on the spot with the provider's own convention. `extends`
 * carries configuration; `providers` carries components — the two are orthogonal.
 *
 * @module
 */

import { globSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, relative, resolve, sep } from "node:path";

import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  assertCustomBlockContracts,
  type CssDocEntry,
  isPortableSourceKey,
  parseCssDocs,
} from "@cssdoc/core";
import { ArkErrors, validateCssDocModelSnapshot } from "@cssdoc/core/schema";
import { DOT_CHAR } from "@cssdoc/regex";

import { configFileVersion, createConfigLoader } from "./config/loader.ts";
import { CssDocConfigFile, type ProviderRef } from "./CssDocConfigFile.ts";
import {
  LEGACY_PROVIDER_MODEL_VERSION,
  normalizeLegacyProviderEntries,
  normalizeLegacyProviderModel,
} from "./legacy-provider-model.ts";
import { readUtf8File } from "./read-utf8.ts";

/** Options for provider resolution. */
export interface ResolveProvidersOptions {
  /** Expand glob patterns in provider paths (e.g., `generated/*.css`). Default: true. */
  expandGlobs?: boolean;
  /**
   * How to handle circular provider references when expanding globs:
   * - `"first"`: use first occurrence in dependency tree
   * - `"last"`: use last occurrence in dependency tree
   * - `"ignore"`: skip silently
   * - `"warn"`: log and continue (default)
   * - `"error"`: fail fast
   */
  circularReferenceMode?: "first" | "last" | "ignore" | "warn" | "error";
}

/** Removes a leading selector dot before using a class as a lookup key. */
const stripDot = (name: string): string => (name.startsWith(DOT_CHAR) ? name.slice(1) : name);
/** Detects characters that make a provider path a glob pattern. */
const GLOB_SPECIAL = /[*?[\]{}()!]/;
/** Matches an optional final slash when normalizing provider page URLs. */
const HREF_TRAILING_SLASH = /\/?$/u;

/** Type-safe error check for TypeScript 6 compatibility (Error.isError is ES2026). */
const isErrorInstance = (error: unknown): error is Error => error instanceof Error;

/** The upstream components a config consumes, plus a resolver for links to their rendered pages. */
export interface ResolvedProviders {
  /** Every component/record the declared providers document. */
  entries: CssDocEntry[];
  /** Absolute paths resolved for provider inputs, including files that failed to load. */
  sourcePaths: readonly string[];
  /** Whether every declared provider path was resolved and loaded successfully. */
  complete: boolean;
  /** The doc-page URL for a class, from the owning provider's `baseHref` (`undefined` if none). */
  href: (className: string) => string | undefined;
  /** Resolution problems (missing file, parse/JSON error), one per provider that failed. */
  messages: string[];
  /** Resolved entries and availability for each explicitly named provider. */
  byId: ReadonlyMap<string, ResolvedProvider>;
}

/** One provider's resolved records and availability. */
export interface ResolvedProvider {
  /** Records loaded from this provider. */
  entries: readonly CssDocEntry[];
  /** Whether all configured inputs were loaded. */
  complete: boolean;
  /** Resolution failures specific to this provider. */
  messages: readonly string[];
}

/** Read and validate a versioned provider `model.json` snapshot. */
function loadModel(file: string): CssDocEntry[] {
  const data: unknown = JSON.parse(readUtf8File(file));
  if (Array.isArray(data)) {
    throw new TypeError(
      `legacy unversioned model array; regenerate with a producer supporting model schema ${CSSDOC_MODEL_SCHEMA_VERSION}`,
    );
  }
  if (data === null || typeof data !== "object") {
    throw new TypeError("expected a versioned model snapshot object");
  }
  if (!("modelSchemaVersion" in data)) {
    throw new TypeError(
      `missing modelSchemaVersion; regenerate with a producer supporting model schema ${CSSDOC_MODEL_SCHEMA_VERSION}`,
    );
  }
  const version: unknown = data.modelSchemaVersion;
  if (version !== CSSDOC_MODEL_SCHEMA_VERSION && version !== LEGACY_PROVIDER_MODEL_VERSION) {
    throw new TypeError(
      `unsupported modelSchemaVersion ${JSON.stringify(version)}; expected ${LEGACY_PROVIDER_MODEL_VERSION} or ${CSSDOC_MODEL_SCHEMA_VERSION}. Regenerate the provider model with a compatible cssdoc release`,
    );
  }
  const normalized =
    version === LEGACY_PROVIDER_MODEL_VERSION ? normalizeLegacyProviderModel(data) : data;
  const result = validateCssDocModelSnapshot(normalized);
  if (result instanceof ArkErrors) {
    const errors = result.issues.map((error) => {
      const path = error.path
        .map((key) => String(key).replaceAll("~", "~0").replaceAll("/", "~1"))
        .join("/");
      return `${path ? `/${path}` : "/"}: ${error.message}`;
    });
    throw new TypeError(`Invalid provider model: ${errors.join("; ")}`);
  }
  validateSourceKeys(result.entries);
  assertCustomBlockContracts(result.entries);
  return normalizeLegacyProviderEntries(result.entries, version);
}

/** Reject absolute or escaping paths in every model provenance source. */
function validateSourceKeys(entries: readonly CssDocEntry[]): void {
  for (const entry of entries) {
    const files = [
      entry.source?.file,
      entry.inheritedFrom?.file,
      ...Object.values(entry.inheritedFields ?? {}).map((origin) => origin.file),
      ...(entry.prose ?? []).map((body) => body.inheritedFrom?.file),
      ...entry.examples.flatMap((example) => [
        example.inheritedFrom?.file,
        example.prose?.inheritedFrom?.file,
      ]),
      ...[...entry.tokenProse, ...entry.related].map((item) => item.inheritedFrom?.file),
      ...(entry.selectorContexts ?? []).map((context) => context.target.sourceKey),
      ...entry.cssPropertiesDeclared.flatMap((property) =>
        (property.composedFrom ?? []).map((origin) => origin.sourceKey),
      ),
      ...[...(entry.prose ?? []), ...entry.examples.flatMap((example) => example.prose ?? [])]
        .flatMap((body) => body.links ?? [])
        .flatMap((link) =>
          "scope" in link.target && link.target.scope.kind !== "workspace"
            ? [link.target.scope.sourceKey]
            : [],
        ),
    ];
    if (files.some((key) => key !== undefined && !isPortableSourceKey(key))) {
      throw new TypeError("Invalid provider model: source keys must be portable project paths");
    }
  }
}

/** Parse a provider source stylesheet with its own governing `cssdoc.json` convention. */
function loadStylesheet(
  file: string,
  config: CssDocConfigFile = CssDocConfigFile.loadForFolder(dirname(file)),
): CssDocEntry[] {
  if (config.hasErrors) throw new Error(config.getErrorSummary());
  const configuration = config.toConfiguration();
  const sourceKey = relative(dirname(config.filePath), file).split(sep).join("/");
  return parseCssDocs(readUtf8File(file), { configuration, fileName: sourceKey });
}

/** Check if a path contains glob patterns. */
function hasGlobPattern(path: string): boolean {
  return GLOB_SPECIAL.test(path);
}

/**
 * Rewrite a `.foo-bar` base-class prefix per {@link ProviderRef.prefix} — anchored to the start of the
 * bare class name so it can only ever match a genuine prefix, not an incidental substring elsewhere in
 * it. Non-class base selectors (`[data-x]`, `:host`, `#id`) are left untouched; there's no prefix to
 * rewrite. `to` is spliced in verbatim, with no separator assumed.
 */
function rewriteEntryPrefix(
  entry: CssDocEntry,
  prefix: NonNullable<ProviderRef["prefix"]>,
): CssDocEntry {
  if (!entry.className?.startsWith(DOT_CHAR)) return entry;
  const bare = entry.className.slice(1);
  const pattern = prefix.isRegExp ? prefix.from : RegExp.escape(prefix.from);
  const re = new RegExp(`^(?:${pattern})`, "u");
  if (!re.test(bare)) return entry;
  return { ...entry, className: `${DOT_CHAR}${bare.replace(re, prefix.to ?? "")}` };
}

/** Mutable output accumulated while loading configured provider files. */
interface ProviderCollection {
  entries: CssDocEntry[];
  messages: string[];
  complete: boolean;
  hrefByClass: Map<string, string>;
}

/** Resolves a provider path or expands its glob, recording resolution failures. */
function resolveProviderPaths(
  provider: ProviderRef,
  from: string,
  requireFrom: ReturnType<typeof createRequire>,
  expandGlobs: boolean,
  collection: ProviderCollection,
): string[] {
  try {
    const pattern = provider.path.startsWith(".")
      ? resolve(from, provider.path)
      : requireFrom.resolve(provider.path);
    const paths =
      expandGlobs && hasGlobPattern(pattern)
        ? globSync(pattern, { cwd: from }).toSorted()
        : [pattern];
    if (paths.length === 0) {
      collection.messages.push(`Provider "${provider.path}": glob pattern matched no files`);
      collection.complete = false;
    }
    return paths;
  } catch (error) {
    const message = isErrorInstance(error) ? error.message : String(error);
    collection.messages.push(`Cannot resolve provider "${provider.path}": ${message}`);
    collection.complete = false;
    return [];
  }
}

/** Applies the configured policy when a provider path has already been visited. */
function skipRepeatedProvider(
  path: string,
  seen: Set<string>,
  mode: NonNullable<ResolveProvidersOptions["circularReferenceMode"]>,
  messages: string[],
): boolean {
  if (!seen.has(path)) return false;
  const message = `Circular provider reference detected: ${path}`;
  if (mode === "error") throw new Error(message);
  if (mode === "warn") messages.push(message);
  return mode === "first" || mode === "last" || mode === "ignore";
}

/** Loads one provider model or stylesheet and accumulates entries and page links. */
function collectProviderFile(
  path: string,
  provider: ProviderRef,
  collection: ProviderCollection,
  load: (path: string) => CssDocEntry[],
): void {
  let loaded: CssDocEntry[];
  try {
    loaded = load(path);
  } catch (error) {
    const message = isErrorInstance(error) ? error.message : String(error);
    collection.messages.push(
      `Cannot load provider "${provider.path}" (resolved to "${path}"): ${message}`,
    );
    collection.complete = false;
    return;
  }
  const base = provider.baseHref?.replace(HREF_TRAILING_SLASH, "/");
  for (const raw of loaded) {
    const entry = provider.prefix ? rewriteEntryPrefix(raw, provider.prefix) : raw;
    collection.entries.push(entry);
    if (base && entry.className) {
      collection.hrefByClass.set(stripDot(entry.className), `${base}${entry.name}.md`);
    }
  }
}

/** Inputs shared while resolving each provider declaration. */
interface ProviderResolutionContext {
  from: string;
  requireFrom: ReturnType<typeof createRequire>;
  expandGlobs: boolean;
  circularReferenceMode: NonNullable<ResolveProvidersOptions["circularReferenceMode"]>;
  seen: Map<string, Set<string>>;
  hrefByClass: Map<string, string>;
  sourcePaths: Set<string>;
  load: (path: string) => CssDocEntry[];
}

/** Resolves one provider's files while retaining its independent availability. */
function collectProvider(
  provider: ProviderRef,
  context: ProviderResolutionContext,
): { collection: ProviderCollection; skipped: boolean } {
  const collection: ProviderCollection = {
    entries: [],
    messages: [],
    complete: true,
    hrefByClass: context.hrefByClass,
  };
  const seenKey = provider.id ?? "";
  const seenPaths = context.seen.get(seenKey) ?? new Set<string>();
  context.seen.set(seenKey, seenPaths);
  let skipped = false;
  const paths = resolveProviderPaths(
    provider,
    context.from,
    context.requireFrom,
    context.expandGlobs,
    collection,
  );
  for (const path of paths) {
    context.sourcePaths.add(path);
    if (skipRepeatedProvider(path, seenPaths, context.circularReferenceMode, collection.messages)) {
      skipped = true;
      continue;
    }
    seenPaths.add(path);
    collectProviderFile(path, provider, collection, context.load);
  }
  return { collection, skipped };
}

/**
 * Resolve every provider a config declares. `.json` paths load a published model; other paths are
 * parsed as stylesheets. Paths starting with `.` resolve relative to the config file; the rest go
 * through Node resolution (so a package specifier works), mirroring `extends`.
 *
 * When `expandGlobs` is true (default), glob patterns in provider paths are expanded using Node's glob.
 */
export function resolveProviders(
  configFile: CssDocConfigFile,
  options?: ResolveProvidersOptions,
): ResolvedProviders {
  return resolveProvidersWithLoader(configFile, options, (path) =>
    path.endsWith(".json") ? loadModel(path) : loadStylesheet(path),
  );
}

/** Resolves providers using the supplied source loader. */
function resolveProvidersWithLoader(
  configFile: CssDocConfigFile,
  options: ResolveProvidersOptions | undefined,
  load: (path: string) => CssDocEntry[],
): ResolvedProviders {
  const entries: CssDocEntry[] = [];
  const messages: string[] = [];
  const hrefByClass = new Map<string, string>();
  const sourcePaths = new Set<string>();
  const context: ProviderResolutionContext = {
    expandGlobs: options?.expandGlobs !== false,
    circularReferenceMode: options?.circularReferenceMode ?? "warn",
    requireFrom: createRequire(configFile.filePath),
    from: dirname(configFile.filePath),
    seen: new Map(),
    hrefByClass,
    sourcePaths,
    load,
  };
  const byId = new Map<string, ResolvedProvider>();
  let complete = true;

  for (const provider of configFile.providers) {
    if (provider.id && byId.has(provider.id)) {
      throw new TypeError(`Duplicate provider ID "${provider.id}".`);
    }
    const { collection, skipped } = collectProvider(provider, context);
    entries.push(...collection.entries);
    messages.push(...collection.messages);
    if (provider.id) {
      byId.set(provider.id, {
        entries: collection.entries,
        complete: collection.complete && !skipped,
        messages: collection.messages,
      });
    }
    if (!collection.complete) complete = false;
  }

  return {
    entries,
    sourcePaths: [...sourcePaths],
    messages,
    complete,
    byId,
    href: (className) => hrefByClass.get(stripDot(className)),
  };
}

/**
 * Create a provider loader that reuses unchanged parsed files.
 *
 * Globs and resolution failures are checked on every call. Cached stylesheets are invalidated when
 * their content metadata, nearest config, or an inherited config layer changes.
 *
 * @returns A loader that reports provider resolution failures.
 */
export function createProviderResultLoader(): (config: CssDocConfigFile) => ResolvedProviders {
  const loadConfig = createConfigLoader();
  const cache = new Map<
    string,
    { version: string; config?: CssDocConfigFile; entries: CssDocEntry[] }
  >();
  const load = (path: string): CssDocEntry[] => {
    const version = configFileVersion(path);
    const config = path.endsWith(".json") ? undefined : loadConfig(dirname(path));
    const cacheConfig = config?.fileNotFound ? undefined : config;
    const cached = cache.get(path);
    if (cached?.version === version && cached.config === cacheConfig) {
      return structuredClone(cached.entries);
    }
    const entries = config ? loadStylesheet(path, config) : loadModel(path);
    if (cache.size >= 256 && !cache.has(path)) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(path, { version, config: cacheConfig, entries });
    return structuredClone(entries);
  };
  return (config) => resolveProvidersWithLoader(config, undefined, load);
}

/**
 * Create a cached provider loader that rejects incomplete provider sets.
 *
 * @returns A loader for lint hosts.
 */
export function createProviderLoader(): (config: CssDocConfigFile) => ResolvedProviders {
  const load = createProviderResultLoader();
  return (config) => {
    const providers = load(config);
    if (providers.messages.length > 0) throw new Error(providers.messages.join("\n"));
    return providers;
  };
}

/**
 * Resolve providers for a lint host, rejecting incomplete provider sets.
 *
 * @param config - The config declaring the providers.
 * @returns Resolved provider entries and links.
 */
export function resolveProvidersOrThrow(config: CssDocConfigFile): ResolvedProviders {
  const providers = resolveProviders(config);
  if (providers.messages.length > 0) throw new Error(providers.messages.join("\n"));
  return providers;
}
