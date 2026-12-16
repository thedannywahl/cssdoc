import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile } from "../src/CssDocConfigFile.ts";

test("loads and inherits an explicit custom-block declaration", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-custom-block-"));
  const declaration = {
    identity: "example/priority",
    revision: 1,
    placement: "either",
    value: { kind: "enum", values: ["low", "normal", "high"] },
    inlineTags: ["private"],
  };
  try {
    writeFileSync(
      join(root, "base.json"),
      JSON.stringify({
        configVersion: 1,
        tagDefinitions: [{ tagName: "priority", syntaxKind: "block", customBlock: declaration }],
      }),
    );
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, extends: ["./base.json"] }),
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.toConfiguration().tryGetTagDefinition("priority")?.customBlock).toEqual(
      declaration,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects malformed or misplaced custom-block declarations", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-custom-block-invalid-"));
  const configPath = join(root, "cssdoc.json");
  const contract = {
    identity: "example/priority",
    revision: 1,
    placement: "body",
    value: { kind: "enum", values: ["high"] },
  };
  try {
    for (const definition of [
      { tagName: "priority", syntaxKind: "inline", customBlock: contract },
      { tagName: "priority", syntaxKind: "block", customBlock: { ...contract, revision: 0 } },
      { tagName: "priority", syntaxKind: "block", customBlock: { ...contract, identity: "bad" } },
      {
        tagName: "priority",
        syntaxKind: "block",
        customBlock: { ...contract, inlineTags: ["missing"] },
      },
      {
        tagName: "priority",
        syntaxKind: "block",
        customBlock: { ...contract, inlineTags: ["component"] },
      },
      {
        tagName: "priority",
        syntaxKind: "block",
        customBlock: { ...contract, inlineTags: ["link"] },
      },
      {
        tagName: "priority",
        syntaxKind: "block",
        customBlock: { ...contract, value: { kind: "list", items: { kind: "list" } } },
      },
    ]) {
      writeFileSync(configPath, JSON.stringify({ configVersion: 1, tagDefinitions: [definition] }));

      expect(CssDocConfigFile.loadFile(configPath).hasErrors).toBe(true);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves permitted custom metadata aliases and validates their parent", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-custom-block-metadata-"));
  const configPath = join(root, "cssdoc.json");
  const definitions = [
    {
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["scope-alias-2"],
      },
    },
    {
      tagName: "scope",
      syntaxKind: "inline",
      metadata: { parents: ["priority"], argument: "required" },
    },
    { tagName: "scope-alias", syntaxKind: "inline", aliasFor: "scope" },
    { tagName: "scope-alias-2", syntaxKind: "inline", aliasFor: "scope-alias" },
  ];
  try {
    writeFileSync(configPath, JSON.stringify({ configVersion: 1, tagDefinitions: definitions }));
    const config = CssDocConfigFile.loadFile(configPath);

    expect(config.getErrorSummary()).toBe("");
    expect(
      config.toConfiguration().tryGetTagDefinition("priority")?.customBlock?.inlineTags,
    ).toEqual(["scope"]);

    definitions[0].customBlock!.inlineTags = ["scope", "scope-alias-2"];
    writeFileSync(configPath, JSON.stringify({ configVersion: 1, tagDefinitions: definitions }));

    expect(CssDocConfigFile.loadFile(configPath).getErrorSummary()).toContain(
      "Duplicate inline metadata",
    );

    definitions[0].customBlock!.inlineTags = ["scope-alias-2"];
    definitions[2].aliasFor = "scope-alias-2";
    writeFileSync(configPath, JSON.stringify({ configVersion: 1, tagDefinitions: definitions }));

    expect(CssDocConfigFile.loadFile(configPath).getErrorSummary()).toContain(
      "Unknown inline metadata",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects conflicting inherited identities while allowing a new revision", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-custom-block-revision-"));
  const basePath = join(root, "base.json");
  const configPath = join(root, "cssdoc.json");
  const declaration = {
    identity: "example/priority",
    revision: 1,
    placement: "body",
    value: { kind: "enum", values: ["low", "high"] },
  };
  try {
    writeFileSync(
      basePath,
      JSON.stringify({
        configVersion: 1,
        tagDefinitions: [{ tagName: "priority", syntaxKind: "block", customBlock: declaration }],
      }),
    );
    const writeOverride = (revision: number) => {
      writeFileSync(
        configPath,
        JSON.stringify({
          configVersion: 1,
          extends: ["./base.json"],
          tagDefinitions: [
            {
              tagName: "priority",
              syntaxKind: "block",
              customBlock: {
                ...declaration,
                revision,
                value: { kind: "enum", values: ["critical"] },
              },
            },
          ],
        }),
      );
    };
    writeOverride(1);

    expect(CssDocConfigFile.loadFile(configPath).getErrorSummary()).toContain(
      "Conflicting custom block declaration",
    );

    writeOverride(2);
    const config = CssDocConfigFile.loadFile(configPath);

    expect(config.getErrorSummary()).toBe("");
    expect(config.toConfiguration().tryGetTagDefinition("priority")?.customBlock?.value).toEqual({
      kind: "enum",
      values: ["critical"],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("revalidates inherited block permissions when a child changes inline metadata", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-custom-block-parent-"));
  const basePath = join(root, "base.json");
  const configPath = join(root, "cssdoc.json");
  try {
    writeFileSync(
      basePath,
      JSON.stringify({
        configVersion: 1,
        tagDefinitions: [
          {
            tagName: "priority",
            syntaxKind: "block",
            customBlock: {
              identity: "example/priority",
              revision: 1,
              placement: "body",
              value: { kind: "string" },
              inlineTags: ["audience"],
            },
          },
          {
            tagName: "audience",
            syntaxKind: "inline",
            metadata: { parents: ["priority"], argument: "required" },
          },
        ],
      }),
    );
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        extends: ["./base.json"],
        tagDefinitions: [{ tagName: "audience", syntaxKind: "inline" }],
      }),
    );

    expect(CssDocConfigFile.loadFile(configPath).getErrorSummary()).toContain(
      "doesn't support metadata",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
