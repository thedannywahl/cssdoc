import { existsSync } from "node:fs";
import { dirname, extname, normalize, resolve, sep } from "node:path";

import type { CssInterpolationRange } from "@cssdoc/core";
import type { CssProjection } from "@cssdoc/embedded";
import { createFileSystemFromSnapshot, createFileSystemLayer } from "typescript/fs";
import { type API, flattenDiagnosticMessage, type Project, type Snapshot } from "typescript/sync";

import { checkerInterpolations } from "./checker-interpolations.ts";
import { isWithinWorkspace } from "./paths.ts";

/** Uses the same path spelling for document overlays and compiler requests. */
function overlayKey(path: string): string {
  return normalize(resolve(path));
}

/** Script extensions accepted by TypeScript 7 project snapshots. */
const SCRIPT_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"]);

/** TypeScript project snapshots accept JavaScript and TypeScript source documents only. */
function isScriptFile(path: string): boolean {
  return SCRIPT_EXTENSIONS.has(extname(path));
}

/** A TypeScript program snapshot for one configured project. */
interface CheckerProject {
  snapshot: Snapshot;
  overlays: ReadonlyMap<string, string>;
  stale: boolean;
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

/** Creates a snapshot with the current open-document overlays. */
function createSnapshot(api: API, overlays: ReadonlyMap<string, string>): Snapshot {
  return api.createSnapshot({
    fileSystem: createFileSystemLayer([...overlays]),
    openFiles: [...overlays.keys()],
  });
}

/** Reports config parse errors rather than guessing at compiler options. */
function reportProjectErrors(
  project: Project,
  config: string,
  report: (message: string) => void,
): boolean {
  const { errors } = project.parsedCommandLine;
  if (errors.length === 0) return false;
  report(
    `Cannot load TypeScript project ${config}: ${errors
      .map((diagnostic) => flattenDiagnosticMessage(diagnostic, "\n"))
      .join("\n")}`,
  );
  return true;
}

/** Tracks configured TypeScript projects and their open-document overlays. */
export class CheckerProjects {
  private readonly projects = new Map<string, CheckerProject>();

  private readonly loadApi: () => API;
  private readonly rootFor: (path: string) => string | undefined;
  private readonly report: (message: string) => void;
  private readonly watchExternal?: () => void;
  private api: API | undefined;
  private externalPaths: string[] = [];

  constructor(
    loadApi: () => API,
    rootFor: (path: string) => string | undefined,
    report: (message: string) => void,
    watchExternal?: () => void,
  ) {
    this.loadApi = loadApi;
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
    if (!isScriptFile(path)) return [];
    const root = this.rootFor(path);
    const config = root && projectConfig(path, root, overlays);
    if (!config) return [];
    let { api } = this;
    if (!api) {
      api = this.loadApi();
      this.api = api;
    }
    const normalized = new Map(
      [...overlays, [path, source] as const]
        .filter(([file]) => isScriptFile(file))
        .map(([file, text]) => [overlayKey(file), text]),
    );
    const project = this.currentProject(api, config, normalized);
    if (!project) return [];
    const compilerProject = project.snapshot.getConfiguredProject(config);
    if (!compilerProject) return [];
    if (!existsSync(path)) return [];
    if (!compilerProject.parsedCommandLine.fileNames.some((file) => String(file) === path)) {
      return [];
    }
    return checkerInterpolations(
      compilerProject,
      compilerProject.program,
      path,
      source,
      projection,
    );
  }

  private currentProject(
    api: API,
    config: string,
    overlays: ReadonlyMap<string, string>,
  ): CheckerProject | undefined {
    const previous = this.projects.get(config);
    if (!previous) {
      const project = this.createProject(api, config, overlays);
      if (!project) return undefined;
      this.projects.set(config, project);
      this.updateExternalPaths();
      return project;
    }
    if (previous.stale || this.hasRemovedOverlays(previous.overlays, overlays)) {
      const project = this.replaceProject(api, config, previous, overlays);
      if (project) this.updateExternalPaths();
      return project;
    }
    if (!this.sameOverlays(previous.overlays, overlays)) {
      const project = this.updateProject(api, config, previous, overlays);
      if (project) this.updateExternalPaths();
      return project;
    }
    return previous;
  }

