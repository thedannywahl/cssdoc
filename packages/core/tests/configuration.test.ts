import { expect, test } from "vite-plus/test";

import { CssDocConfiguration, CssDocTagDefinition } from "../src/configuration.ts";
import { parseCssDocs } from "../src/parse.ts";

test("disabling standard tags preserves custom tags and permits selective re-enabling", () => {
  const configuration = new CssDocConfiguration();
  const custom = new CssDocTagDefinition({ tagName: "fixture-token", syntaxKind: "block" });
  configuration.addTagDefinition(custom);
  const component = configuration.tryGetTagDefinition("component");
  const since = configuration.tryGetTagDefinition("since");
  if (!component || !since) throw new Error("Missing standard tags");

  configuration.setNoStandardTags();

  expect(configuration.tagDefinitions).toContain(custom);
  expect(configuration.isTagSupported(custom)).toBe(true);
  expect(configuration.isTagSupported(component)).toBe(false);

  const css =
    "/** @component card - Details.\n * @since 1.0.0\n * @fixture-token --card-color\n */ .card {}";

  expect(parseCssDocs(css, { configuration })).toEqual([]);

  configuration.setSupportForTags([component, since], true);
  const [entry] = parseCssDocs(css, { configuration });

  expect(entry.summary).toBe("Details.");
  expect(entry.since).toBe("1.0.0");
  expect(entry.customBlocks).toEqual({ "fixture-token": ["--card-color"] });
});

test("tag support reset restores registration and vocabulary defaults", () => {
  const configuration = new CssDocConfiguration();
  const custom = new CssDocTagDefinition({ tagName: "fixture-token", syntaxKind: "block" });
  configuration.addTagDefinition(custom);
  const part = configuration.tryGetTagDefinition("part");
  if (!part) throw new Error("Missing standard part tag");

  configuration.setNoStandardTags();
  configuration.setSupportForTag(part, true);
  configuration.resetSupportForTag(part);

  expect(configuration.isTagSupported(part)).toBe(false);

  configuration.setSupportForTag(custom, false);
  configuration.resetSupportForTags();

  expect(configuration.isTagSupported(part)).toBe(false);
  expect(configuration.isTagSupported(custom)).toBe(true);

  configuration.setNoStandardTags(false);

  expect(configuration.isTagSupported(part)).toBe(true);
});

test("resolves chained aliases and reports unresolved or cyclic chains", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({ tagName: "priority", syntaxKind: "block" }),
    new CssDocTagDefinition({ tagName: "rank", syntaxKind: "block", aliasFor: "priority" }),
    new CssDocTagDefinition({ tagName: "score", syntaxKind: "block", aliasFor: "rank" }),
    new CssDocTagDefinition({ tagName: "missing", syntaxKind: "block", aliasFor: "absent" }),
    new CssDocTagDefinition({ tagName: "cycle-a", syntaxKind: "block", aliasFor: "cycle-b" }),
    new CssDocTagDefinition({ tagName: "cycle-b", syntaxKind: "block", aliasFor: "cycle-a" }),
  ]);

  expect(configuration.tryResolveTagDefinition("@score")?.tagName).toBe("@priority");
  expect(configuration.tryResolveTagDefinition("missing")).toBeUndefined();
  expect(configuration.tryResolveTagDefinition("cycle-a")).toBeUndefined();
  expect(configuration.tryResolveTagDefinition("absent")).toBeUndefined();
});

test("rejects unresolved custom-block metadata in programmatic configuration", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "body",
        value: { kind: "string" },
        inlineTags: ["missing"],
      },
    }),
  );

  expect(() =>
    parseCssDocs("/** @component button\n * @priority - high\n */ .button {}", { configuration }),
  ).toThrow('Unknown inline metadata "missing"');
  expect(() => parseCssDocs(".button {}", { configuration })).toThrow(
    'Unknown inline metadata "missing"',
  );
});

