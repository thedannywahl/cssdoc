import { expect, test } from "vite-plus/test";

import { RULE_DESCRIPTIONS, RULE_DOCS } from "../src/docs.ts";
import { isRuleId, RULE_CATALOG } from "../src/index.ts";

const ids = Object.keys(RULE_CATALOG).filter((id) => isRuleId(id));

// The index only builds a modifier alias that has a canonical target, so no stylesheet can make
// this defensive check fire. It keeps a passing example and no failing one.
const NO_FAILING_EXAMPLE = new Set<string>(["alias-requires-canonical"]);

/** Prose outside inline code spans, where raw tags and mustaches would break VitePress. */
function proseOutsideCode(text: string): string {
  return text
    .split("`")
    .filter((_, index) => index % 2 === 0)
    .join("");
}

test("documents every rule with its reference description", () => {
  expect(Object.keys(RULE_DOCS).sort()).toEqual([...ids].sort());
  for (const id of ids) expect(RULE_DOCS[id].description).toBe(RULE_DESCRIPTIONS[id]);
});

test("every rule has at least one passing and one failing example", () => {
  const incomplete = ids.filter((id) => {
    const { passes, fails } = RULE_DOCS[id].fixtures;
    return passes.length === 0 || (fails.length === 0 && !NO_FAILING_EXAMPLE.has(id));
  });
  expect(incomplete).toEqual([]);
});

/** Every example for a rule, tagged with the rule ID for readable failures. */
const examples = ids.flatMap((id) => {
  const { passes, fails } = RULE_DOCS[id].fixtures;
  return [
    ...passes.map((fixture) => ({ id, fixture, reason: undefined })),
    ...fails.map((fixture) => ({ id, fixture, reason: fixture.reason })),
  ];
});

test("failing examples explain why they fail and expect at least one report", () => {
  const unexplained = examples.filter(({ reason }) => reason?.trim() === "");
  const zeroCounts = ids.filter((id) =>
    RULE_DOCS[id].fixtures.fails.some(({ expect: expected }) => expected?.count === 0),
  );
  expect(unexplained.map(({ id }) => id)).toEqual([]);
  expect(zeroCounts).toEqual([]);
});

test("examples have a stylesheet, and consumer markup when they name a language", () => {
  const empty = examples.filter(
    ({ fixture }) => fixture.css.trim() === "" || fixture.consumer?.source.trim() === "",
  );
  expect(empty.map(({ id }) => id)).toEqual([]);
});

test("example prose is safe outside inline code spans", () => {
  const unsafe = examples.flatMap(({ id, fixture, reason }) =>
    [fixture.note, reason]
      .filter((text): text is string => text !== undefined)
      .filter((text) => {
        const outside = proseOutsideCode(text);
        return outside.includes("<") || outside.includes("{{") || text.includes("\u2014");
      })
      .map((text) => `${id}: ${text}`),
  );
  expect(unsafe).toEqual([]);
});
