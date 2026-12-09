import { parseCssDocs } from "@cssdoc/core";
import { createIndex, memberKey } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { dialectForFilename, resolveParser } from "../src/index.ts";

const SCSS = `$brand: #06c;
@mixin card { border-radius: 4px; }

/**
 * @component card - A surface.
 * @modifier card--featured — Raised.
 */
.card {
  @include card;
  color: $brand;
  &.card--featured { box-shadow: 0 1px 4px; }
}
`;

test("dialectForFilename maps extensions", () => {
  expect(dialectForFilename("a.scss")).toBe("scss");
  expect(dialectForFilename("a.sass")).toBe("sass");
  expect(dialectForFilename("a.less")).toBe("less");
  expect(dialectForFilename("dir/A.SCSS")).toBe("scss");
  expect(dialectForFilename("a.scss1")).toBe("css");
  expect(dialectForFilename("a.css")).toBe("css");
  expect(dialectForFilename(undefined)).toBe("css");
});

test("the css parser reads a plain CSS component", () => {
  const [entry] = parseCssDocs("/**\n * @component button\n */\n.button {}", {
    parse: resolveParser("css"),
  });

  expect(entry?.name).toBe("button");
});

test("the scss parser lets parseCssDocs read a component past $vars and @mixin", () => {
  const parse = resolveParser("scss");
  const [card] = parseCssDocs(SCSS, { parse });

  expect(card?.name).toBe("card");
  expect(card?.summary).toBe("A surface.");
  expect(card?.modifiers.map((m) => m.name)).toContain("card--featured");
});

test("the scss parser reads a component past a // line comment", () => {
  const withLineComment = `// a SCSS line comment
/**
 * @component x - s
 */
.x { color: red; }`;
  const [x] = parseCssDocs(withLineComment, { parse: resolveParser("scss") });

  expect(x?.name).toBe("x");
});

test("the less parser reads a component with less syntax", () => {
  const less = `@brand: #06c;
/**
 * @component box - A container.
 */
.box { color: @brand; }
`;
  const [box] = parseCssDocs(less, { parse: resolveParser("less") });

  expect(box?.name).toBe("box");
});

test("Less selector comments and escapes preserve component members and source positions", () => {
  const less = String.raw`/** @component card */
.card {}
.card, // modifier follows
.card--wide {}
.card/* member */ > .card__label {}
.card\:alternate {}
`;
  const parse = resolveParser("less");
  const root = parse(less);
  const rules = root.nodes.filter((node) => node.type === "rule");
  const [card] = parseCssDocs(less, { parse });
  const index = createIndex(less, { parse });

  expect(card?.className).toBe(".card");
  expect(card?.modifiers.map((item) => item.name)).toContain("card--wide");
  expect(card?.parts.map((item) => item.name)).toContain("card__label");
  expect(rules.at(-1)?.selector).toBe(String.raw`.card\:alternate`);
  expect(index.location("card", memberKey("modifier", "card--wide"))?.span.start).toMatchObject({
    line: 3,
    column: 1,
  });
  expect(index.location("card", memberKey("part", "card__label"))?.span.start).toMatchObject({
    line: 5,
    column: 1,
  });

  for (const rule of rules) {
    const offset = rule.source?.start?.offset;
    if (offset === undefined) throw new Error("Missing rule source offset.");

    expect(less.slice(offset, offset + rule.toString().length)).toBe(rule.toString());
  }
});

test("Less numeric and hex mixins don't interfere with documented selectors", () => {
  const less = `.3() { color: red; }
#fff() { color: blue; }
// A Less comment before the component.
/**
 * @component card - A container.
 */
.card {
  .3();
  #fff();
}
.card, /* select the modifier */
.card--wide {}
`;
  const parse = resolveParser("less");
  const entries = parseCssDocs(less, { parse });
  const index = createIndex(less, { parse });

  expect(entries.map((entry) => entry.name)).toEqual(["card"]);
  expect(entries[0].summary).toBe("A container.");
  expect(entries[0].modifiers.map((item) => item.name)).toContain("card--wide");
  expect(index.location("card", memberKey("modifier", "card--wide"))?.span.start).toMatchObject({
    line: 11,
    column: 1,
  });
});

test("Sass-labeled sources report the unsupported indented syntax", () => {
  const parse = resolveParser(dialectForFilename("card.sass"));

  expect(() => parse(".card\n  color: red")).toThrow(
    "Indented Sass syntax isn't supported; use SCSS instead.",
  );
  expect(parseCssDocs("/** @component card */\n.card { color: red; }", { parse })[0]?.name).toBe(
    "card",
  );
});
