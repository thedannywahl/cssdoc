import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { expect, test } from "vite-plus/test";

import { syncReadmeLinks } from "./sync-readme-links.mts";

test("release links follow the preview or stable line and skip private packages", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-links-"));
  try {
    const managed = join(root, "packages/managed");
    const legacy = join(root, "packages/legacy");
    const cli = join(root, "packages/cli");
    mkdirSync(managed, { recursive: true });
    mkdirSync(legacy, { recursive: true });
    mkdirSync(cli, { recursive: true });
    writeFileSync(join(managed, "package.json"), '{"name":"@cssdoc/managed"}');
    writeFileSync(join(legacy, "package.json"), '{"name":"@cssdoc/legacy","private":true}');
    writeFileSync(join(cli, "package.json"), '{"name":"@cssdoc/cli"}');
    const readme = join(managed, "README.md");
    writeFileSync(
      readme,
      "# Managed\n\n<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/next/)\n",
    );
    writeFileSync(join(legacy, "README.md"), "# Legacy\n");
    writeFileSync(join(cli, "README.md"), readFileSync(readme));
    syncReadmeLinks(root, "1.0.0");

    expect(readFileSync(readme, "utf8")).toContain(
      "<!-- cssdoc-docs-link -->\n\n[API Reference](https://cssdoc.dev/1.0/api/packages/@cssdoc/managed/)",
    );
    expect(readFileSync(join(cli, "README.md"), "utf8")).toContain(
      "[Documentation](https://cssdoc.dev/1.0/reference/project/cli) | [API Reference](https://cssdoc.dev/1.0/api/packages/@cssdoc/cli/)",
    );
    expect(readFileSync(join(legacy, "README.md"), "utf8")).toBe("# Legacy\n");

    syncReadmeLinks(root, "0.20.2");

    expect(readFileSync(readme, "utf8")).toContain("https://cssdoc.dev/0.20/guide/packages");
    expect(readFileSync(join(cli, "README.md"), "utf8")).toContain(
      "https://cssdoc.dev/0.20/guide/packages",
    );

    syncReadmeLinks(root, "1.1.0-beta.1");

    expect(readFileSync(readme, "utf8")).toContain(
      "https://cssdoc.dev/next/api/packages/@cssdoc/managed/",
    );

    const once = readFileSync(join(cli, "README.md"), "utf8");

    expect(once).toBe(
      "# Managed\n\n<!-- cssdoc-docs-link -->\n\n[Documentation](https://cssdoc.dev/next/reference/project/cli) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/cli/)\n",
    );

    syncReadmeLinks(root, "1.1.0-beta.1");

    expect(readFileSync(join(cli, "README.md"), "utf8")).toBe(once);
    expect(readFileSync(readme, "utf8")).not.toContain("[Documentation]");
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

test("published READMEs keep managed links to existing package-specific documentation", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const projects = type({ name: "string", path: "string", "private?": "boolean" })
    .array()
    .assert(
      JSON.parse(
        execFileSync("vp", ["pm", "list", "--", "-r", "--depth=-1", "--json"], {
          cwd: root,
          encoding: "utf8",
        }),
      ),
    );
  const readmes: Array<{ path: string; name: string }> = [];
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

      readmes.push({ path: readme, name: project.name });
      const directory = join(fixture, relative(root, project.path));
      mkdirSync(directory, { recursive: true });
      writeFileSync(
        join(directory, "package.json"),
        readFileSync(join(project.path, "package.json")),
      );
      writeFileSync(join(directory, "README.md"), text);
    }

    expect(readmes.length).toBeGreaterThan(1);

    for (const { path: readme } of readmes.filter(({ name }) => name !== "@cssdoc/cssdoc")) {
      expect({
        readme,
        fenced: /^[ \t]{0,3}(?:`{3,}|~{3,})/mu.test(readFileSync(readme, "utf8")),
      }).toEqual({ readme, fenced: false });
    }

    syncReadmeLinks(fixture, "1.0.0");
    for (const { path: readme, name } of readmes) {
      const text = readFileSync(join(fixture, relative(root, readme)), "utf8");

      expect(text).toContain(`[API Reference](https://cssdoc.dev/1.0/api/packages/${name}/)`);
      expect(existsSync(join(dirname(readme), "src/index.ts"))).toBe(true);

      const links = text.split("\n").find((line) => line.startsWith("[Documentation]("));
      for (const link of links?.split(" | ").slice(0, 1) ?? []) {
        const url = new URL(link.slice("[Documentation](".length, -1));
        const target = join(root, "docs/stable", `${url.pathname.slice("/1.0/".length)}.md`);

        expect(url.origin).toBe("https://cssdoc.dev");
        expect(url.pathname.startsWith("/1.0/")).toBe(true);
        expect({ readme, target, exists: existsSync(target) }).toEqual({
          readme,
          target,
          exists: true,
        });
      }
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test.each(["broken", "[Documentation](https://cssdoc.dev/next/)\n<!-- cssdoc-docs-link -->"])(
  "invalid managed link %s fails before any README is changed",
  (invalid) => {
    const root = mkdtempSync(join(tmpdir(), "cssdoc-readme-invalid-"));
    try {
      for (const name of ["a", "b"]) {
        const directory = join(root, "packages", name);
        mkdirSync(directory, { recursive: true });
        writeFileSync(join(directory, "package.json"), JSON.stringify({ name: `@cssdoc/${name}` }));
        writeFileSync(
          join(directory, "README.md"),
          `# ${name}\n<!-- cssdoc-docs-link -->\n${name === "a" ? "[Documentation](https://cssdoc.dev/next/)" : invalid}\n`,
        );
      }
      const first = join(root, "packages/a/README.md");
      const original = readFileSync(first, "utf8");

      expect(() => syncReadmeLinks(root, "1.0.0")).toThrow("Invalid managed documentation link");
      expect(readFileSync(first, "utf8")).toBe(original);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);