test("rejects incompatible programmatic declarations with the same identity and revision", () => {
  const configuration = new CssDocConfiguration();
  for (const [tagName, kind] of [
    ["priority", "string"],
    ["rank", "boolean"],
  ] as const) {
    configuration.addTagDefinition(
      new CssDocTagDefinition({
        tagName,
        syntaxKind: "block",
        customBlock: {
          identity: "example/priority",
          revision: 1,
          placement: "body",
          value: { kind },
        },
      }),
    );
  }

  expect(() => parseCssDocs("/** @component button */ .button {}", { configuration })).toThrow(
    "Conflicting custom block declaration",
  );
});

test("validates programmatic inline permissions after resolving aliases and parents", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "body",
        value: { kind: "string" },
        inlineTags: ["private", "hidden"],
      },
    }),
    new CssDocTagDefinition({ tagName: "hidden", syntaxKind: "inline", aliasFor: "private" }),
  ]);

  expect(() => parseCssDocs(".button {}", { configuration })).toThrow("Duplicate inline metadata");

  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 2,
        placement: "body",
        value: { kind: "string" },
        inlineTags: ["link"],
      },
    }),
  );

  expect(() => parseCssDocs(".button {}", { configuration })).toThrow("doesn't support metadata");
});

test("keeps explicitly declared untyped block occurrences as raw text", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "priority", syntaxKind: "block", allowMultiple: true }),
  );
  const source = `/** @component button - A button.
 * @priority - high
 * @priority high - Primary action.
 * @priority - "normal, low"
 */ .button {}`;

  expect(parseCssDocs(source)[0].customBlocks).toBeUndefined();
  expect(parseCssDocs(source, { configuration })[0].customBlocks).toEqual({
    priority: ["- high", "high - Primary action.", '- "normal, low"'],
  });
});

test("validates and copies explicit custom-block contracts", () => {
  const values = ["low", "normal", "high"];
  const inlineTags = ["private"];
  const definition = new CssDocTagDefinition({
    tagName: "priority",
    syntaxKind: "block",
    customBlock: {
      identity: "example/priority",
      revision: 1,
      placement: "either",
      value: { kind: "enum", values },
      inlineTags,
    },
  });
  values.push("urgent");
  inlineTags.push("link");

  expect(definition.customBlock).toEqual({
    identity: "example/priority",
    revision: 1,
    placement: "either",
    value: { kind: "enum", values: ["low", "normal", "high"] },
    inlineTags: ["private"],
  });
  expect(Object.isFrozen(definition.customBlock)).toBe(true);
  expect(Object.isFrozen(definition.customBlock?.value)).toBe(true);
  expect(Object.isFrozen(definition.customBlock?.inlineTags)).toBe(true);

  if (definition.customBlock?.value.kind !== "enum") throw new Error("Missing enum descriptor");

  expect(Object.isFrozen(definition.customBlock.value.values)).toBe(true);
  expect(
    () =>
      new CssDocTagDefinition({
        tagName: "priority",
        syntaxKind: "inline",
        customBlock: definition.customBlock,
      }),
  ).toThrow("canonical block");
  expect(
    () =>
      new CssDocTagDefinition({
        tagName: "priority",
        syntaxKind: "block",
        customBlock: {
          identity: "example/priority",
          revision: 1,
          placement: "body",
          value: { kind: "enum", values: ["high", "high"] },
        },
      }),
  ).toThrow("unique");
});

test("release-stage vocabulary supports ordered additions and removals", () => {
  const configuration = new CssDocConfiguration();

  expect(configuration.isReleaseStage("beta")).toBe(true);
  expect(configuration.isReleaseStage("preview")).toBe(false);

  configuration.addReleaseStages(["preview"]);
  configuration.removeReleaseStages(["experimental"]);

  expect(configuration.isReleaseStage("preview")).toBe(true);
  expect(configuration.isReleaseStage("experimental")).toBe(false);

  configuration.removeReleaseStages(["preview"]);
  configuration.addReleaseStages(["experimental"]);

  expect(configuration.isReleaseStage("preview")).toBe(false);
  expect(configuration.isReleaseStage("experimental")).toBe(true);
  expect(() => configuration.addReleaseStages(["Preview"])).toThrow("Invalid release stage");
});
