import { createIndex } from "@cssdoc/index";
import { expect, test, vi } from "vite-plus/test";

import { attributeFamilyHover, refHoverAt } from "../../src/service/hover.ts";

test("annotation hover selects the reference at the cursor and ignores missing annotations", () => {
  const text = `/** @component card
 * @annotation 1 - First.
 * @ref 1. @ref 2.
 */`;

  expect(refHoverAt(text, text.indexOf("@ref 1") + 2, undefined, "markdown")?.contents).toContain(
    "First.",
  );
  expect(refHoverAt(text, text.indexOf("@ref 2") + 2)).toBeUndefined();
  expect(refHoverAt(text, text.indexOf("@annotation"))).toBeUndefined();
});

test("attribute-family hover requires both a documented component and matching modifier", () => {
  const index = createIndex("/** @component card */ .card {}");
  const card = vi.fn<() => { contents: string }>(() => ({ contents: "unexpected" }));
  const missingComponent = '.unknown[class*="icon"] {}';
  const missingModifier = '.card[class*="icon"] {}';

  expect(
    attributeFamilyHover(missingComponent, missingComponent.indexOf("class"), index, card),
  ).toBeUndefined();
  expect(
    attributeFamilyHover(missingModifier, missingModifier.indexOf("class"), index, card),
  ).toBeUndefined();
  expect(card).not.toHaveBeenCalled();
});
