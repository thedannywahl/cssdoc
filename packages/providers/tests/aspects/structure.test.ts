import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("structure recognizes aliased part selectors and skips name checks for non-class selectors", () => {
  const index = createIndex(`/** @component x-banner
 * @selector :host
 * @part .content {@as body} - The message text area.
 * @structure
 * @scope (:host) {
 *   .content {}
 * }
 */
:host {}
`);
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({
      "component-name-case": "warn",
      "structure-unknown-selector": "warn",
    }),
    { component: /^[a-z][a-z-]*$/u },
  );

  expect(
    diagnostics.filter((item) =>
      ["component-name-case", "structure-unknown-selector"].includes(item.rule),
    ),
  ).toEqual([]);
});

test("checks structure members of a generated root without inventing a base class", () => {
  const css = `/** @component card
 * @structure
 * .missing {}
 */
& {}`;
  const index = createIndex(css, { generatedRootOffsets: [0] });

  expect(index.entries[0].className).toBeUndefined();
  expect(lintModel(index).map((item) => item.rule)).toContain("structure-unknown-selector");
});

test("structure-unknown-selector flags a @structure class that isn't a documented member", () => {
  // `.bogus` chained on `.list` is neither the class nor a part; the whole compound is validated.
  const css = `/**
 * @component tabs - Tabs.
 * @part .list — The row.
 * @structure
 * .tabs {
 *   .list.bogus {}
 * }
 */
.tabs {}
@scope (.tabs) { :scope .list {} }`;

  expect(lintModel(createIndex(css)).map((d) => d.rule)).toContain("structure-unknown-selector");

  // The intact tree (every class is the component or a documented part) does not flag it.
  const clean = `/**
 * @component tabs - Tabs.
 * @part .list — The row.
 * @structure
 * .tabs {
 *   .list {}
 * }
 */
.tabs {}
@scope (.tabs) { :scope .list {} }`;

  expect(lintModel(createIndex(clean)).map((d) => d.rule)).not.toContain(
    "structure-unknown-selector",
  );
});

test("structure-unknown-selector validates each @variant block independently", () => {
  // An unknown class inside the second @variant is flagged even though the first variant is clean.
  const css = `/**
 * @component progress - An upload progress control.
 * @part .label — The caption.
 * @structure
 * @variant wrapped {
 *   .label {}
 * }
 * @variant labelled {
 *   .label {}
 *   .bogus {}
 * }
 */
.progress {}`;
  const idx = createIndex(css);
  const messages = lintModel(idx)
    .filter((d) => d.rule === "structure-unknown-selector")
    .map((d) => d.message);

  expect(messages.join(" ")).toContain(".bogus");
  expect(messages.join(" ")).not.toContain(".label");
});

test("structure-unknown-selector flags an unknown class nested inside a local @variant group", () => {
  // The `@variant` here is nested one level inside `.action-row`, not at the top of `@structure` — a
  // local choice between two alternatives at that child position, not a whole-tree alternation.
  const css = `/**
 * @component action-row - A single action, or a small group of them.
 * @part .action-group — Wraps more than one action.
 * @structure
 * .action-row {
 *   @variant single {
 *     .action {}
 *   }
 *   @variant group {
 *     .action-group {
 *       .bogus {}
 *     }
 *   }
 * }
 */
.action-row {}`;
  const messages = lintModel(createIndex(css))
    .filter((d) => d.rule === "structure-unknown-selector")
    .map((d) => d.message);

  expect(messages.join(" ")).toContain(".bogus");
  expect(messages.join(" ")).not.toContain(".action-group");
});
