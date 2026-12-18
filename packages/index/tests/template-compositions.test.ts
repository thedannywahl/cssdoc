import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { projectPublicSnapshot, withTemplateCompositions } from "../src/index.ts";

test("propagates transitive properties with visibility-safe composition provenance", () => {
  const [card, shared, base, secret] = parseCssDocs(
    `/** @component card */ .card {}
/** @component shared */ .shared {}
/** @component base */ .base {}
/** @component secret {@private} */ .secret {}`,
    { fileName: "components.ts" },
  );
  card.cssPropertiesDeclared = [{ name: "--local" }];
  base.cssPropertiesDeclared = [
    { name: "--local", description: "Base override." },
    { name: "--tone", description: "Base tone." },
  ];
  secret.cssPropertiesDeclared = [{ name: "--private", description: "Secret." }];
  const sources = [
    {
      sourceKey: "components.ts",
      entries: [card, shared, base, secret],
      compositions: [
        { owner: card, target: shared, start: 5, end: 15 },
        { owner: shared, target: base, start: 16, end: 26 },
        { owner: shared, target: secret, start: 27, end: 37 },
      ],
    },
  ];
  const entries = withTemplateCompositions(sources, []).get("components.ts")!;
  const result = entries[0];

  expect(result.cssPropertiesDeclared).toMatchObject([
    { name: "--local" },
    {
      name: "--private",
      composedFrom: [{ name: "shared" }, { name: "secret" }],
    },
    {
      name: "--tone",
      description: "Base tone.",
      composedFrom: [{ name: "shared" }, { name: "base" }],
      inheritedDescription: { name: "base", file: "components.ts" },
    },
  ]);
  expect(projectPublicSnapshot(entries)[0].cssPropertiesDeclared.map(({ name }) => name)).toEqual([
    "--local",
    "--tone",
  ]);
  expect(card.cssPropertiesDeclared).toEqual([{ name: "--local" }]);
});

test("does not infer properties from cycles, conflicting targets, or ambiguous identities", () => {
  const [card, first, second, cycleA, cycleB] = parseCssDocs(
    `/** @component card */ .card {}
/** @component first */ .first {}
/** @component second */ .second {}
/** @component cycle-a */ .cycle-a {}
/** @component cycle-b */ .cycle-b {}`,
    { fileName: "components.ts" },
  );
  first.cssPropertiesDeclared = [{ name: "--tone", description: "First." }];
  second.cssPropertiesDeclared = [{ name: "--tone", description: "Second." }];
  cycleB.cssPropertiesDeclared = [{ name: "--cycle" }];
  const entries = [card, first, second, cycleA, cycleB];
  const sources = [
    {
      sourceKey: "components.ts",
      entries,
      compositions: [
        { owner: card, target: first, start: 1, end: 2 },
        { owner: card, target: second, start: 3, end: 4 },
        { owner: cycleA, target: cycleB, start: 5, end: 6 },
        { owner: cycleB, target: cycleA, start: 7, end: 8 },
      ],
    },
  ];
  const result = withTemplateCompositions(sources, []).get("components.ts")!;

  expect(result[0].cssPropertiesDeclared).toEqual([]);
  expect(result[3].cssPropertiesDeclared).toEqual([]);
  expect(result[4].cssPropertiesDeclared).toEqual([{ name: "--cycle" }]);

  const ambiguous = [{ ...sources[0], entries: [...entries, first] }];

  expect(
    withTemplateCompositions(ambiguous, []).get("components.ts")![0].cssPropertiesDeclared,
  ).toMatchObject([{ name: "--tone", description: "Second." }]);
});
