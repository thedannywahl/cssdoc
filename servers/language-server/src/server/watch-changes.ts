import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, matchesGlob, relative, resolve, sep } from "node:path";

import { CSSDOC_CONFIG_FILENAMES, type CssDocConfigFile } from "@cssdoc/config";
import { FileChangeType, type DidChangeWatchedFilesParams } from "vscode-languageserver/node";

import { isCheckerConfiguration, isCheckerInput } from "./checker-watch.ts";
import { fsPathOf } from "./paths.ts";
import type { ScopeGroup } from "./scopes.ts";

/** Cached inputs and reporting needed to classify watched paths. */
interface WatchChangeContext {
  configFiles: ReadonlyMap<string, CssDocConfigFile>;
  providerInputs: ReadonlyMap<string, { sourcePaths: readonly string[]; complete: boolean }>;
  warn: (message: string) => void;
}

/** Effects of watched changes on CSSDoc scopes and checker projects. */
interface WatchedChanges {
  paths: string[];
  configChanged: boolean;
  scopedConfigChange: boolean;
  checkerChanged: boolean;
  checkerConfigChanged: boolean;
}

/** Classifies watched changes without expanding unrelated CSSDoc scopes. */
export function classifyWatchedChanges(
  event: DidChangeWatchedFilesParams,
  context: WatchChangeContext,
  cssPaths: readonly string[],
  checkerActive: boolean,
  checkerCanStart: boolean,
): WatchedChanges | undefined {
  const checkerChanges = event.changes.filter(({ uri }) => {
    const path = fsPathOf(uri);
    return (
      path !== undefined &&
      ((checkerActive && isCheckerInput(path)) ||
        (checkerCanStart && basename(path) === "tsconfig.json"))
    );
  });
  const checkerUris = new Set(checkerChanges.map(({ uri }) => uri));
  const changes = event.changes.filter(({ uri }) => {
    const path = fsPathOf(uri);
    return path
      ? cssPaths.includes(path) ||
          checkerUris.has(uri) ||
          mayBeConfig(context, path) ||
          mayBeProjectSource(context, path) ||
          mayBeProvider(context, path)
      : uri.endsWith(".json") || uri.endsWith(".jsonc");
  });
  if (changes.length === 0) return undefined;
  const paths = changes.flatMap(({ uri }) => {
    const path = fsPathOf(uri);
    return path ? [path] : [];
  });
  const configChanged =
    paths.some((path) => mayBeConfig(context, path)) ||
    changes.some(({ uri }) => !fsPathOf(uri) && (uri.endsWith(".json") || uri.endsWith(".jsonc")));
  const scopedConfigChange =
    configChanged &&
    changes.every(({ uri, type }) => {
      const path = fsPathOf(uri);
      return (
        path !== undefined &&
        type === FileChangeType.Changed &&
        canRefreshConfigScope(context, path)
      );
    });
  return {
    paths,
    configChanged,
    scopedConfigChange,
    checkerChanged: checkerChanges.length > 0,
    checkerConfigChanged: checkerChanges.some(({ uri, type }) => {
      const path = fsPathOf(uri);
      return (
        type !== FileChangeType.Changed || (path !== undefined && isCheckerConfiguration(path))
      );
    }),
  };
}

/** Selects changed scopes while allowing removed external scopes to leave the cache. */
export function selectScopesToRefresh(
  groups: Map<string, ScopeGroup>,
  affectedPaths: readonly string[] | undefined,
  previousKeys: ReadonlySet<string>,
  scopeKeyForPath: (path: string) => string,
  context: WatchChangeContext,
): { rebuildAll: boolean; affectedKeys: Set<string> } {
  let rebuildAll = affectedPaths === undefined;
  const affectedKeys = new Set<string>();
  for (const path of affectedPaths ?? []) {
    const matchingKeys = [...groups].flatMap(([key, group]) =>
      group.files.includes(path) ||
      containsConfigPath([group.configFile], path, false) ||
      configUsesProvider(context, group.configFile, path)
        ? [key]
        : [],
    );
    const previousKey = scopeKeyForPath(path);
    if (matchingKeys.length === 0 && !(previousKeys.has(previousKey) && !groups.has(previousKey))) {
      rebuildAll = true;
    }
    for (const key of matchingKeys) affectedKeys.add(key);
  }
  return { rebuildAll, affectedKeys };
}

