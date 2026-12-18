import { basename, dirname, isAbsolute, posix, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { CSSDOC_CONFIG_FILENAMES, findConfigFile, type CssDocConfigFile } from "@cssdoc/config";

/** A watcher glob, either workspace-wide or scoped to a relative base URI. */
type WatchPattern = string | { baseUri: string; pattern: string };

/** Rejects workspace-relative globs that could escape their configured root. */
function isSafeWatcherPattern(pattern: string): boolean {
  return !isAbsolute(pattern) && !pattern.replaceAll("\\", "/").split("/").includes("..");
}

/** Workspace state used to build file-watcher registrations. */
interface WatchContext {
  supportsRelativePatterns: boolean;
  workspaceRoots: readonly string[];
  configFiles: ReadonlyMap<string, CssDocConfigFile>;
  providerInputs: ReadonlyMap<string, { sourcePaths: readonly string[]; complete: boolean }>;
  checkerInputs?: readonly string[];
  rootFor: (path: string) => string | undefined;
}

/** Adds a deduplicated glob rooted at a workspace or external directory. */
function addWatcherPattern(
  patterns: Map<string, { baseUri: string; pattern: string }>,
  root: string,
  pattern: string,
): void {
  const baseUri = pathToFileURL(root).href;
  patterns.set(`${baseUri}\0${pattern}`, { baseUri, pattern });
}

/** Watches every inherited configuration, including those outside the workspace. */
function addExtendedConfigPatterns(
  patterns: Map<string, { baseUri: string; pattern: string }>,
  root: string,
  config: CssDocConfigFile,
): void {
  const pending = [...config.extendsFiles];
  const seen = new Set<string>();
  while (pending.length > 0) {
    const extended = pending.pop();
    if (!extended || seen.has(extended.filePath)) continue;
    seen.add(extended.filePath);
    const extendedPath = relative(root, extended.filePath).split(sep).join("/");
    if (!extendedPath.startsWith("../") && extendedPath !== "..") {
      addWatcherPattern(patterns, root, extendedPath);
    } else {
      addWatcherPattern(
        patterns,
        dirname(extended.filePath),
        extended.filePath.split(sep).at(-1) ?? "",
      );
    }
    pending.push(...extended.extendsFiles);
  }
}

/** Adds source, provider, and inherited configuration watchers. */
function addConfigWatcherPatterns(
  context: WatchContext,
  patterns: Map<string, { baseUri: string; pattern: string }>,
  root: string,
  config: CssDocConfigFile,
): void {
  const prefix = relative(root, dirname(config.filePath)).split(sep).join("/");
  const addConfigPattern = (pattern: string): void => {
    if (!isSafeWatcherPattern(pattern)) return;
    addWatcherPattern(patterns, root, posix.normalize([prefix, pattern].filter(Boolean).join("/")));
  };
  for (const pattern of config.sources ?? ["**/*.css"]) addConfigPattern(pattern);
  for (const provider of config.providers) {
    if (provider.path.startsWith(".")) addConfigPattern(provider.path);
  }
  for (const path of context.providerInputs.get(config.filePath)?.sourcePaths ?? []) {
    addWatcherPattern(patterns, dirname(path), basename(path));
  }
  addExtendedConfigPatterns(patterns, root, config);
}

/** Adds default and configuration-specific watchers for one workspace. */
function addWorkspaceWatcherPatterns(
  context: WatchContext,
  patterns: Map<string, { baseUri: string; pattern: string }>,
  root: string,
): void {
  for (const filename of CSSDOC_CONFIG_FILENAMES) {
    addWatcherPattern(patterns, root, `**/${filename}`);
  }
  addWatcherPattern(patterns, root, "**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts,json,jsonc}");
  if (!findConfigFile(root)) addWatcherPattern(patterns, root, "**/*.css");
  for (const config of context.configFiles.values()) {
    if (context.rootFor(config.filePath) === root) {
      addConfigWatcherPatterns(context, patterns, root, config);
    }
  }
}

/** Builds client-compatible watcher patterns from the current workspace state. */
export function watcherPatterns(context: WatchContext): WatchPattern[] {
  if (!context.supportsRelativePatterns || context.workspaceRoots.length === 0) {
    return [
      "**/*.{css,scss,less,vue,svelte,astro,html,js,jsx,ts,tsx,mjs,cjs,mts,cts,md,mdx,json,jsonc}",
    ];
  }
  const patterns = new Map<string, { baseUri: string; pattern: string }>();
  for (const root of context.workspaceRoots) addWorkspaceWatcherPatterns(context, patterns, root);
  for (const path of context.checkerInputs ?? []) {
    addWatcherPattern(patterns, dirname(path), basename(path));
  }
  return [...patterns.values()];
}
