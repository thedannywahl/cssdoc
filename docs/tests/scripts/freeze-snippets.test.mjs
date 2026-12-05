import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import { assertSnippetsFrozen, freezeSnippets } from "../../scripts/freeze-snippets.mts";

/** Creates a VitePress renderer over a temporary source tree and removes both afterward. */
async function withRenderer(run) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-freeze-snippets-"));
  try {
    disposeMdItInstance();
    await run(await createMarkdownRenderer(directory), directory);
  } finally {
    disposeMdItInstance();
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Drops inline highlight styles so comparisons don't depend on Shiki's theme state. */
function withoutStyles(html) {
  return html.replaceAll(/ style="[^"]*"/gu, "");
}

test("freezes VitePress snippets with region, metadata, and fence content intact", async () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-freeze-snippets-"));
  try {
    const sourceFile = join(directory, "guide.md");
    writeFileSync(
      join(directory, "example.css"),
      '/* #region example */\n.button { content: "```"; }\n/* #endregion example */\n',
    );
    writeFileSync(join(directory, "settings.json"), '{ "name": "button" }\n');
    const source = [
      "---",
      "title: Examples",
      "---",
      "",
      "<<< @/example.css#example{css} [Example]",
      "",
      "<<< ./settings.json",
      "",
      "- <<< ./settings.json",
      "",
      "> <<< ./settings.json",
    ].join("\n");
    const renderer = await createMarkdownRenderer(directory);
    const frozen = freezeSnippets(renderer, sourceFile, source);

    expect(frozen).toMatch(/^---\ntitle: Examples\n---/);
    expect(frozen).toContain("````css [Example]");
    expect(frozen).toContain('content: "```"');
    expect(frozen).not.toContain("<<<");

    // Shiki's token colors can vary with highlighter state under load; compare structure and text.
    const expected = withoutStyles(await renderer.renderAsync(source, { path: sourceFile }));

    expect(withoutStyles(await renderer.renderAsync(frozen, { path: sourceFile }))).toBe(expected);
    expect(() => freezeSnippets(renderer, sourceFile, "<<< @/example.css#missing{css}")).toThrow(
      'Code snippet region "missing" not found',
    );
  } finally {
    disposeMdItInstance();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("leftover check ignores snippet markers that VitePress doesn't treat as snippets", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    const cases = {
      fence: "```md\n<<< ./example.css\n```",
      tildeFence: "~~~\n<<< ./example.css\n~~~",
      indentedCode: "Paragraph.\n\n    <<< ./example.css",
      htmlBlock: "<div>\n<<< ./example.css\n</div>",
      blockquoteFence: "> ```\n> <<< ./example.css\n> ```",
    };
    for (const source of Object.values(cases)) {
      expect(() => assertSnippetsFrozen(renderer, page, source)).not.toThrow();
    }
  });
});

test("leftover check accepts inlined files whose content starts lines with snippet markers", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    writeFileSync(join(directory, "snippets.md"), "<<< ./example.css\n  <<< ./other.css\n");
    const frozen = freezeSnippets(renderer, page, "<<< ./snippets.md\n\n- <<< ./snippets.md");

    expect(frozen.split("\n").filter((line) => line.trimStart().startsWith("<<<"))).toHaveLength(4);
    expect(() => assertSnippetsFrozen(renderer, page, frozen)).not.toThrow();
  });
});

test("leftover check rejects snippets that would still read the working tree", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    for (const source of [
      "<<< ./example.css",
      "Intro\n\n- item\n\n  <<< ./example.css",
      "> <<< ./example.css",
      "::: details\n<<< ./example.css\n:::",
    ]) {
      expect(() => assertSnippetsFrozen(renderer, page, source)).toThrow(
        "Unresolved working-tree snippet",
      );
    }
  });
});

test("reads snippet content without queueing highlighter work", async () => {
  await withRenderer((renderer, directory) => {
    writeFileSync(join(directory, "example.css"), ".button { color: red; }\n");
    const frozen = freezeSnippets(renderer, join(directory, "page.md"), "<<< ./example.css");

    expect(frozen).toBe("```css [example.css]\n.button { color: red; }\n```");
    expect(renderer.placeholderMap.size).toBe(0);
  });
});

test("preserves numbered list containers and handles incomplete include comments", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    writeFileSync(join(directory, "example.css"), ".button {}\n");
    const source = "12. <<< ./example.css\n\n<!-- @include: ./unfinished.md";
    const frozen = freezeSnippets(renderer, page, source);

    expect(frozen).toContain("12. ```css [example.css]\n    .button {}\n    ```");
    expect(frozen).toContain("<!-- @include: ./unfinished.md");
    expect(() => assertSnippetsFrozen(renderer, page, frozen)).not.toThrow();
  });
});

test("fails explicitly when the Markdown renderer cannot map snippets", async () => {
  await withRenderer((renderer) => {
    vi.spyOn(renderer, "parse").mockReturnValue([{ type: "fence", meta: { src: "example.css" } }]);

    expect(() => assertSnippetsFrozen(renderer, "page.md", "<<< example.css")).toThrow(
      "Unresolved working-tree snippet in release snapshot: page.md",
    );
    expect(() => freezeSnippets(renderer, "page.md", "<<< example.css")).toThrow(
      "Missing snippet location in page.md",
    );

    renderer.renderer.rules.fence = undefined;

    expect(() => freezeSnippets(renderer, "page.md", "<<< example.css")).toThrow(
      "VitePress snippet renderer is unavailable",
    );
  });
});

test("rejects VitePress Markdown includes, which would read the working tree", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    for (const source of [
      "<!-- @include: ./shared.md -->",
      "Intro\n\n<!--@include: @/parts/shared.md#section{2,4}-->",
      "```md\n<!-- @include: ./shared.md -->\n```",
    ]) {
      expect(() => freezeSnippets(renderer, page, source)).toThrow(
        "Release snapshots can't freeze Markdown includes",
      );
    }
    for (const source of ["<!-- @include: -->", "<!-- not an include: ./shared.md -->"]) {
      expect(freezeSnippets(renderer, page, source)).toBe(source);
    }
  });
});

test("freezes expected diagnostic metadata for imported invalid examples", async () => {
  await withRenderer((renderer, directory) => {
    const page = join(directory, "page.md");
    writeFileSync(join(directory, "invalid.css"), "/** @component card */\n.card {}\n");
    const frozen = freezeSnippets(renderer, page, "<<< ./invalid.css{css invalid=missing-summary}");

    expect(frozen).toContain("invalid=missing-summary");
    expect(frozen).toContain(".card {}");
    expect(() => freezeSnippets(renderer, page, "<<< ./missing.css")).toThrow(
      "Code snippet path not found",
    );
  });
});
