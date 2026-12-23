import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

import { parseSidebar } from "@cssdoc/markdown";
import vue from "@vitejs/plugin-vue";
import { build } from "vite-plus";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import { markdown } from "../.vitepress/config/markdown.ts";
import { createSidebars } from "../.vitepress/config/sidebar.ts";
import { releaseNav } from "../.vitepress/config/theme.ts";
import { docsBundleBudget } from "../.vitepress/plugins/bundle-budget/index.ts";
import { docsAuthoringSource } from "../.vitepress/versions/authoring-source.ts";
import { createDataFreezer } from "./freeze-data.mts";
import { assertSnippetsFrozen, freezeSnippets } from "./freeze-snippets.mts";

/** Collects every link in a sidebar tree. */
function sidebarLinks(items: ReadonlyArray<{ link?: string; items?: unknown }>): string[] {
  return items.flatMap((item) => [
    ...(item.link === undefined ? [] : [item.link]),
    ...(Array.isArray(item.items) ? sidebarLinks(item.items) : []),
  ]);
}

/** Reads TypeDoc's sidebar, whose links must be relative to the version root. */
function generatedSidebar(file: string): ReturnType<typeof parseSidebar> {
  const sidebar = parseSidebar(JSON.parse(readFileSync(file, "utf8")));
  const link = sidebarLinks(sidebar).find((entry) => !entry.startsWith("/api/packages/"));
  if (link !== undefined) {
    throw new Error(`TypeDoc sidebar link isn't under /api/packages/: ${link} (check docsRoot)`);
  }
  return sidebar;
}

/** Source files that Vite bundles from a copied page tree and can import live sources. */
const MODULE_EXTENSIONS = [".vue", ".ts", ".mts", ".cts", ".js", ".mjs", ".cjs", ".tsx", ".jsx"];

/** Freezes the authored guides, generated API, and dynamic reference data. */
export async function snapshotDocs(
  root: string,
  output: string,
  release: { key: string; version: string },
  authoring: "stable" | "next" = docsAuthoringSource(root),
): Promise<void> {
  const docs = join(root, "docs");
  const source = join(docs, authoring);
  execFileSync("vp", ["run", "@cssdoc/docs#docs:api", authoring], { cwd: root, stdio: "inherit" });
  cpSync(source, output, { recursive: true });
  const data = join(output, "snapshot");
  mkdirSync(data, { recursive: true });
  writeFileSync(
    join(data, "sidebar.json"),
    `${JSON.stringify(
      createSidebars(generatedSidebar(join(source, "api/packages/typedoc-sidebar.json"))),
      null,
      2,
    )}\n`,
  );
  writeFileSync(join(data, "nav.json"), `${JSON.stringify(releaseNav, null, 2)}\n`);
  await freezeMarkdown(root, source, output, release);
}

/** Freezes the documentation and builds the release-owned browser runtime. */
export async function snapshotRelease(
  root: string,
  target: string,
  release: { key: string; version: string },
  output: string,
  authoring: "stable" | "next" = docsAuthoringSource(root),
): Promise<void> {
  const docs = join(root, "docs");
  await snapshotDocs(root, output, release, authoring);
  const outDir = join(target, "playground/dist");
  await build({
    configFile: false,
    root: docs,
    plugins: [
      vue(),
      docsBundleBudget(),
      {
        name: "cssdoc-freeze-playground-schemas",
        transform(source) {
          return source.replaceAll(
            "https://cssdoc.dev/schemas/next/",
            `https://cssdoc.dev/schemas/${release.key}/`,
          );
        },
      },
    ],
    build: {
      outDir,
      emptyOutDir: true,
      lib: {
        entry: join(docs, ".vitepress/theme/playground/runtime/WorkspacePlayground.vue"),
        formats: ["es"],
        fileName: () => "playground.js",
        cssFileName: "playground",
      },
      rolldownOptions: {
        external: ["vue", "vitepress"],
        preserveEntrySignatures: "allow-extension",
      },
    },
  });
  const entry = join(outDir, "playground.js");
  writeFileSync(entry, `import "./playground.css";\n${readFileSync(entry, "utf8")}`);
}

/** Visits snapshot files without following symbolic links. */
function forSnapshotFiles(directory: string, visit: (file: string) => void): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Release snapshots cannot contain symbolic links: ${file}`);
    }
    if (entry.isDirectory()) {
      forSnapshotFiles(file, visit);
    } else visit(file);
  }
}

/** Replaces working-tree references with release-local data and immutable snippets. */
async function freezeMarkdown(
  root: string,
  source: string,
  directory: string,
  release: { key: string; version: string },
): Promise<void> {
  disposeMdItInstance();
  const renderer = await createMarkdownRenderer(join(root, "docs"), markdown);
  const freezer = createDataFreezer(renderer, join(root, "docs"), directory);
  try {
    const files: string[] = [];
    const modules: string[] = [];
    forSnapshotFiles(directory, (file) => {
      if (file.endsWith(".md")) files.push(file);
      else if (MODULE_EXTENSIONS.some((extension) => file.endsWith(extension))) modules.push(file);
    });
    /* oxlint-disable eslint/no-await-in-loop -- Loaders and the shared Markdown renderer run in a stable order. */
    for (const file of modules) {
      const sourceFile = join(source, relative(directory, file));
      writeFileSync(file, await freezer.freezeModule(sourceFile, file, readFileSync(file, "utf8")));
    }
    for (const file of files) {
      let content = readFileSync(file, "utf8")
        .replaceAll("<CssdocPlayground />", `<CssdocPlayground version="${release.key}" />`)
        .replaceAll(
          "https://github.com/thedannywahl/cssdoc/blob/main/",
          `https://github.com/thedannywahl/cssdoc/blob/v${release.version}/`,
        );
      const sourceFile = join(source, relative(directory, file));
      content = await freezer.freeze(sourceFile, file, content);
      content = freezeSnippets(renderer, sourceFile, content);
      content = content.replaceAll(
        "https://cssdoc.dev/schemas/next/",
        `https://cssdoc.dev/schemas/${release.key}/`,
      );
      assertSnippetsFrozen(renderer, file, content);
      writeFileSync(file, content);
    }
    /* oxlint-enable eslint/no-await-in-loop */
  } finally {
    freezer.dispose();
  }
}