/** Searches loaded configuration inheritance without revisiting shared ancestors. */
function containsConfigPath(
  configs: CssDocConfigFile[],
  path: string,
  includeErrors: boolean,
): boolean {
  const pending = [...configs];
  const seen = new Set<string>();
  while (pending.length > 0) {
    const config = pending.pop();
    if (!config || seen.has(config.filePath)) continue;
    if (config.filePath === path || (includeErrors && config.hasErrors)) return true;
    seen.add(config.filePath);
    pending.push(...config.extendsFiles);
  }
  return false;
}

/** Conservatively identifies new files that may match a configured project source. */
export function mayBeProjectSource(context: WatchChangeContext, path: string): boolean {
  return [...context.configFiles.values()].some((config) => {
    if (config.fileNotFound || config.hasErrors) return false;
    const key = relative(dirname(config.filePath), path).split(sep).join("/");
    if (!key || key === ".." || key.startsWith("../") || isAbsolute(key)) return false;
    if (config.sources === undefined) return key.endsWith(".css");
    return config.sources.some((pattern) =>
      matchesGlob(key, pattern.startsWith("./") ? pattern.slice(2) : pattern),
    );
  });
}

/** Conservatively includes provider files that may not be project sources. */
export function mayBeProvider(context: WatchChangeContext, path: string): boolean {
  return [...context.configFiles.values()].some((config) =>
    configUsesProvider(context, config, path),
  );
}

/** Checks whether a configuration may use a changed provider path. */
function configUsesProvider(
  context: WatchChangeContext,
  config: CssDocConfigFile,
  path: string,
): boolean {
  const inputs = context.providerInputs.get(config.filePath);
  return (
    config.providers.some(
      (provider) =>
        provider.path.startsWith(".") &&
        matchesGlob(
          path.split(sep).join("/"),
          resolve(dirname(config.filePath), provider.path).split(sep).join("/"),
        ),
    ) ||
    (config.providers.length > 0 &&
      resolvedProviderUsesPath(
        context,
        inputs,
        path,
        config.providers.some((provider) => !provider.path.startsWith(".")),
      ))
  );
}

/** Conservatively matches provider inputs through either side of a symlink. */
function resolvedProviderUsesPath(
  context: WatchChangeContext,
  inputs: { sourcePaths: readonly string[]; complete: boolean } | undefined,
  path: string,
  missingMayMatch: boolean,
): boolean {
  if (!inputs?.complete || inputs.sourcePaths.includes(path)) return true;
  let realPath: string;
  try {
    realPath = realpathSync(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return missingMayMatch;
    }
    context.warn(`Cannot resolve changed path ${path}: ${String(error)}`);
    return true;
  }
  try {
    return inputs.sourcePaths.some((source) => realpathSync(source) === realPath);
  } catch (error) {
    context.warn(`Cannot resolve provider inputs for ${path}: ${String(error)}`);
    return true;
  }
}

/** Identifies paths that may affect configuration. */
export function mayBeConfig(context: WatchChangeContext, path: string): boolean {
  const name = basename(path);
  if (name === "package.json" || CSSDOC_CONFIG_FILENAMES.some((file) => file === name)) {
    return true;
  }
  const pending = [...context.configFiles.values()];
  return containsConfigPath(pending, path, name.endsWith(".json") || name.endsWith(".jsonc"));
}

/** Determines whether a changed configuration can refresh only its scope. */
export function canRefreshConfigScope(context: WatchChangeContext, path: string): boolean {
  const configs = [...context.configFiles.values()];
  return (
    basename(path) !== "package.json" &&
    existsSync(path) &&
    !configs.some((config) => config.hasErrors) &&
    containsConfigPath(configs, path, false)
  );
}
