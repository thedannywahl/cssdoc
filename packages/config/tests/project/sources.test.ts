import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile, discoverProjectSources } from "../../src/index.ts";

const toPosixPath = (path: string): string => path.split(sep).join("/");

test("discovers project CSS without generated, hidden, or nested project files", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-"));
  const write = (path: string, text = "") => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  try {
    write("cssdoc.jsonc", '{"configVersion": 1}');
    write("src/b.css");
    write("src/a.css");
    write("src/other.scss");
    write("formats/components/generated/utilities.css");
    write("dist/generated.css");
    write("build/generated.css");
    write("node_modules/example/a.css");
    write(".hidden/a.css");
    write("nested/cssdoc.json", '{"configVersion": 1}');
    write("nested/component.css");
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.jsonc"));

    expect(discoverProjectSources(config).map((path) => toPosixPath(relative(root, path)))).toEqual(
      ["src/a.css", "src/b.css"],
    );

    write("cssdoc.jsonc", '{"configVersion": 1, "sources": ["dist/*.css", "src/*"]}');
    const explicit = CssDocConfigFile.loadFile(join(root, "cssdoc.jsonc"));

    expect(
      discoverProjectSources(explicit).map((path) => toPosixPath(relative(root, path))),
    ).toEqual(["dist/generated.css", "src/a.css", "src/b.css", "src/other.scss"]);

    write(
      "cssdoc.jsonc",
      '{"configVersion": 1, "sources": ["dist/*.css", "formats/components/generated/*.css"]}',
    );
    const explicitGenerated = CssDocConfigFile.loadFile(join(root, "cssdoc.jsonc"));

    expect(
      discoverProjectSources(explicitGenerated).map((path) => toPosixPath(relative(root, path))),
    ).toEqual(["dist/generated.css", "formats/components/generated/utilities.css"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects escaping source globs and missing project configs", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-"));
  try {
    const path = join(root, "cssdoc.json");
    writeFileSync(path, '{"configVersion": 1, "sources": ["../*.css"]}');

    expect(() => discoverProjectSources(CssDocConfigFile.loadFile(path))).toThrow(
      "Source glob must be project-relative",
    );
    expect(() =>
      discoverProjectSources(CssDocConfigFile.loadFile(join(root, "missing.json"))),
    ).toThrow("Project configuration not found");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
