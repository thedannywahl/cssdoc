import { CssDocConfiguration } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  createIndex,
  memberKey,
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
} from "../src/index.ts";

test("indexes matching chained modifiers separately for each owning part", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-compact {@as condensed} - Body variant.
 */
.card {}
.card.-compact {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const entry = index.entries[0];
  const body = entry.parts.find((part) => part.name === "body")!;
  const label = entry.parts.find((part) => part.name === "label")!;

  expect(
    index.location("card", partModifierMemberKey(body, body.modifiers![0]))?.span.start.line,
  ).toBe(8);
  expect(
    index.location("card", partModifierMemberKey(label, label.modifiers![0]))?.span.start.line,
  ).toBe(9);
  expect(index.location("card", memberKey("modifier", "-compact"))?.span.start.line).toBe(7);
});

test("indexes BEM part modifiers at their selectors despite documentation aliases", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@as condensed} - Compact body.
 */
.card {}
.card__body {}
.card__body--compact {}`);
  const body = index.entries[0].parts.find((part) => part.name === "body")!;

  expect(
    index.location("card", partModifierMemberKey(body, body.modifiers![0]))?.span.start.line,
  ).toBe(7);
});

test("indexes scoped attribute modifiers, excluding descendants and pseudo-elements", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 */ .card {}
@scope (.card) {
  .body {
    &::before[data-size="compact"] {}
    .child[data-size="compact"] {}
    &[data-size="compact"] {}
  }
}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );
  const body = index.entries[0].parts.find((part) => part.name === "body")!;

  expect(
    index.location("card", partModifierMemberKey(body, body.modifiers![0]))?.span.start.line,
  ).toBe(8);
});

test("indexes matching states separately for each owning part", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 */
.card {}
.card:disabled {}
.card__body:disabled {}
.card__footer:disabled {}`);
  const body = index.entries[0].parts.find((part) => part.name === "body")!;
  const footer = index.entries[0].parts.find((part) => part.name === "card__footer")!;

  const bodyKey = partStateMemberKey(body, body.states![0]);
  const footerKey = partStateMemberKey(footer, footer.states![0]);

  expect(bodyKey).toBeDefined();
  expect(footerKey).toBeDefined();
  expect(index.location("card", bodyKey)?.span.start.line).toBe(6);
  expect(index.location("card", footerKey)?.span.start.line).toBe(7);
  expect(index.location("card", memberKey("state", "disabled"))?.span.start.line).toBe(5);
});

test("indexes each kind of state on its own root or part selector", () => {
  const lines = [
    "/** @component card",
    " * @part .card__body {@as body}",
    " * @part .card__footer {@as footer}",
    " */",
    ".card {}",
    ".card:disabled {}",
    ".card__body:disabled {}",
    ".card__footer:disabled {}",
    ".card.is-open {}",
    ".card__body.is-open {}",
    ".card__footer.is-open {}",
    '.card[aria-expanded="true"] {}',
    '.card__body[aria-expanded="true"] {}',
    '.card__footer[aria-expanded="true"] {}',
    ".card:state(active) {}",
    ".card__body:state(active) {}",
    ".card__footer:state(active) {}",
  ];
  const index = createIndex(lines.join("\n"), {
    modifierConvention: {
      structure: "chained",
      separator: "",
      statePrefixes: ["is-"],
      statePseudoClasses: ["disabled"],
    },
  });
  const entry = index.entries[0];
  const body = entry.parts.find((part) => part.name === "body")!;
  const footer = entry.parts.find((part) => part.name === "footer")!;

  for (const [name, suffix] of [
    ["disabled", ":disabled"],
    ["is-open", ".is-open"],
    ["aria-expanded=true", '[aria-expanded="true"]'],
    ["active", ":state(active)"],
  ]) {
    const bodyState = body.states!.find((state) => state.name === name)!;
    const footerState = footer.states!.find((state) => state.name === name)!;

    expect(index.location("card", memberKey("state", name))?.span.start.line).toBe(
      lines.indexOf(`.card${suffix} {}`) + 1,
    );
    expect(index.location("card", partStateMemberKey(body, bodyState))?.span.start.line).toBe(
      lines.indexOf(`.card__body${suffix} {}`) + 1,
    );
    expect(index.location("card", partStateMemberKey(footer, footerState))?.span.start.line).toBe(
      lines.indexOf(`.card__footer${suffix} {}`) + 1,
    );
  }
});

