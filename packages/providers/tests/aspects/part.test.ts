import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { partModel } from "../../src/aspects/part.ts";
import { lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("reports a functional part subject as invalid rather than missing", () => {
  const index = createIndex(`/** @component card
 * @part :is(.card__a, .card__b) - Either.
 */
.card {}
.card__a {}
.card__b {}`);
  const diagnostics = lintModel(index);

  expect(
    diagnostics.some(({ rule, tag }) => rule === "invalid-surface-subject" && tag === "part"),
  ).toBe(true);
  expect(diagnostics.some(({ rule, tag }) => rule === "surface-not-found" && tag === "part")).toBe(
    false,
  );
  expect(index.entries[0].prose?.find(({ tag }) => tag === "part")?.text).toBe("Either.");
});

test("accepts a functional selector in an ancestor of a part", () => {
  const index = createIndex(`/** @component card
 * @part :is(.card, .panel) .card__title - The title.
 */
.card {}
:is(.card, .panel) .card__title {}`);
  const diagnostics = lintModel(index);

  expect(
    diagnostics.some(({ rule, tag }) => rule === "invalid-surface-subject" && tag === "part"),
  ).toBe(false);
  expect(diagnostics.some(({ rule, tag }) => rule === "surface-not-found" && tag === "part")).toBe(
    false,
  );
});

test("reports an undocumented selector-derived part and offers a doc scaffold", () => {
  const index = createIndex("/** @component card */\n.card {}\n.card__title {}", {
    file: "card.css",
  });
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "undocumented-surface": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { part: { "undocumented-surface": "warn" } },
  );
  const diagnostic = diagnostics.find((item) => item.rule === "undocumented-surface");

  expect(diagnostic?.tag).toBe("part");
  expect(diagnostic?.message).toContain(".card__title");
  expect(diagnostic?.fix?.edits[0].text).toContain("@part");
});

test("reports an undocumented part without an unsafe insertion when its record has no span", () => {
  const index = createIndex("/** @component card */\n.card {}\n.card__title {}");
  delete index.records[0].span;
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "undocumented-surface": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { part: { "undocumented-surface": "warn" } },
  );
  const diagnostic = diagnostics.find((item) => item.rule === "undocumented-surface");

  expect(diagnostic?.message).toContain(".card__title");
  expect(diagnostic?.fix).toBeUndefined();
});

test("detects ambiguous parts when an index omits optional selector metadata", () => {
  const index = createIndex(`/** @component card
 * @part .card__icon.card__label - Either.
 */
.card {}
.card__icon {}
.card__label {}
.card__icon.card__label {}`);
  delete index.records[0].cssPartNames;
  delete index.records[0].selectorSources;

  expect(lintModel(index)).toContainEqual(
    expect.objectContaining({ rule: "ambiguous-surface", tag: "part" }),
  );
});

test("validates legacy part metadata when authored tags aren't available", () => {
  const index = createIndex(`/** @component card
 * @part .card__title - Title.
 */
.card {}
.card__title {}`);
  delete index.records[0].authoredDocTags;

  expect(partModel(index).filter(({ rule }) => rule === "surface-not-found")).toEqual([]);
});

test("reports an authored part family without a matching dynamic family", () => {
  const index = createIndex(`/** @component card
 * @part .card__item-* - Dynamic items.
 */
.card {}
.card__item-small {}`);

  expect(partModel(index)).toContainEqual(
    expect.objectContaining({ rule: "surface-not-found", tag: "part" }),
  );
});

test("a documented dynamic family covers concrete parts but not unrelated parts", () => {
  const css = `/** @component card
 * @part .card__item-* - Dynamic items.
 */
.card {}
.card__item-aaaa {}
.card__item-small {}
.card__other {}`;
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const undocumented = partModel(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(undocumented).toHaveLength(1);
  expect(undocumented[0].message).toContain(".card__other");
});
