import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile, discoverProjectSources, loadProjectInputs } from "../../src/index.ts";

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

test("implicit discovery prunes Git and cssdoc ignores but explicit sources opt back in", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-ignore-"));
  const write = (path: string, text = "") => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  try {
    mkdirSync(join(root, ".git"));
    write(".gitignore", "a11y-report/\n*.css\n!src/\n!src/*.css\n");
    write(".cssdocignore", "audit/\n");
    write("src/cssdoc.json", '{"configVersion":1}');
    write("src/.gitignore", "skip.css\n");
    write("src/keep.css");
    write("src/skip.css");
    write("src/audit/output.css");
    write("a11y-report/large/output.css");
    const config = CssDocConfigFile.loadFile(join(root, "src/cssdoc.json"));

    expect(discoverProjectSources(config)).toEqual([join(root, "src/keep.css")]);

    write("src/cssdoc.json", '{"configVersion":1,"sources":["skip.css","audit/*.css"]}');
    const explicit = CssDocConfigFile.loadFile(join(root, "src/cssdoc.json"));

    expect(discoverProjectSources(explicit)).toEqual([
      join(root, "src/skip.css"),
      join(root, "src/audit/output.css"),
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("inherited source globs use the effective root and retain portable keys", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inherited-"));
  const write = (path: string, text: string) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  try {
    write("cssdoc.json", '{"configVersion":1,"sources":["src/**/*.css"]}');
    write("src/parent.css", "/** @component parent - Parent. */ .parent {}");
    write("child/src/child.css", "/** @component child - Child. */ .child {}");
    const path = join(root, "child/cssdoc.json");
    const child = (sources = "") => {
      write("child/cssdoc.json", `{"configVersion":1,"extends":["../cssdoc.json"]${sources}}`);
      return CssDocConfigFile.loadFile(path);
    };
    const inherited = child();

    expect(discoverProjectSources(inherited)).toEqual([join(root, "child/src/child.css")]);
    expect(
      loadProjectInputs(inherited).workspace.sources.map((source) => source.sourceKey),
    ).toEqual(["src/child.css"]);
    expect(discoverProjectSources(child(',"sources":["src/child.css"]'))).toEqual([
      join(root, "child/src/child.css"),
    ]);
    expect(discoverProjectSources(child(',"sources":[]'))).toEqual([]);
    expect(discoverProjectSources(child(',"sources":null'))).toEqual([
      join(root, "child/src/child.css"),
    ]);
    expect(() => discoverProjectSources(child(',"sources":["../src/*.css"]'))).toThrow(
      "Source glob must be project-relative",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("implicit discovery applies root and nested ignore negations without a Git repository", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-nongit-"));
  const write = (path: string, text = "") => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  try {
    write("cssdoc.json", '{"configVersion":1}');
    write(".gitignore", "a11y-report/\n*.css\n!src/\n!src/*.css\n");
    write("a11y-report/deep/output.css");
    write("src/.gitignore", "skip.css\n!keep.css\n");
    write("src/skip.css");
    write("src/keep.css");
    write("elsewhere.css");
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(discoverProjectSources(config)).toEqual([join(root, "src/keep.css")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
