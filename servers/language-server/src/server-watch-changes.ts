import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, matchesGlob, relative, resolve, sep } from "node:path";

import { CSSDOC_CONFIG_FILENAMES, type CssDocConfigFile } from "@cssdoc/config";

interface WatchChangeContext {
  configFiles: ReadonlyMap<string, CssDocConfigFile>;
  providerInputs: ReadonlyMap<string, { sourcePaths: readonly string[]; complete: boolean }>;
  warn: (message: string) => void;
}

/** Searches loaded configuration inheritance without revisiting shared ancestors. */
export function containsConfigPath(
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
export function configUsesProvider(
  context: WatchChangeContext,
  config: CssDocConfigFile,
  path: string,
): boolean {
  const inputs = context.providerInputs.get(config.filePath);
  return config.providers.some((provider) =>
    provider.path.startsWith(".")
      ? matchesGlob(
          path.split(sep).join("/"),
          resolve(dirname(config.filePath), provider.path).split(sep).join("/"),
        )
      : packageProviderUsesPath(context, inputs, path),
  );
}

function packageProviderUsesPath(
  context: WatchChangeContext,
  inputs: { sourcePaths: readonly string[]; complete: boolean } | undefined,
  path: string,
): boolean {
  if (!inputs?.complete || inputs.sourcePaths.includes(path)) return true;
  try {
    return inputs.sourcePaths.includes(realpathSync(path));
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
      context.warn(`Cannot resolve changed path ${path}: ${String(error)}`);
    }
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
