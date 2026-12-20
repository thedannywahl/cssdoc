import { isDeepStrictEqual } from "node:util";

import { type } from "arktype";
import { parseAllDocuments } from "yaml";

/** Workspace manifest fields used by release-impact detection. */
const manifestDefinition = {
  name: "string",
  "private?": "boolean",
  "dependencies?": "Record<string, string>",
  "optionalDependencies?": "Record<string, string>",
  "devDependencies?": "Record<string, string>",
  "scripts?": "Record<string, string>",
} as const;
/** Validates manifests from either side of the Git comparison. */
export const ReleaseManifest: type.instantiate<typeof manifestDefinition> =
  type(manifestDefinition);

/** Package at one side of the comparison. */
export interface ReleasePackage {
  path: string;
  manifest: typeof ReleaseManifest.infer;
}

/** Lock metadata needed to trace installed runtime dependencies. */
const lockDefinition = {
  importers: {
    "[string]": {
      "dependencies?": { "[string]": { specifier: "string", version: "string" } },
      "optionalDependencies?": { "[string]": { specifier: "string", version: "string" } },
    },
  },
  packages: "Record<string, unknown>",
  snapshots: {
    "[string]": {
      "dependencies?": "Record<string, string>",
      "optionalDependencies?": "Record<string, string>",
    },
  },
} as const;
/** Validates the workspace dependency lock. */
const Lockfile: type.instantiate<typeof lockDefinition> = type(lockDefinition);
/** Recognizes a lock selector already containing its package name, as pnpm writes for aliases. */
const PACKAGE_SELECTOR = /^(?:@[^/]+\/)?[^@()/]+@/u;

/** Read pnpm's workspace lock, including its separate package-manager document. */
export function readWorkspaceLock(text: string): typeof Lockfile.infer {
  const documents = parseAllDocuments(text);
  for (const document of documents) {
    if (document.errors.length > 0) throw document.errors[0];
  }
  const values = documents.map((document): unknown => {
    const value: unknown = document.toJS();
    return value;
  });
  const candidates = values.filter(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "importers" in value &&
      typeof value.importers === "object" &&
      value.importers !== null &&
      Object.keys(value.importers).some((key) => key !== "."),
  );
  if (candidates.length !== 1) throw new Error("Expected one workspace dependency lock document.");
  return Lockfile.assert(candidates[0]);
}

/** Remove development-only fields without hiding scripts that affect packed output. */
function consumerFields(manifest: typeof ReleaseManifest.infer): Record<string, unknown> {
  const { devDependencies: _devDependencies, scripts, ...fields } = manifest;
  const buildScripts = Object.fromEntries(
    Object.entries(scripts ?? {}).filter(([name]) =>
      ["build", "prepare", "prepack", "postpack", "prepublishOnly"].includes(name),
    ),
  );
  return { ...fields, scripts: buildScripts };
}

/** Resolve npm aliases and ignore links to other workspace packages. */
function dependencyKey(name: string, version: string): string | undefined {
  if (version.startsWith("link:") || version.startsWith("workspace:")) return undefined;
  if (version.startsWith("npm:")) return version.slice(4);
  if (PACKAGE_SELECTOR.test(version)) return version;
  return `${name}@${version}`;
}

/** Require both the dependency graph and its archive identity. */
function runtimeEntry(
  lock: typeof Lockfile.infer,
  key: string,
): { snapshot: (typeof Lockfile.infer)["snapshots"][string]; resolution: unknown } {
  const snapshot = lock.snapshots[key];
  const resolution = lock.packages[key.split("(")[0]];
  if (snapshot === undefined || resolution === undefined) {
    throw new Error(`Missing runtime lock entry: ${key}`);
  }
  return { snapshot, resolution };
}

