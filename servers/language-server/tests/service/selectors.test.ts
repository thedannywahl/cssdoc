import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  baseComponentInSelector,
  cssClassAttrSelectorAt,
  cssClassTokenAt,
  propertyAt,
  resolveCssClass,
  siblingComponentClass,
} from "../../src/service/selectors.ts";

test("identifies CSS tokens at cursor boundaries without treating decimals as classes", () => {
  const text = ".card { width: 0.5em; color: var(--color); }";

  expect(cssClassTokenAt(text, 3)).toBe("card");
  expect(cssClassTokenAt(text, text.indexOf(".5em") + 1)).toBeUndefined();
  expect(propertyAt(text, text.indexOf("--color") + 7)?.name).toBe("--color");
  expect(propertyAt(text, 0)).toBeUndefined();
});

test("reads quoted class attribute selectors but ignores bare values", () => {
  const quoted = "[class~='card']";

  expect(cssClassAttrSelectorAt(quoted, 7)).toEqual({ op: "~", value: "card", start: 0 });
  expect(cssClassAttrSelectorAt("[class=card]", 7)).toBeUndefined();
  expect(cssClassAttrSelectorAt(quoted, quoted.length + 1)).toBeUndefined();
});

test("resolves class ownership and masked sibling references", () => {
  const project = createIndex(`/** @component card */
.prefix-card {}
/** @component button */
.prefix-button {}`);
  const current = createIndex("/** @component card */\n.prefix-card {}");

  expect(resolveCssClass("prefix-card", project)).toEqual({
    base: "prefix-card",
    token: "prefix-card",
  });
  expect(resolveCssClass("prefix-card-body", project)).toEqual({
    base: "prefix-card",
    token: "prefix-card-body",
  });
  expect(resolveCssClass("unrelated", project)).toBeUndefined();
  expect(baseComponentInSelector(".prefix-card > .child", 20, project)).toBe("prefix-card");
  expect(siblingComponentClass("prefix-button", current, project)).toBe("prefix-button");
  expect(siblingComponentClass("unrelated", current, project)).toBeUndefined();
});

test("selector lookup ignores noncomponent classes and sibling prefixes without a match", () => {
  const project = createIndex(`/** @component card */ .prefix-card {}
/** @component button */ .prefix-button {}`);
  const current = createIndex("/** @component card */ .prefix-card {}");
  const unprefixed = createIndex("/** @component card */ .card {}");

  expect(baseComponentInSelector(".unknown > .child", 17, project)).toBeUndefined();
  expect(siblingComponentClass("prefix-missing", current, project)).toBeUndefined();
  expect(siblingComponentClass("button", unprefixed, project)).toBeUndefined();
  expect(cssClassAttrSelectorAt("[class~='card']", 0)?.value).toBe("card");
  expect(cssClassAttrSelectorAt('[class="card"]', 7)?.op).toBe("");
});
