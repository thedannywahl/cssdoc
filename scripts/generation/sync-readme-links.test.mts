import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { expect, test } from "vite-plus/test";

import { syncReadmeLinks } from "./sync-readme-links.mts";

test("release links follow the preview or stable line and skip private packages", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-links-"));
  try {
    const managed = join(root, "packages/managed");
    const legacy = join(root, "packages/legacy");
    mkdirSync(managed, { recursive: true });
    mkdirSync(legacy, { recursive: true });
    writeFileSync(join(managed, "package.json"), '{"name":"@cssdoc/managed"}');
    writeFileSync(join(legacy, "package.json"), '{"name":"@cssdoc/legacy","private":true}');
    const readme = join(managed, "README.md");
    writeFileSync(
      readme,
      "# Managed\n\n<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/next/)\n",
    );
    writeFileSync(join(legacy, "README.md"), "# Legacy\n");
    syncReadmeLinks(root, "1.0.0");

    expect(readFileSync(readme, "utf8")).toContain(
      "<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/1.0/api/)",
    );
    expect(readFileSync(join(legacy, "README.md"), "utf8")).toBe("# Legacy\n");

    syncReadmeLinks(root, "0.20.2");

    expect(readFileSync(readme, "utf8")).toContain("https://cssdoc.dev/0.20/guide/packages");

    syncReadmeLinks(root, "1.1.0-beta.1");

    expect(readFileSync(readme, "utf8")).toContain("https://cssdoc.dev/next/");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a missing marker fails before any README is changed", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-missing-"));
  try {
    for (const name of ["a", "b"]) {
      const directory = join(root, "packages", name);
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, "package.json"), JSON.stringify({ name: `@cssdoc/${name}` }));
      writeFileSync(
        join(directory, "README.md"),
        name === "a"
          ? "<!-- cssdoc-docs-link -->\n[Documentation](https://cssdoc.dev/next/)\n"
          : "# Missing\n",
      );
    }
    const first = join(root, "packages/a/README.md");
    const original = readFileSync(first, "utf8");

    expect(() => syncReadmeLinks(root, "1.0.0")).toThrow("Missing managed documentation link");
    expect(readFileSync(first, "utf8")).toBe(original);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("root and published package READMEs contain no code fences and have managed links", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const projects = type({ path: "string", "private?": "boolean" })
    .array()
    .assert(
      JSON.parse(
        execFileSync("vp", ["pm", "list", "--", "-r", "--depth=-1", "--json"], {
          cwd: root,
          encoding: "utf8",
        }),
      ),
    );
  const readmes = [join(root, "README.md")];
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-readme-workspaces-"));
  try {
    for (const project of projects) {
      if (project.private) continue;
      const readme = join(project.path, "README.md");
      const text = readFileSync(readme, "utf8");

      expect({ readme, marked: text.includes("<!-- cssdoc-docs-link -->") }).toEqual({
        readme,
        marked: true,
      });

      readmes.push(readme);
      const directory = join(fixture, relative(root, project.path));
      mkdirSync(directory, { recursive: true });
      writeFileSync(
        join(directory, "package.json"),
        readFileSync(join(project.path, "package.json")),
      );
      writeFileSync(join(directory, "README.md"), text);
    }

    expect(readmes.length).toBeGreaterThan(1);

    for (const readme of readmes) {
      expect({
        readme,
        fenced: /^[ \t]{0,3}(?:`{3,}|~{3,})/mu.test(readFileSync(readme, "utf8")),
      }).toEqual({
        readme,
        fenced: false,
      });
    }
    syncReadmeLinks(fixture, "1.0.0");
    for (const readme of readmes.slice(1)) {
      const text = readFileSync(join(fixture, relative(root, readme)), "utf8");

      expect({
        readme,
        updated: text.includes("[Documentation](https://cssdoc.dev/1.0/api/)"),
      }).toEqual({
        readme,
        updated: true,
      });
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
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
