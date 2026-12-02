import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { parseReference } from "@cssdoc/core";
import { projectPublicModel, resolveRecordReference } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { CssDocConfigFile } from "../src/CssDocConfigFile.ts";
import { loadProjectInputs } from "../src/project-inputs.ts";
import { loadProject } from "../src/project.ts";

test("resolves inheritance and links across source files and provider scopes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-resolved-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: ["first.css", "second.css"],
        providers: [{ id: "ui", path: "./vendor.css" }],
      }),
    );
    writeFileSync(
      join(root, "first.css"),
      `/** @component child
 * @extends source("second.css")::component:base
 */ .child {}
/** @component provider-child
 * @extends provider(ui)::component:vendor
 */ .provider-child {}
/** @component broken
 * @extends missing
 */ .broken {}`,
    );
    writeFileSync(
      join(root, "second.css"),
      "/** @component base - See {@link target}. */ .base {}\n/** @component target */ .target {}",
    );
    writeFileSync(
      join(root, "vendor.css"),
      "/** @component vendor - See {@link vendor-target | details}. */ .vendor {}\n/** @component vendor-target {@private} */ .vendor-target {}",
    );
    const project = loadProject(CssDocConfigFile.loadFile(configPath));
    const records = project.workspace.sources.flatMap((source) => source.index.records);
    const record = (name: string) => {
      const found = records.find((item) => item.entry.name === name);
      if (!found) throw new Error(`Missing record: ${name}`);
      return found;
    };
    expect(project.messages).toEqual([]);
    expect(project.linkErrors).toEqual([]);
    expect(record("child").entry.inheritance).toEqual({ status: "resolved" });
    expect(record("broken").entry.inheritance).toEqual({ status: "missing" });
    expect(record("target").entry.inheritance).toBeUndefined();
    expect(record("child").entry.prose?.[0].links).toMatchObject([
      { label: "target", status: "resolved" },
    ]);
    expect(record("provider-child").entry.prose?.[0]).toMatchObject({
      inheritedFrom: { name: "vendor", file: "vendor.css", providerId: "ui" },
      links: [{ label: "details", status: "resolved" }],
    });
    const [publicChild] = projectPublicModel([record("provider-child").entry], {
      lookupFor: project.lookupFor,
    });
    expect(publicChild.summary).toBe("See details. ");
    expect(JSON.stringify(publicChild)).not.toContain("vendor-target");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("indexes selected stylesheet and embedded sources separately with portable keys", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.scss", "*.vue"]}');
    writeFileSync(
      join(root, "base.scss"),
      "/** @component base - Base. */\n.base { $color: red; color: $color; }\n/**\n * @component local\n * @extends base\n */\n.local {}",
    );
    writeFileSync(
      join(root, "child.vue"),
      '<template><div /></template>\n<style lang="scss">\n/**\n * @component child\n * @extends base\n */\n.child { $color: red; color: $color; }\n</style>',
    );
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    expect(result.messages).toEqual([]);
    expect(result.workspace.complete).toBe(true);
    expect(result.workspace.sources.map((source) => source.sourceKey)).toEqual([
      "base.scss",
      "child.vue",
    ]);
    const [base, child] = result.workspace.sources;
    expect(base?.index.entries[0]).toMatchObject({
      name: "base",
      source: { file: "base.scss" },
    });
    expect(base?.index.entries[1]?.summary).toBeUndefined();
    expect(child?.index.entries[0]).toMatchObject({
      name: "child",
      extends: "base",
      source: { file: "child.vue" },
    });
    expect(child?.index.entries[0]?.summary).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps unavailable project links distinct from definite missing links", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-links-"));
  try {
    const configPath = join(root, "cssdoc.json");
    const good = join(root, "good.css");
    const broken = join(root, "broken.css");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(good, "/** @component good - 😀 {@link absent}. */ .good {}");
    const config = CssDocConfigFile.loadFile(configPath);
    const complete = loadProject(config);
    expect(complete.workspace.sources[0].index.entries[0].prose?.[0].links).toMatchObject([
      { start: 3, label: "absent", status: "missing" },
    ]);
    writeFileSync(broken, ".broken {");
    const incomplete = loadProject(config);
    expect(incomplete.workspace.complete).toBe(false);
    expect(incomplete.workspace.sources[0].index.entries[0].prose?.[0].links).toMatchObject([
      { start: 3, label: "absent", status: "unavailable" },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("doesn't claim project completeness without a valid governing config", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    writeFileSync(join(root, "button.css"), "/** @component button */ .button {}");
    const absent = loadProjectInputs(CssDocConfigFile.loadForFolder(root));
    expect(absent.workspace).toEqual({ complete: false, sources: [] });
    expect(absent.messages).toEqual([expect.stringContaining("no cssdoc configuration")]);

    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": "invalid"}');
    const invalid = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    expect(invalid.workspace).toEqual({ complete: false, sources: [] });
    expect(invalid.messages).toEqual([expect.stringContaining("sources")]);
    const parsed = parseReference("button");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);
    expect(resolveRecordReference(parsed.reference, absent)).toMatchObject({
      status: "unavailable",
    });
    expect(resolveRecordReference(parsed.reference, invalid)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("retains healthy sources but marks the scope incomplete when a source cannot be parsed", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(root, "good.css"), "/** @component good */ .good {}");
    writeFileSync(join(root, "broken.css"), ".broken {");
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    expect(result.workspace.complete).toBe(false);
    expect(result.workspace.sources.map((source) => source.sourceKey)).toEqual(["good.css"]);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toContain("broken.css");
    const parsed = parseReference("missing");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);
    expect(resolveRecordReference(parsed.reference, result)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("marks a project incomplete when a selected source contains invalid UTF-8", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(root, "invalid.css"), Buffer.from([0xff]));
    const result = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    expect(result.workspace.complete).toBe(false);
    expect(result.workspace.sources).toEqual([]);
    expect(result.messages).toEqual([expect.stringContaining("invalid.css")]);
    const parsed = parseReference("missing");
    if (!parsed.ok) throw new Error(`Invalid reference: ${parsed.error}`);
    expect(resolveRecordReference(parsed.reference, result)).toMatchObject({
      status: "unavailable",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves provider-qualified references in independent provider scopes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        sources: [],
        providers: [
          { id: "ui", path: "./provider.css" },
          { id: "failed", path: "./missing/*.css" },
        ],
      }),
    );
    writeFileSync(join(root, "provider.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    const reference = parseReference('provider(ui, "provider.css")::component:button');
    const missing = parseReference("provider(failed)::component:button");
    if (!reference.ok || !missing.ok) throw new Error("Expected valid references");
    expect(project.workspace.complete).toBe(true);
    expect(resolveRecordReference(reference.reference, project)).toMatchObject({
      status: "resolved",
      candidate: { providerId: "ui", sourceKey: "provider.css" },
    });

    expect(resolveRecordReference(missing.reference, project)).toMatchObject({
      status: "unavailable",
    });
    expect(project.messages).toEqual([expect.stringContaining("matched no files")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reports providers that cannot be addressed without an ID", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(
      configPath,
      '{"configVersion": 1, "sources": [], "providers": [{"path": "./provider.css"}]}',
    );
    writeFileSync(join(root, "provider.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    expect(project.providers.size).toBe(0);
    expect(project.messages).toEqual([expect.stringContaining("has no ID")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves source-qualified identities without collapsing same-named records", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-project-inputs-"));
  try {
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(join(root, "first.css"), "/** @component button */ .button {}");
    writeFileSync(join(root, "second.css"), "/** @component button */ .button {}");
    const project = loadProjectInputs(CssDocConfigFile.loadFile(configPath));
    const qualified = parseReference('source("second.css")::component:button');
    const unqualified = parseReference("component:button");
    if (!qualified.ok || !unqualified.ok) throw new Error("Expected valid references");
    expect(resolveRecordReference(qualified.reference, project)).toMatchObject({
      status: "resolved",
      candidate: { sourceKey: "second.css" },
    });
    expect(resolveRecordReference(unqualified.reference, project)).toMatchObject({
      status: "ambiguous",
      candidates: [{ sourceKey: "first.css" }, { sourceKey: "second.css" }],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
