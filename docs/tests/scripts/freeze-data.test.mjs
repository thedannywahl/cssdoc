import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import { createDataFreezer } from "../../scripts/freeze-data.mts";

/** Creates a docs-shaped temporary tree with a data directory and a freezer over it. */
async function withFreezer(run) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-freeze-data-"));
  try {
    mkdirSync(join(root, ".vitepress/data"), { recursive: true });
    disposeMdItInstance();
    const renderer = await createMarkdownRenderer(root);
    await run(createDataFreezer(renderer, root, join(root, "release")), root, renderer);
  } finally {
    disposeMdItInstance();
    rmSync(root, { recursive: true, force: true });
  }
}

test("freezes new nested loaders once across concurrent pages and preserves prose", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-freeze-data-"));
  try {
    const data = join(root, ".vitepress/data/nested");
    const output = join(root, "release");
    mkdirSync(data, { recursive: true });
    writeFileSync(
      join(data, "example.data.ts"),
      "export default { async load() { globalThis.cssdocLoaderCalls = (globalThis.cssdocLoaderCalls ?? 0) + 1; await Promise.resolve(); return { count: globalThis.cssdocLoaderCalls }; } };",
    );
    const renderer = await createMarkdownRenderer(root);
    const freezer = createDataFreezer(renderer, root, output);
    const page = [
      "---",
      "title: Data",
      "---",
      "",
      "<script setup>",
      'import { data } from "../.vitepress/data/nested/example.data";',
      "</script>",
      "",
      "Example path: `.vitepress/data/example`",
    ].join("\n");
    const frozen = await Promise.all(
      ["first", "second"].map((name) =>
        freezer.freeze(join(root, `guide/${name}.md`), join(output, `guide/${name}.md`), page),
      ),
    );
    for (const result of frozen) {
      expect(result).toContain('../snapshot/nested/example"');
      expect(result).toContain("`.vitepress/data/example`");
    }

    expect(readFileSync(join(output, "snapshot/nested/example.ts"), "utf8")).toBe(
      'export const data = {"count":1};\n',
    );
  } finally {
    delete globalThis.cssdocLoaderCalls;
    disposeMdItInstance();
    rmSync(root, { recursive: true, force: true });
  }
});

test("propagates loader failures and rejects non-serializable results", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-freeze-data-errors-"));
  try {
    const data = join(root, ".vitepress/data");
    mkdirSync(data, { recursive: true });
    writeFileSync(
      join(data, "failure.data.ts"),
      'export default { load() { throw new Error("loader failed"); } };',
    );
    writeFileSync(
      join(data, "invalid.data.ts"),
      "export default { load() { return undefined; } };",
    );
    const renderer = await createMarkdownRenderer(root);
    const freezer = createDataFreezer(renderer, root, join(root, "release"));
    const freeze = (name) =>
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        `<script setup>\nimport { data } from "./.vitepress/data/${name}.data";\n</script>`,
      );

    await expect(freeze("failure")).rejects.toThrow("loader failed");
    await expect(freeze("invalid")).rejects.toThrow("non-serializable");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport { data } from "@/.vitepress/data/example.data";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nconst data = import("./.vitepress/data/invalid.data");\n</script>',
      ),
    ).rejects.toThrow("Unsupported live data import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport { parseCssDocs } from "@cssdoc/core";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport example from "@/examples/example";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
  } finally {
    disposeMdItInstance();
    rmSync(root, { recursive: true, force: true });
  }
});

test("passes loaders the files matching their watch globs, resolved like VitePress", async () => {
  await withFreezer(async (freezer, root) => {
    const sources = join(root, "examples");
    for (const file of [
      "b.css",
      "a.css",
      "nested/c.css",
      "skip.css",
      "notes.txt",
      ".hidden.css",
      "node_modules/pkg/d.css",
      "dist/e.css",
    ]) {
      mkdirSync(join(sources, file, ".."), { recursive: true });
      writeFileSync(join(sources, file), "");
    }
    mkdirSync(join(sources, "folder.css"));
    writeFileSync(
      join(root, ".vitepress/data/many.data.ts"),
      'export default { watch: ["../../examples/**/*.css", "!../../examples/skip.css"], load: (files) => files };',
    );
    writeFileSync(
      join(root, ".vitepress/data/one.data.ts"),
      'export default { watch: "../../examples/*.txt", load: (files) => files };',
    );
    writeFileSync(
      join(root, ".vitepress/data/none.data.ts"),
      "export default { load: (files) => files };",
    );
    const page = [
      "<script setup>",
      'import { data as many } from "../.vitepress/data/many.data";',
      'import { data as one } from "../.vitepress/data/one.data";',
      'import { data as none } from "../.vitepress/data/none.data";',
      "</script>",
    ].join("\n");
    await freezer.freeze(join(root, "guide/page.md"), join(root, "release/guide/page.md"), page);
    const frozen = (name) =>
      JSON.parse(
        readFileSync(join(root, `release/snapshot/${name}.ts`), "utf8")
          .slice("export const data = ".length)
          .trim()
          .slice(0, -1),
      );
    const posix = (file) => join(sources, file).split("\\").join("/");

    expect(frozen("many")).toEqual(["a.css", "b.css", "nested/c.css"].map((file) => posix(file)));
    expect(frozen("one")).toEqual([posix("notes.txt")]);
    expect(frozen("none")).toEqual([]);
  });
});

