import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { syncReadmeLinks } from "./sync-readme-links.mts";

test("release links follow the preview or stable line and leave unmarked files alone", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-links-"));
  try {
    const managed = join(root, "packages/managed");
    const legacy = join(root, "packages/legacy");
    mkdirSync(managed, { recursive: true });
    mkdirSync(legacy, { recursive: true });
    writeFileSync(join(managed, "package.json"), '{"name":"@cssdoc/managed"}');
    writeFileSync(join(legacy, "package.json"), '{"name":"@cssdoc/legacy"}');
    const readme = join(managed, "README.md");
    writeFileSync(
      readme,
      "# Managed\n\n<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/next/)\n",
    );
    writeFileSync(join(legacy, "README.md"), "# Legacy\n");
    syncReadmeLinks(root, "1.0.0");
    expect(readFileSync(readme, "utf8")).toContain(
      "<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/1.0/guide/packages)",
    );
    expect(readFileSync(join(legacy, "README.md"), "utf8")).toBe("# Legacy\n");
    syncReadmeLinks(root, "1.1.0-beta.1");
    expect(readFileSync(readme, "utf8")).toContain("https://cssdoc.dev/next/");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("invalid managed links fail before any README is changed", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-invalid-"));
  try {
    for (const name of ["a", "b"]) {
      const directory = join(root, "packages", name);
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, "package.json"), JSON.stringify({ name: `@cssdoc/${name}` }));
      writeFileSync(
        join(directory, "README.md"),
        `# ${name}\n<!-- cssdoc-docs-link -->\n${name === "a" ? "[Documentation](https://cssdoc.dev/next/)" : "broken"}\n`,
      );
    }
    const first = join(root, "packages/a/README.md");
    const original = readFileSync(first, "utf8");
    expect(() => syncReadmeLinks(root, "1.0.0")).toThrow("Invalid managed documentation link");
    expect(readFileSync(first, "utf8")).toBe(original);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
