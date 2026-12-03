import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { parseSidebar } from "@cssdoc/markdown";
import vue from "@vitejs/plugin-vue";
import { build } from "vite-plus";

import { createSidebars } from "../.vitepress/config/sidebar.ts";
import { renderButtonExample } from "../.vitepress/data/button-example.data.ts";
import lintReference from "../.vitepress/data/lint-rule-reference.data.ts";
import patternReference from "../.vitepress/data/pattern-reference.data.ts";
import { docsBundleBudget } from "../.vitepress/plugins/bundle-budget/index.ts";

/** Freezes the authored guides, generated API, dynamic reference data, and browser runtime. */
export async function snapshotRelease(
  root: string,
  target: string,
  release: { key: string; version: string },
): Promise<void> {
  const docs = join(root, "docs");
  execFileSync("vp", ["run", "@cssdoc/docs#docs:api"], { cwd: root, stdio: "inherit" });
  const output = join(target, "docs");
  cpSync(join(docs, "next"), output, { recursive: true });
  const examples = join(target, "examples");
  cpSync(join(root, "examples"), examples, { recursive: true });
  freezeExampleSchemas(examples, release.version);
  const data = join(output, "snapshot");
  mkdirSync(data, { recursive: true });
  const button = readFileSync(join(examples, "button/button.css"), "utf8");
  writeFileSync(
    join(data, "button-example.ts"),
    `export const data = ${JSON.stringify(renderButtonExample(button))};\n`,
  );
  writeFileSync(
    join(data, "sidebar.json"),
    `${JSON.stringify(
      createSidebars(
        parseSidebar(
          JSON.parse(readFileSync(join(docs, "next/reference/typedoc-sidebar.json"), "utf8")),
        ),
      ),
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(data, "lint-rule-reference.ts"),
    `export const data = ${JSON.stringify(lintReference.load())};\n`,
  );
  writeFileSync(
    join(data, "pattern-reference.ts"),
    `export const data = ${JSON.stringify(await patternReference.load())};\n`,
  );
  freezeMarkdown(root, output, release);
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
            `https://cssdoc.dev/schemas/${release.version}/`,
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

/** Pins copied example configs to the release rather than the live preview schema. */
function freezeExampleSchemas(directory: string, version: string): void {
  forSnapshotFiles(directory, (file) => {
    if (!file.endsWith(".json") && !file.endsWith(".jsonc")) return;
    const content = readFileSync(file, "utf8").replaceAll(
      "https://cssdoc.dev/schemas/next/",
      `https://cssdoc.dev/schemas/${version}/`,
    );
    writeFileSync(file, content);
  });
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
function freezeMarkdown(
  root: string,
  directory: string,
  release: { key: string; version: string },
): void {
  forSnapshotFiles(directory, (file) => {
    if (file.endsWith(".md")) {
      let content = readFileSync(file, "utf8")
        .replaceAll("../../.vitepress/data/button-example.data", "../snapshot/button-example")
        .replaceAll(
          "../../.vitepress/data/lint-rule-reference.data",
          "../snapshot/lint-rule-reference",
        )
        .replaceAll("../../.vitepress/data/pattern-reference.data", "../snapshot/pattern-reference")
        .replaceAll("<CssdocPlayground />", `<CssdocPlayground version="${release.key}" />`)
        .replaceAll(
          "https://github.com/thedannywahl/cssdoc/blob/main/",
          `https://github.com/thedannywahl/cssdoc/blob/v${release.version}/`,
        );
      content = freezeSnippet(
        content,
        root,
        "packages/spec/grammar/CssDoc.grammarkdown",
        "grammarkdown",
      );
      content = freezeSnippet(content, root, "schemas/cssdoc.schema.json", "json");
      content = freezeExampleSnippet(content, root, "examples/button/button.css", "component");
      content = content.replaceAll(
        "https://cssdoc.dev/schemas/next/",
        `https://cssdoc.dev/schemas/${release.version}/`,
      );
      if (content.split("\n").some((line) => line.startsWith("<<<"))) {
        throw new Error(`Unresolved working-tree snippet in release snapshot: ${file}`);
      }
      writeFileSync(file, content);
    }
  });
}

/** Inlines a shared CSS region without retaining a link to the live source. */
function freezeExampleSnippet(content: string, root: string, path: string, region: string): string {
  const include = `<<< ../../../${path}#${region}{css}`;
  if (!content.includes(include)) return content;
  const source = readFileSync(join(root, path), "utf8");
  const start = `/* #region ${region} */\n`;
  const end = `\n/* #endregion ${region} */`;
  const first = source.indexOf(start);
  const last = source.indexOf(end, first + start.length);
  if (
    first === -1 ||
    last === -1 ||
    source.includes(start, first + start.length) ||
    source.includes(end, last + end.length)
  ) {
    throw new Error(`Cannot freeze ${path}#${region}: region markers are missing or duplicated.`);
  }
  return content.replaceAll(
    include,
    `\`\`\`css\n${source.slice(first + start.length, last)}\n\`\`\``,
  );
}

/** Inlines a known VitePress file include so later releases cannot change its content. */
function freezeSnippet(content: string, root: string, path: string, language: string): string {
  const include = `<<< @/../${path}{${language}}`;
  if (!content.includes(include)) return content;
  return content.replaceAll(
    include,
    `\`\`\`${language}\n${readFileSync(join(root, path), "utf8")}\n\`\`\``,
  );
}
