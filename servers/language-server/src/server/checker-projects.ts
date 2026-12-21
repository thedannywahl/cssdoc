import { existsSync } from "node:fs";
import { dirname, normalize, resolve, sep } from "node:path";

import type { CssInterpolationRange } from "@cssdoc/core";
import type { CssProjection } from "@cssdoc/embedded";
import type * as ts from "typescript-checker";

import { checkerInterpolations } from "./checker-interpolations.ts";
import { isWithinWorkspace } from "./paths.ts";

/** Compiler API loaded only for a workspace with a TypeScript configuration. */
type TypeScript = typeof ts;

/** Uses the same path spelling for client overlays and compiler host requests. */
function overlayKey(compiler: TypeScript, path: string): string {
  const key = normalize(resolve(path));
  return compiler.sys.useCaseSensitiveFileNames ? key : key.toLowerCase();
}

/** A reusable TypeScript language service for one configuration. */
interface CheckerProject {
  service: ts.LanguageService;
  state: CheckerProjectState;
  configInputs: Set<string>;
}

/** Mutable snapshots shared with the TypeScript service host. */
interface CheckerProjectState {
  overlays: ReadonlyMap<string, string>;
  version: number;
  diskVersion: number;
  watchDirty: boolean;
}

/** Finds the nearest tsconfig without traversing outside the workspace. */
function projectConfig(
  path: string,
  root: string,
  overlays?: ReadonlyMap<string, string>,
): string | undefined {
  let directory = dirname(path);
  while (true) {
    if (!isWithinWorkspace(root, directory)) return undefined;
    const candidate = `${directory}${sep}tsconfig.json`;
    if (overlays?.has(candidate) || existsSync(candidate)) return candidate;
    if (directory === root) return undefined;
    const parent = dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}

/** Loads compiler settings and reports invalid configuration instead of guessing. */
function parseProjectConfig(
  compiler: TypeScript,
  config: string,
  overlays: ReadonlyMap<string, string>,
  report: (message: string) => void,
  configInputs: Set<string>,
): ts.ParsedCommandLine | undefined {
  const describe = (diagnostic: ts.Diagnostic): string =>
    compiler.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
  const parsed = compiler.getParsedCommandLineOfConfigFile(
    config,
    {},
    {
      ...compiler.sys,
      fileExists: (path) =>
        overlays.has(overlayKey(compiler, path)) || compiler.sys.fileExists(path),
      readFile: (path) => {
        configInputs.add(path);
        return overlays.get(overlayKey(compiler, path)) ?? compiler.sys.readFile(path);
      },
      onUnRecoverableConfigFileDiagnostic: (diagnostic) =>
        report(`Cannot load TypeScript project ${config}: ${describe(diagnostic)}`),
    },
  );
  if (!parsed) return undefined;
  if (parsed.errors.length > 0) {
    report(`Cannot load TypeScript project ${config}: ${parsed.errors.map(describe).join("\n")}`);
    return undefined;
  }
  return parsed;
}

/** Creates the compiler service for one valid project configuration. */
function createProject(
  compiler: TypeScript,
  config: string,
  overlays: ReadonlyMap<string, string>,
  report: (message: string) => void,
): CheckerProject | undefined {
  const configInputs = new Set<string>();
  const parsed = parseProjectConfig(compiler, config, overlays, report, configInputs);
  if (!parsed) return undefined;
  const state: CheckerProjectState = {
    overlays: new Map(),
    version: 0,
    diskVersion: 0,
    watchDirty: true,
  };
  const host: ts.LanguageServiceHost = {
    getCompilationSettings: () => parsed.options,
    getCurrentDirectory: () => dirname(config),
    getDefaultLibFileName: (options) => compiler.getDefaultLibFilePath(options),
    getScriptFileNames: () => parsed.fileNames,
    getProjectReferences: () => parsed.projectReferences,
    getProjectVersion: () => String(state.version),
    getScriptVersion: (file) => {
      const text = state.overlays.get(overlayKey(compiler, file));
      return text === undefined ? `disk:${state.diskVersion}` : `open:${text}`;
    },
    getScriptSnapshot: (file) => {
      const text = state.overlays.get(overlayKey(compiler, file)) ?? compiler.sys.readFile(file);
      return text === undefined ? undefined : compiler.ScriptSnapshot.fromString(text);
    },
    fileExists: (file) =>
      state.overlays.has(overlayKey(compiler, file)) || compiler.sys.fileExists(file),
    readFile: (file) =>
      state.overlays.get(overlayKey(compiler, file)) ?? compiler.sys.readFile(file),
    readDirectory: (...args) => compiler.sys.readDirectory(...args),
    directoryExists: (path) => compiler.sys.directoryExists(path),
    getDirectories: (path) => compiler.sys.getDirectories(path),
    useCaseSensitiveFileNames: () => compiler.sys.useCaseSensitiveFileNames,
    getNewLine: () => compiler.sys.newLine,
  };
  return { service: compiler.createLanguageService(host), state, configInputs };
}

/** Manages per-tsconfig checker reuse, overlays, invalidation, and disposal. */
export class CheckerProjects {
  private readonly projects = new Map<string, CheckerProject>();

  private readonly loadCompiler: () => TypeScript;
  private readonly rootFor: (path: string) => string | undefined;
  private readonly report: (message: string) => void;
  private readonly watchExternal?: () => void;
  private externalPaths: string[] = [];

  constructor(
    loadCompiler: () => TypeScript,
    rootFor: (path: string) => string | undefined,
    report: (message: string) => void,
    watchExternal?: () => void,
  ) {
    this.loadCompiler = loadCompiler;
    this.rootFor = rootFor;
    this.report = report;
    this.watchExternal = watchExternal;
  }

  /** Resolves finite return types for the current host source and open document overlays. */
  resolve(
    path: string,
    source: string,
    projection: CssProjection,
    overlays: ReadonlyMap<string, string>,
  ): CssInterpolationRange[] {
    const root = this.rootFor(path);
    const config = root && projectConfig(path, root, overlays);
    if (!config) return [];
    const compiler = this.loadCompiler();
    const normalized = new Map(
      [...overlays, [path, source] as const].map(([file, text]) => [
        overlayKey(compiler, file),
        text,
      ]),
    );
    let project = this.projects.get(config);
    if (!project) {
      project = createProject(compiler, config, normalized, this.report);
      if (!project) return [];
      this.projects.set(config, project);
    }
    const previous = project.state.overlays;
    if (
      previous.size !== normalized.size ||
      [...normalized].some(([file, text]) => previous.get(file) !== text)
    ) {
      project.state.overlays = normalized;
      project.state.version++;
      project.state.watchDirty = true;
    }
    const program = project.service.getProgram();
    if (!program) return [];
    if (project.state.watchDirty) {
      project.state.watchDirty = false;
      this.updateExternalPaths(compiler);
    }
    return checkerInterpolations(compiler, program, path, source, projection);
  }

  private updateExternalPaths(compiler: TypeScript): void {
    const library = dirname(compiler.getDefaultLibFilePath({}));
    const paths = [
      ...new Set(
        [...this.projects.values()].flatMap((project) =>
          this.externalProjectInputs(project, library),
        ),
      ),
    ].toSorted();
    if (
      paths.length === this.externalPaths.length &&
      paths.every((p, i) => p === this.externalPaths[i])
    ) {
      return;
    }
    this.externalPaths = paths;
    this.watchExternal?.();
  }

  private externalProjectInputs(project: CheckerProject, library: string): string[] {
    const configs = [...project.configInputs].filter((path) => !this.rootFor(path));
    const sources = (project.service.getProgram()?.getSourceFiles() ?? [])
      .map((file) => file.fileName)
      .filter((path) => dirname(path) !== library && !this.rootFor(path));
    return [...configs, ...sources];
  }

  /** Invalidates disk snapshots or discards projects after configuration changes. */
  invalidate(configChanged = false): void {
    if (configChanged) {
      this.dispose();
      return;
    }

    for (const project of this.projects.values()) {
      project.state.diskVersion++;
      project.state.version++;
      project.state.watchDirty = true;
    }
  }

  /** Indicates whether any compiler project currently owns cached state. */
  get active(): boolean {
    return this.projects.size > 0;
  }

  /** Files outside workspace roots needed by current projects. */
  get externalInputs(): readonly string[] {
    return this.externalPaths;
  }

  /** Releases projects when none of their documents remain open. */
  retain(openPaths: readonly string[]): void {
    const live = new Set(
      openPaths.flatMap((path) => {
        const root = this.rootFor(path);
        const config = root && projectConfig(path, root);
        return config ? [config] : [];
      }),
    );
    let removed = false;
    for (const [config, project] of this.projects) {
      if (live.has(config)) continue;
      project.service.dispose();
      this.projects.delete(config);
      removed = true;
    }
    if (removed && this.projects.size > 0) this.updateExternalPaths(this.loadCompiler());
    else if (this.projects.size === 0 && this.externalPaths.length > 0) {
      this.externalPaths = [];
      this.watchExternal?.();
    }
  }

  /** Releases all compiler project state. */
  dispose(): void {
    for (const project of this.projects.values()) project.service.dispose();
    this.projects.clear();
    if (this.externalPaths.length > 0) {
      this.externalPaths = [];
      this.watchExternal?.();
    }
  }
}