  private createProject(
    api: API,
    config: string,
    overlays: ReadonlyMap<string, string>,
  ): CheckerProject | undefined {
    const snapshot = createSnapshot(api, overlays);
    let retained = false;
    try {
      const compilerProject = snapshot.getConfiguredProject(config);
      if (!compilerProject) {
        this.report(`Cannot load TypeScript project ${config}: no configured project was created.`);
        return undefined;
      }
      if (reportProjectErrors(compilerProject, config, this.report)) return undefined;
      retained = true;
      return { snapshot, overlays, stale: false };
    } finally {
      if (!retained) snapshot.dispose();
    }
  }

  private replaceProject(
    api: API,
    config: string,
    previous: CheckerProject,
    overlays: ReadonlyMap<string, string>,
  ): CheckerProject | undefined {
    const next = this.createProject(api, config, overlays);
    previous.snapshot.dispose();
    if (!next) {
      this.projects.delete(config);
      return undefined;
    }
    this.projects.set(config, next);
    return next;
  }

  private updateProject(
    api: API,
    config: string,
    previous: CheckerProject,
    overlays: ReadonlyMap<string, string>,
  ): CheckerProject | undefined {
    const snapshot = previous.snapshot.update({
      fileSystem: createFileSystemFromSnapshot(
        previous.snapshot,
        createFileSystemLayer([...overlays]),
      ),
      openFiles: [...overlays.keys()],
    });
    let retained = false;
    try {
      const compilerProject = snapshot.getConfiguredProject(config);
      if (!compilerProject) {
        previous.snapshot.dispose();
        this.projects.delete(config);
        this.report(`Cannot load TypeScript project ${config}: no configured project was created.`);
        return undefined;
      }
      if (reportProjectErrors(compilerProject, config, this.report)) {
        previous.snapshot.dispose();
        this.projects.delete(config);
        return undefined;
      }
      previous.snapshot.dispose();
      const next = { snapshot, overlays, stale: false };
      this.projects.set(config, next);
      retained = true;
      return next;
    } finally {
      if (!retained) snapshot.dispose();
    }
  }

  private hasRemovedOverlays(
    previous: ReadonlyMap<string, string>,
    next: ReadonlyMap<string, string>,
  ): boolean {
    return [...previous.keys()].some((path) => !next.has(path));
  }

  private sameOverlays(
    previous: ReadonlyMap<string, string>,
    next: ReadonlyMap<string, string>,
  ): boolean {
    return (
      previous.size === next.size && [...previous].every(([path, text]) => next.get(path) === text)
    );
  }

  private updateExternalPaths(): void {
    const paths = new Set<string>();
    for (const [config, project] of this.projects) {
      const compilerProject = project.snapshot.getConfiguredProject(config);
      if (!compilerProject) continue;
      const { program } = compilerProject;
      for (const path of program.getConfigFileNames()) {
        if (!this.rootFor(path)) paths.add(path);
      }
      for (const path of program.getSourceFileNames()) {
        if (this.rootFor(path)) continue;
        const sourceFile = program.getSourceFile(path);
        if (sourceFile && !program.isSourceFileDefaultLibrary(sourceFile)) paths.add(path);
      }
    }
    const next = [...paths].toSorted();
    if (
      next.length === this.externalPaths.length &&
      next.every((path, index) => path === this.externalPaths[index])
    ) {
      return;
    }
    this.externalPaths = next;
    this.watchExternal?.();
  }

  /** Invalidates disk snapshots or discards projects after configuration changes. */
  invalidate(configChanged = false): void {
    if (configChanged) {
      for (const project of this.projects.values()) project.snapshot.dispose();
      this.projects.clear();
      this.updateExternalPaths();
      return;
    }
    for (const project of this.projects.values()) project.stale = true;
  }

  /** Files outside workspace roots needed by current projects. */
  get externalInputs(): readonly string[] {
    return this.externalPaths;
  }

  /** Indicates whether any compiler project currently owns cached state. */
  get active(): boolean {
    return this.projects.size > 0;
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
      project.snapshot.dispose();
      this.projects.delete(config);
      removed = true;
    }
    if (removed) this.updateExternalPaths();
  }

  /** Releases all compiler project state and the TypeScript API client. */
  dispose(): void {
    for (const project of this.projects.values()) project.snapshot.dispose();
    this.projects.clear();
    this.updateExternalPaths();
    this.api?.close();
    this.api = undefined;
  }
}
