import { gzipSync } from "node:zlib";

import type { Plugin } from "vite-plus";

import { searchPartChunkName } from "../local-search/index.ts";

/**
 * Default compressed and uncompressed limits for ordinary client chunks. The raw limit leaves room
 * for the workspace playground, which bundles the shared rule catalog (about 530 KB raw).
 */
const ordinaryBudget = { bytes: 600_000, gzipBytes: 200_000 };
/** Match any of a payload's module path fragments. */
const matchesAny =
  (...paths: string[]) =>
  (id: string) =>
    paths.some((path) => id.includes(path));
/** Per-payload exceptions for large, indivisible documentation assets. */
const payloadBudgets = [
  {
    name: "ELK layout engine",
    matches: (id: string) => id.includes("/node_modules/elkjs/"),
    bytes: 1_600_000,
    gzipBytes: 500_000,
  },
  {
    name: "Mermaid grammar",
    matches: (id: string) => id.includes("/node_modules/@mermaid-js/parser/"),
    bytes: 700_000,
    gzipBytes: 150_000,
  },
  {
    name: "local search index",
    matches: (id: string) =>
      id.startsWith("/@localSearchIndex") || searchPartChunkName(id) !== undefined,
    bytes: 1_800_000,
    gzipBytes: 360_000,
  },
  {
    name: "pattern reference",
    matches: matchesAny(
      "/guide/patterns.md",
      "/reference/specification/patterns.md",
      "/.vitepress/data/pattern-reference.data.",
      "/snapshot/pattern-reference.ts",
    ),
    bytes: 750_000,
    gzipBytes: 45_000,
  },
  {
    name: "config reference",
    matches: matchesAny(
      "/guide/config-reference.md",
      "/reference/project/config.md",
      "/reference/specification/config-format.md",
      "/.vitepress/theme/playground/components/CssdocPlayground.vue",
      "guide_config-reference.md",
    ),
    bytes: 750_000,
    gzipBytes: 50_000,
  },
];

/** Keeps frozen runtime modules separate as well as splitting live package dependencies. */
function dependencyChunkName(id: string): string | null {
  const searchPart = searchPartChunkName(id);
  if (searchPart !== undefined) return searchPart;
  const release = id.split("/releases/")[1]?.split("/playground/dist/");
  if (release?.length === 2) return `cssdoc-${release[0]}-${release[1]}`;
  const marker = "/node_modules/";
  const dependencyStart = id.lastIndexOf(marker);
  if (dependencyStart === -1) {
    const workspace = id.split("/packages/")[1]?.split("/dist/");
    if (workspace?.length === 2) return `cssdoc-workspace-${workspace[0]}`;
    return null;
  }
  const dependency = id.slice(dependencyStart + marker.length);
  const segments = dependency.split("/");
  return segments[0].startsWith("@") ? `${segments[0].slice(1)}-${segments[1]}` : segments[0];
}

/** Reject oversized client chunks, with bounded exceptions for indivisible documentation payloads. */
export function assertDocsChunkBudget(chunk: {
  fileName: string;
  code: string;
  moduleIds: readonly string[];
}): void {
  const payload =
    chunk.moduleIds.length > 0
      ? payloadBudgets.find((budget) => chunk.moduleIds.every(budget.matches))
      : undefined;
  const budget = payload ?? ordinaryBudget;
  const bytes = Buffer.byteLength(chunk.code);
  const gzipBytes = gzipSync(chunk.code).byteLength;
  if (bytes > budget.bytes || gzipBytes > budget.gzipBytes) {
    throw new Error(
      `${chunk.fileName} exceeds the ${payload?.name ?? "ordinary code"} budget: ` +
        `${bytes}/${budget.bytes} bytes, ${gzipBytes}/${budget.gzipBytes} gzip bytes`,
    );
  }
}

/** Split client dependencies and enforce payload budgets without changing VitePress's SSR graph. */
export function docsBundleBudget(): Plugin {
  return {
    name: "cssdoc-docs-bundle-budget",
    config(_config, { isSsrBuild }) {
      if (isSsrBuild) return undefined;
      return {
        build: {
          // The per-chunk gate below replaces Vite's blanket advisory, not its ordinary-code limit.
          chunkSizeWarningLimit: Math.max(...payloadBudgets.map(({ bytes }) => bytes)) / 1000,
          rolldownOptions: {
            output: {
              strictExecutionOrder: true,
              codeSplitting: {
                groups: [
                  {
                    name: dependencyChunkName,
                    debugName: "documentation-dependencies",
                    maxSize: 450_000,
                    includeDependenciesRecursively: false,
                  },
                ],
              },
            },
          },
        },
      };
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        if (this.environment.name !== "client") return;
        for (const output of Object.values(bundle)) {
          if (output.type === "chunk") assertDocsChunkBudget(output);
        }
      },
    },
  };
}