test("indexes part pseudo locations by owner and CSS identity rather than alias", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Decoration.
 */
.card {}
.card::before {}
.card__body { &:hover::before {} }
.card__footer::before {}
@scope (.card__body) { &::after {} }
.card__body span::after {}`);
  const entry = index.entries[0];
  const body = entry.parts.find((part) => part.name === "body")!;
  const footer = entry.parts.find((part) => part.name === "card__footer")!;
  const before = body.pseudoElements!.find((pseudo) => pseudo.name === "decoration")!;
  const after = body.pseudoElements!.find((pseudo) => pseudo.name === "after")!;
  const footerBefore = footer.pseudoElements!.find((pseudo) => pseudo.name === "before")!;

  expect(
    index.location("card", partPseudoMemberKey(body, before) ?? "invalid")?.span.start.line,
  ).toBe(7);
  expect(
    index.location("card", partPseudoMemberKey(body, after) ?? "invalid")?.span.start.line,
  ).toBe(9);
  expect(
    index.location("card", partPseudoMemberKey(footer, footerBefore) ?? "invalid")?.span.start.line,
  ).toBe(8);
  expect(index.location("card", memberKey("pseudo-element", "before"))?.span.start.line).toBe(6);
});

test("indexes generated-root part pseudo evidence without accepting descendant pseudos", () => {
  const index = createIndex(
    `/** @component card */
& > .body { span::before {} &::before {} }`,
    { generatedRootOffsets: [0] },
  );
  const body = index.entries[0].parts.find((part) => part.name === "body")!;
  const pseudo = body.pseudoElements!.find((item) => item.name === "before")!;

  expect(
    index.location("card", partPseudoMemberKey(body, pseudo) ?? "invalid")?.span.start.column,
  ).toBe(29);
});

test("indexes scoped escaped part and modifier selectors at their source rules", () => {
  const index = createIndex(
    `/** @component card */\n.card {}\n@scope (.card) {\n` +
      `  .item\\.label {}\n  .card\\2d \\2d active {}\n}`,
  );
  const card = index.recordInfo("card")!;

  expect(card.entry.parts.map((part) => part.name)).toContain("item.label");
  expect(card.memberSpans.get("part:item.label")?.start.line).toBe(4);
  expect(card.memberSpans.get("modifier:card--active")?.start.line).toBe(5);
});

test.each([
  {
    name: "indexes escaped BEM parts at their actual selector, not attribute text",
    css:
      `/** @component card */\n.card {}\n` +
      `.card[data-label=".card__title"] {}\n.card\\5f \\5f title {}`,
    spans: [{ key: memberKey("part", "card__title"), line: 4 }],
  },
  {
    name: "indexes suffix modifiers at class selectors, not attribute text",
    css:
      `/** @component card */\n.card {}\n` +
      `.card[data-label=".card--active"] {}\n.card\\2d \\2d active {}`,
    spans: [{ key: memberKey("modifier", "card--active"), line: 4 }],
  },
  {
    name: "indexes classes preceding nested pseudo functions",
    css:
      `/** @component card */\n.card {}\n` +
      `.card--wide:not(:is(.other)) {}\n.card__title:not(:is(.other)) {}`,
    spans: [
      { key: memberKey("modifier", "card--wide"), line: 3 },
      { key: memberKey("part", "card__title"), line: 4 },
    ],
  },
])("$name", ({ css, spans }) => {
  const index = createIndex(css);

  for (const { key, line } of spans) {
    expect(index.location("card", key)?.span.start.line).toBe(line);
  }
});

test("indexes chained modifiers at class selectors, not attribute text", () => {
  const index = createIndex(
    `/** @component card */\n.card {}\n.card[data-label=".card.-wide"] {}\n.card.\\2d wide {}`,
    { modifierConvention: "rscss" },
  );

  expect(index.location("card", memberKey("modifier", "-wide"))?.span.start.line).toBe(4);
});

test("indexes chained modifiers at the owning nested scope", () => {
  const index = createIndex(
    `/** @component card */\n.card {}\n` +
      `@scope (.other) { &.-open {} }\n@scope (.card) { &.-open {} }`,
    { modifierConvention: "rscss" },
  );

  expect(index.location("card", memberKey("modifier", "-open"))?.span.start.line).toBe(4);
});

test("indexes attribute modifiers at real, owned attributes", () => {
  const index = createIndex(
    `/** @component card */\n.card {}\n` +
      `.card[title='.card[data-variant="real"]'] {}\n` +
      `@scope (.other) { &[data-variant="real"] {} }\n` +
      `@scope (.card) { &[data-variant="real"] {} }`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );

  expect(
    index.location("card", memberKey("modifier", 'data-variant="real"'))?.span.start.line,
  ).toBe(5);
});

test("root surface locations skip descendant occurrences and retain nested root spans", () => {
  const index = createIndex(`/** @component alert */
.alert {}
.alert button:disabled::before {}
.alert:disabled::before {}
.alert { button { &:invalid {} } &:valid {} }`);

  expect(index.location("alert", memberKey("state", "disabled"))?.span.start.line).toBe(4);
  expect(index.location("alert", memberKey("pseudo-element", "before"))?.span.start.line).toBe(4);
  expect(index.location("alert", memberKey("state", "invalid"))).toBeUndefined();
  expect(index.location("alert", memberKey("state", "valid"))?.span.start.line).toBe(5);
});

test("generated-root source locations distinguish root states from descendant states", () => {
  const index = createIndex(
    `/** @component card */
& > .label { &:disabled {} }
&:disabled {}
& { &:valid {} }`,
    { generatedRootOffsets: [0] },
  );

  expect(index.entries[0].className).toBeUndefined();
  expect(index.location("card", memberKey("state", "disabled"))?.span.start.line).toBe(3);
  expect(index.location("card", memberKey("state", "valid"))?.span.start.line).toBe(4);
});

test("standalone global modifiers retain source locations", () => {
  const configuration = new CssDocConfiguration();
  configuration.setModifierConvention("rscss");
  const index = createIndex(
    `/** @utility spacing
 * @global
 * @selector .--p-md
 */
:where(*).--p-md.--p-md {}
:where(*).--mb-sm.--mb-sm {}`,
    { configuration },
  );

  expect(index.isModifier("spacing", "--mb-sm")).toBe(true);
  expect(index.location("spacing", memberKey("modifier", "--mb-sm"))?.span.start.line).toBe(6);
});

test("explicit member roots retain spans through scoped ancestor modifiers", () => {
  const index = createIndex(
    `/** @component item
 * @selector .list > li
 * @pseudo ::marker - List marker.
 */
@scope (.list) {
  :scope { &.-ordered > li::marker {} }
}`,
    { modifierConvention: "rscss" },
  );

  expect(index.entries[0].pseudoElements).toEqual([
    { name: "marker", description: "List marker." },
  ]);
  expect(index.entries[0].modifiers).toEqual([]);
  expect(index.location("item", memberKey("pseudo-element", "marker"))?.span.start.line).toBe(6);
});
