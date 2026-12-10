import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type * as FS from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { docsAuthoringSource } from "../../.vitepress/versions/authoring-source.ts";
import { promoteDocsAuthoring, startDocsPreview } from "../../scripts/authoring-source.mts";

vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, renameSync: vi.fn<typeof renameSync>(original.renameSync) };
});

const directories: string[] = [];

afterEach(() => {
  for (const root of directories.splice(0)) rmSync(root, { recursive: true, force: true });
  vi.mocked(renameSync).mockReset();
});

async function fixture() {
  const actual = await vi.importActual<typeof FS>("node:fs");
  vi.mocked(renameSync).mockImplementation(actual.renameSync);
  const root = mkdtempSync(join(tmpdir(), "cssdoc-authoring-"));
  directories.push(root);
  mkdirSync(join(root, "docs/stable/api/packages"), { recursive: true });
  writeFileSync(join(root, "docs/stable/index.md"), "# Stable\n<<< ../example.css\n");
  writeFileSync(join(root, "docs/stable/api/packages/index.md"), "# Generated\n");
  return root;
}

test("seeds preview sources from stable without generated API or frozen output", async () => {
  const root = await fixture();

  expect(docsAuthoringSource(root)).toBe("stable");

  startDocsPreview(root);

  expect(docsAuthoringSource(root)).toBe("next");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toContain("<<< ../example.css");
  expect(existsSync(join(root, "docs/next/api/packages"))).toBe(false);

  writeFileSync(join(root, "docs/next/index.md"), "# Preview edits\n");

  expect(() => startDocsPreview(root)).toThrow("already exists");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Preview edits\n");
});

test("empty or generated-only preview directories do not hide stable authoring sources", async () => {
  const root = await fixture();
  mkdirSync(join(root, "docs/next"));

  expect(docsAuthoringSource(root)).toBe("stable");

  mkdirSync(join(root, "docs/next/api/packages"), { recursive: true });
  writeFileSync(join(root, "docs/next/api/packages/index.md"), "# Generated\n");

  expect(docsAuthoringSource(root)).toBe("stable");
  expect(() => startDocsPreview(root)).toThrow("already exists");
  expect(readFileSync(join(root, "docs/next/api/packages/index.md"), "utf8")).toBe("# Generated\n");
});

test("stable promotion retains reusable preview sources and retires next", async () => {
  const root = await fixture();
  startDocsPreview(root);
  writeFileSync(join(root, "docs/next/index.md"), "# Preview edits\n");
  promoteDocsAuthoring(root, () => {
    expect(docsAuthoringSource(root)).toBe("stable");
    expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Preview edits\n");
  });

  expect(existsSync(join(root, "docs/next"))).toBe(false);
  expect(readdirSync(join(root, "docs"))).toEqual(["stable"]);
});

test("failed registry promotion restores both stable and preview sources", async () => {
  const root = await fixture();
  startDocsPreview(root);
  writeFileSync(join(root, "docs/next/index.md"), "# Preview edits\n");

  expect(() =>
    promoteDocsAuthoring(root, () => {
      throw new Error("registry failed");
    }),
  ).toThrow("registry failed");
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toContain("# Stable");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Preview edits\n");
  expect(readdirSync(join(root, "docs")).sort()).toEqual(["next", "stable"]);
});

test("failed rollback retains recovery sources and reports both failures", async () => {
  const root = await fixture();
  startDocsPreview(root);
  writeFileSync(join(root, "docs/next/index.md"), "# Preview edits\n");
  const actual = await vi.importActual<typeof FS>("node:fs");
  vi.mocked(renameSync)
    .mockImplementationOnce(actual.renameSync)
    .mockImplementationOnce(actual.renameSync)
    .mockImplementationOnce(() => {
      throw new Error("rollback failed");
    });

  expect(() =>
    promoteDocsAuthoring(root, () => {
      throw new Error("registry failed");
    }),
  ).toThrow("recovery sources remain");

  const backup = readdirSync(join(root, "docs")).find((name) => name.startsWith(".promotion-"));
  if (!backup) throw new Error("Missing recovery backup");

  expect(readFileSync(join(root, "docs", backup, "stable/index.md"), "utf8")).toContain("# Stable");
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Preview edits\n");
});

test("missing authoring sources fail before creating a preview", async () => {
  const root = await fixture();
  rmSync(join(root, "docs/stable"), { recursive: true });

  expect(() => docsAuthoringSource(root)).toThrow("Missing documentation authoring sources");
  expect(() => startDocsPreview(root)).toThrow("Missing stable authoring sources");
  expect(existsSync(join(root, "docs/next"))).toBe(false);
});

test("promotion without preview sources commits without replacing stable authoring", async () => {
  const root = await fixture();
  const commit = vi.fn<() => void>();
  promoteDocsAuthoring(root, commit);

  expect(commit).toHaveBeenCalledOnce();
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toContain("# Stable");
  expect(readdirSync(join(root, "docs"))).toEqual(["stable"]);
});

test("promotion can initialize stable authoring from an existing preview", async () => {
  const root = await fixture();
  startDocsPreview(root);
  rmSync(join(root, "docs/stable"), { recursive: true });
  const commit = vi.fn<() => void>();
  promoteDocsAuthoring(root, commit);

  expect(commit).toHaveBeenCalledOnce();
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toContain("# Stable");
  expect(readdirSync(join(root, "docs"))).toEqual(["stable"]);
});

test("a failed preview move restores stable authoring and preserves the preview", async () => {
  const root = await fixture();
  startDocsPreview(root);
  writeFileSync(join(root, "docs/next/index.md"), "# Preview edits\n");
  const actual = await vi.importActual<typeof FS>("node:fs");
  vi.mocked(renameSync)
    .mockImplementationOnce(actual.renameSync)
    .mockImplementationOnce(() => {
      throw new Error("preview move failed");
    })
    .mockImplementation(actual.renameSync);
  const commit = vi.fn<() => void>();

  expect(() => promoteDocsAuthoring(root, commit)).toThrow("preview move failed");
  expect(commit).not.toHaveBeenCalled();
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toContain("# Stable");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Preview edits\n");
  expect(readdirSync(join(root, "docs")).sort()).toEqual(["next", "stable"]);
});
