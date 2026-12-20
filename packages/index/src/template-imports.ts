import { isPortableSourceKey, type CssDocEntry } from "@cssdoc/core";

/** A host template exported under one module name. */
export interface TemplateModuleExport {
  /** Name available to value imports, including `default`. */
  exportedName: string;
  /** Documented target record. */
  entry: CssDocEntry;
  /** Whether the template denotes a component or reusable composition. */
  kind: "component" | "composition";
}

/** An unresolved imported interpolation attributed to its record. */
export interface TemplateModuleImport {
  /** Imported export name, including `default`. */
  importedName: string;
  /** Authored module specifier. */
  specifier: string;
  /** Documented record containing the interpolation. */
  owner: CssDocEntry;
  /** Inclusive UTF-16 interpolation offset. */
  start: number;
  /** Exclusive UTF-16 interpolation offset. */
  end: number;
  /** Host-classified interpolation position; other positions remain unclassified. */
  context?: "selector" | "statement";
}

/** A documented local composition used in another record's template. */
export interface TemplateLocalComposition {
  /** Documented record containing the interpolation. */
  owner: CssDocEntry;
  /** Documented record owned by the composed template. */
  target: CssDocEntry;
  /** Inclusive UTF-16 interpolation offset. */
  start: number;
  /** Exclusive UTF-16 interpolation offset. */
  end: number;
}

/** Host-supplied template evidence for one portable source. */
export interface TemplateModuleSource {
  /** Portable workspace-relative source key. */
  sourceKey: string;
  /** Imports in this source. */
  imports: readonly TemplateModuleImport[];
  /** Documented exports in this source. */
  exports: readonly TemplateModuleExport[];
}

/** Outcome of resolving one authored import. */
export type TemplateImportResolution =
  | {
      status: "resolved";
      sourceKey: string;
      reference: TemplateModuleImport;
      targetSourceKey: string;
      target: TemplateModuleExport;
    }
  | {
      status: "unresolved";
      sourceKey: string;
      reference: TemplateModuleImport;
      reason: "module" | "export" | "ambiguous";
    }
  | {
      status: "unavailable";
      sourceKey: string;
      reference: TemplateModuleImport;
    };

/** Optional host resolution; return a portable source key or leave default resolution in place. */
export type TemplateModuleResolver = (sourceKey: string, specifier: string) => string | undefined;

/** Extensions recognized by the embedded JavaScript host. */
const HOST_EXTENSIONS = [".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"];

/** Normalize path segments without allowing traversal beyond the workspace root. */
function normalizeRelativeParts(parts: string[], segments: readonly string[]): string | undefined {
  for (const part of segments) {
    if (part === "") return undefined;
    if (part === ".") continue;
    if (part !== "..") {
      parts.push(part);
      continue;
    }
    if (parts.length === 0) return undefined;
    parts.pop();
  }
  const key = parts.join("/");
  return isPortableSourceKey(key) ? key : undefined;
}

/** Resolve a relative specifier without allowing it to escape the workspace. */
function relativeKey(sourceKey: string, specifier: string): string | undefined {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return undefined;
  if (specifier.includes("\\") || specifier.includes("?") || specifier.includes("#")) {
    return undefined;
  }
  return normalizeRelativeParts(sourceKey.split("/").slice(0, -1), specifier.split("/"));
}

/** Maps a JavaScript host extension to a source TypeScript or TypeScript-module extension. */
function mapJsExtension(candidate: string): string[] {
  if (candidate.endsWith(".js")) {
    const base = candidate.slice(0, -3);
    return [`${base}.ts`, `${base}.tsx`];
  }
  if (candidate.endsWith(".mjs")) return [`${candidate.slice(0, -4)}.mts`];
  if (candidate.endsWith(".cjs")) return [`${candidate.slice(0, -4)}.cts`];
  return [candidate];
}

/** Builds exact, extension-mapped, and index module candidates. */
function moduleCandidates(key: string): string[] {
  const candidates = new Set<string>([key]);
  for (const candidate of mapJsExtension(key)) candidates.add(candidate);
  for (const indexCandidate of ["index.ts", "index.tsx", "index.js", "index.mts", "index.cts"]) {
    candidates.add(`${key}/${indexCandidate}`);
  }
  return [...candidates];
}

/** Finds uniquely resolved sources among module candidates. */
function candidateSources(
  candidates: readonly string[],
  sources: ReadonlyMap<string, TemplateModuleSource>,
): TemplateModuleSource[] {
  return candidates.flatMap((candidate) => {
    const direct = sources.get(candidate);
    if (direct) return [direct];
    return HOST_EXTENSIONS.flatMap((extension) => {
      const source = sources.get(candidate + extension);
      return source ? [source] : [];
    });
  });
}

/** Choose one exact or extension-expanded module without guessing between matches. */
function targetModule(
  sourceKey: string,
  specifier: string,
  sources: ReadonlyMap<string, TemplateModuleSource>,
  resolveModule: TemplateModuleResolver | undefined,
): { source: TemplateModuleSource } | { reason: "module" | "ambiguous" } {
  const resolved = resolveModule?.(sourceKey, specifier);
  if (resolved !== undefined) {
    if (!isPortableSourceKey(resolved)) {
      throw new TypeError("Module resolver must return a portable source key.");
    }
    const source = sources.get(resolved);
    return source ? { source } : { reason: "module" };
  }
  const key = relativeKey(sourceKey, specifier);
  if (key === undefined) return { reason: "module" };
  const exact = sources.get(key);
  if (exact) return { source: exact };
  const matches = candidateSources(moduleCandidates(key), sources);
  if (matches.length > 1) return { reason: "ambiguous" };
  return matches.length === 1 ? { source: matches[0] } : { reason: "module" };
}

/**
 * Link host-supplied imports to documented exports in a closed source set.
 *
 * This is authoring data, not public output. Bare specifiers and re-exports remain unresolved
 * unless a host resolver supplies the target. An incomplete source set never yields a target.
 *
 * @param modules - Sources and their host-derived import/export evidence.
 * @param options - Source-set completeness and optional host module resolution.
 * @returns One outcome per import, preserving source and import order.
 * @throws If a source key is invalid or duplicated, or a resolver returns an invalid key.
 */
export function resolveTemplateImports(
  modules: readonly TemplateModuleSource[],
  options: { complete: boolean; resolveModule?: TemplateModuleResolver },
): TemplateImportResolution[] {
  const sources = new Map<string, TemplateModuleSource>();
  for (const module of modules) {
    if (!isPortableSourceKey(module.sourceKey) || sources.has(module.sourceKey)) {
      throw new TypeError(
        `Invalid or duplicate template source key: ${JSON.stringify(module.sourceKey)}.`,
      );
    }
    sources.set(module.sourceKey, module);
  }
  return modules.flatMap(({ sourceKey, imports }) =>
    imports.map((reference): TemplateImportResolution => {
      if (!options.complete) return { status: "unavailable", sourceKey, reference };
      const target = targetModule(sourceKey, reference.specifier, sources, options.resolveModule);
      if ("reason" in target) {
        return { status: "unresolved", sourceKey, reference, reason: target.reason };
      }
      const { source } = target;
      const targets = source.exports.filter(
        ({ exportedName }) => exportedName === reference.importedName,
      );
      if (targets.length !== 1) {
        return {
          status: "unresolved",
          sourceKey,
          reference,
          reason: targets.length > 0 ? "ambiguous" : "export",
        };
      }
      return {
        status: "resolved",
        sourceKey,
        reference,
        targetSourceKey: source.sourceKey,
        target: targets[0],
      };
    }),
  );
}