/** Runtime dependency graph and integrity records for one public workspace. */
function runtimeGraph(lock: typeof Lockfile.infer, path: string): Map<string, unknown> {
  const importer = lock.importers[path];
  if (importer === undefined) throw new Error(`Missing lockfile importer: ${path}`);
  const graph = new Map<string, unknown>();
  const queue = Object.entries({
    ...importer.dependencies,
    ...importer.optionalDependencies,
  }).map(([name, dependency]): [string, string] => [name, dependency.version]);
  // Array iteration visits appended transitive edges; visited keys bound cycles.
  for (const [name, version] of queue) {
    const key = dependencyKey(name, version);
    if (key === undefined || graph.has(key)) continue;
    const entry = runtimeEntry(lock, key);
    graph.set(key, entry);
    const { snapshot } = entry;
    queue.push(...Object.entries({ ...snapshot.dependencies, ...snapshot.optionalDependencies }));
  }
  return graph;
}

/** Whether a package-owned file can change its shipped result. */
function shippedChange(
  file: string,
  pkg: ReleasePackage,
  previous: ReleasePackage | undefined,
  current: ReleasePackage | undefined,
): boolean {
  if (!file.startsWith(`${pkg.path}/`)) return false;
  const relative = file.slice(pkg.path.length + 1);
  if (relative === "package.json" && previous && current) {
    return !isDeepStrictEqual(consumerFields(previous.manifest), consumerFields(current.manifest));
  }
  const parts = relative.split("/");
  return (
    !parts.some((part) => ["tests", "test", "docs", "benchmarks"].includes(part)) &&
    !relative.endsWith(".md") &&
    !relative.includes(".test.") &&
    !relative.includes(".spec.") &&
    !parts.at(-1)?.startsWith("tsconfig")
  );
}

/** Whether an input changes shared packed output, excluding the input's own tests. */
function sharedBuildChange(file: string): boolean {
  if (isExcludedBuildChange(file)) return false;
  return (
    file === "vite.config.base.ts" ||
    file === "vite.shared.ts" ||
    file.startsWith("scripts/package-") ||
    file.startsWith("scripts/package/package-") ||
    file.startsWith("scripts/sync-webref") ||
    file.startsWith("scripts/sync-schema") ||
    file.startsWith("scripts/sync-model-schema") ||
    file.startsWith("scripts/generation/sync-webref") ||
    file.startsWith("scripts/generation/sync-schema") ||
    file.startsWith("scripts/generation/sync-model-schema")
  );
}

/** Excludes test-only and Rust-only files from shared build impact. */
function isExcludedBuildChange(file: string): boolean {
  return (
    file === "scripts/package-zed.sh" ||
    file === "scripts/editor/package-zed.sh" ||
    file.includes(".test.") ||
    file.includes(".spec.")
  );
}

/** Compare one package's source and complete runtime closure. */
function packageNeedsRelease(
  pkg: ReleasePackage,
  files: readonly string[],
  before: readonly ReleasePackage[],
  after: readonly ReleasePackage[],
  locks: { before: typeof Lockfile.infer; after: typeof Lockfile.infer } | undefined,
): boolean {
  const previous = before.find((item) => item.path === pkg.path);
  const current = after.find((item) => item.path === pkg.path);
  if (files.some((file) => shippedChange(file, pkg, previous, current))) return true;
  if (locks === undefined || previous === undefined || current === undefined) return false;
  return !isDeepStrictEqual(
    runtimeGraph(locks.before, pkg.path),
    runtimeGraph(locks.after, pkg.path),
  );
}

/** Public packages requiring release notes; test/docs/dev-only changes stay out. */
export function releaseImpact(
  files: readonly string[],
  before: readonly ReleasePackage[],
  after: readonly ReleasePackage[],
  locks?: { before: typeof Lockfile.infer; after: typeof Lockfile.infer },
): string[] {
  const required = new Set<string>();
  const packages = [
    ...new Map([...before, ...after].map((pkg) => [pkg.path, pkg])).values(),
  ].filter((pkg) => !pkg.manifest.private);
  // Shared build inputs and generated data can alter every installed package.
  const shared = files.some((file) => sharedBuildChange(file));
  for (const pkg of packages) {
    if (shared || packageNeedsRelease(pkg, files, before, after, locks)) {
      required.add(pkg.manifest.name);
    }
  }
  return [...required].toSorted();
}