test("rejects loader globOptions it can't reproduce", async () => {
  await withFreezer(async (freezer, root) => {
    writeFileSync(
      join(root, ".vitepress/data/custom.data.ts"),
      'export default { watch: "*.ts", options: { globOptions: { dot: true } }, load: () => 1 };',
    );

    await expect(
      freezer.freeze(
        join(root, "page.md"),
        join(root, "release/page.md"),
        '<script setup>\nimport { data } from "./.vitepress/data/custom.data";\n</script>',
      ),
    ).rejects.toThrow("don't support data loader globOptions");
  });
});

test("keeps script blocks inside blockquotes and list items", async () => {
  await withFreezer(async (freezer, root, renderer) => {
    writeFileSync(join(root, ".vitepress/data/value.data.ts"), "export default { load: () => 1 };");
    const page = [
      "> Quote",
      "> <script setup>",
      '> import { data } from "./.vitepress/data/value.data";',
      ">",
      "> const doubled = data * 2;",
      "> </script>",
      "",
      "- Item",
      "",
      "  <script>",
      '  import { data } from "./.vitepress/data/value.data";',
      "  </script>",
    ].join("\n");
    const frozen = await freezer.freeze(join(root, "page.md"), join(root, "page.md"), page);

    expect(frozen).toBe(
      page.replaceAll('"./.vitepress/data/value.data"', '"./release/snapshot/value"'),
    );

    const containers = (source) =>
      renderer
        .parse(source, { path: join(root, "page.md") })
        .map((token) => `${token.type}:${token.level}`);

    expect(containers(frozen)).toEqual(containers(page));
  });
});

test("rejects theme aliases, live globs, and live imports in copied modules", async () => {
  await withFreezer(async (freezer, root) => {
    const page = (script) =>
      freezer.freeze(
        join(root, "next/guide/page.md"),
        join(root, "release/guide/page.md"),
        `<script setup>\n${script}\n</script>`,
      );

    await expect(page('import Layout from "@theme/Layout.vue";')).rejects.toThrow(
      "Unresolved live import: @theme/Layout.vue",
    );
    await expect(page('import theme from "@theme";')).rejects.toThrow("Unresolved live import");
    await expect(page('const pages = import.meta.glob("../../examples/*.css");')).rejects.toThrow(
      "Unsupported live glob import: ../../examples/*.css",
    );
    await expect(
      page('const pages = import.meta.glob(["./*.md", "!@/.vitepress/theme/*.md"]);'),
    ).rejects.toThrow("Unsupported live glob import");
    await expect(page("const pages = import.meta.glob(patterns);")).rejects.toThrow(
      "non-literal import.meta.glob",
    );
    await expect(page("const module = import(name);")).rejects.toThrow(
      "non-literal dynamic import",
    );
    await expect(page('const pages = import.meta.glob("./*.md");')).resolves.toContain("./*.md");

    const module = (name, content) =>
      freezer.freezeModule(join(root, "next", name), join(root, "release", name), content);

    await expect(
      module(
        "guide/Example.vue",
        '<template><p /></template>\n<script setup lang="ts">\nimport X from "@theme/X.vue";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import: @theme/X.vue");
    await expect(module("guide/helper.ts", 'export * from "@cssdoc/core";')).rejects.toThrow(
      "Unsupported live data import: @cssdoc/core",
    );
    await expect(
      module("guide/glob.ts", 'export const css = import.meta.glob("../../examples/*.css");'),
    ).rejects.toThrow("Unsupported live glob import");
  });
});

test("freezes loader imports in copied Vue components", async () => {
  await withFreezer(async (freezer, root) => {
    writeFileSync(join(root, ".vitepress/data/value.data.ts"), "export default { load: () => 2 };");
    const source = [
      "<template><p>{{ data }}</p></template>",
      "<script>",
      'import { data as shared } from "../../.vitepress/data/value.data";',
      "export default {};",
      "</script>",
      '<script setup lang="ts">',
      'import { data } from "../../.vitepress/data/value.data";',
      "</script>",
    ].join("\n");
    const frozen = await freezer.freezeModule(
      join(root, "next/guide/Example.vue"),
      join(root, "release/guide/Example.vue"),
      source,
    );

    expect(frozen).toBe(
      source.replaceAll('"../../.vitepress/data/value.data"', '"../snapshot/value"'),
    );
    expect(readFileSync(join(root, "release/snapshot/value.ts"), "utf8")).toBe(
      "export const data = 2;\n",
    );
  });
});
