import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CssDocConfiguration } from "@cssdoc/core";
import type {
  buildCssApi as MarkdownBuildCssApi,
  RenderEntryOptions,
  RenderIndexOptions,
} from "@cssdoc/markdown";
import { expect, test, vi } from "vite-plus/test";

import { emitCssApi } from "../src/emit.ts";

const { buildCssApi } = vi.hoisted(() => ({
  buildCssApi: vi.fn<typeof MarkdownBuildCssApi>(() => ({
    entries: [],
    pages: [],
    indexPath: "",
    sidebarPath: "",
  })),
}));

vi.mock(import("@cssdoc/markdown"), async (importOriginal) => ({
  ...(await importOriginal()),
  buildCssApi,
}));

test("emitCssApi forwards every Markdown render option to the builder", () => {
  const options = {
    configuration: new CssDocConfiguration(),
    includePrivate: true,
    lookupFor: () => ({ workspace: { complete: true, sources: [] } }),
    exampleFilter: { labels: ["docs"], includeUnlabeled: false },
    resolveToken: () => ({ value: "red" }),
    resolveSource: () => ({ label: "source", href: "/source" }),
    importSnippet: () => "import card;",
    baseHref: "/api/",
    resolveComponent: () => ({ name: "child", href: "/child" }),
    members: [{ name: "child", href: "/child" }],
    sectionOrder: ["structure"],
    includeAnnotations: false,
    includeDecorators: true,
    headingPrefix: "CSS",
    structureView: "text",
    structureVariantView: "sections",
    classNames: { deprecated: "deprecated" },
    title: "Catalog",
    intro: "Introduction",
    groups: ["Components"],
    includeInternal: true,
  } satisfies Required<RenderEntryOptions & RenderIndexOptions>;
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-forward-options-"));
  try {
    emitCssApi({ outputDirectory: out, ...options });

    expect(buildCssApi).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(options));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards Markdown builder-specific options", () => {
  const options = {
    sidebarFileName: "custom-sidebar.json",
    providers: { entries: [], href: (name: string) => `/components/${name}` },
  };
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-forward-builder-"));
  try {
    buildCssApi.mockClear();
    emitCssApi({ outputDirectory: out, ...options });

    expect(buildCssApi).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(options));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
