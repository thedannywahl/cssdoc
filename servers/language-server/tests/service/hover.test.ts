import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test, vi } from "vite-plus/test";

import { CssDocLanguageService } from "../../src/service.ts";
import { attributeFamilyHover, authorCommentHover } from "../../src/service/hover.ts";

test("annotation hover selects the reference at the cursor and ignores missing annotations", () => {
  const text = `/** @component card
 * @annotation 1 - First.
 * @ref 1. @ref 2.
 */`;

  const hover = (offset: number) =>
    authorCommentHover(text, offset, undefined, "css", undefined, "markdown");

  expect(hover(text.indexOf("@ref 1") + 2)?.contents).toContain("First.");
  expect(hover(text.indexOf("@ref 2") + 2)).toBeUndefined();
  expect(hover(text.indexOf("@annotation"))).toBeUndefined();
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

test("custom block hover uses the configured declaration in CSS but not host text", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      description: "Priority of the component.",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
  );
  const index = createIndex("", { configuration });
  const service = new CssDocLanguageService(index);
  service.setScopes([
    {
      dir: "",
      index,
      configuration,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      ruleOptions: undefined,
    },
  ]);
  const text = "/** @priority true */";
  const position = { line: 0, character: text.indexOf("@priority") + 2 };

  expect(service.hover(text, position, "a.css", "css")?.contents).toContain("Type: boolean");
  expect(service.hover(text, position, "a.css", "css")?.contents).toContain(
    "Priority of the component&#46;",
  );
  expect(service.hover(text, position, "a.ts", "typescript")).toBeUndefined();
});

test("qualified pseudo hover shows the CSS surface and its own description", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Background.
 * @pseudo body::after - Missing.
 */
.card {}
.card__body::before {}`;
  const service = new CssDocLanguageService(createIndex(""));
  const hover = service.hover(text, { line: 2, character: 15 }, "card.css", "css");

  expect(hover?.contents).toContain(".card__body::before");
  expect(hover?.contents).toContain("decoration");
  expect(hover?.contents).toContain("Background");
  expect(service.hover(text, { line: 3, character: 15 }, "card.css", "css")).toBeUndefined();
});

test("qualified state hover shows its CSS surface and description", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Body disabled.
 * @cssstate body:checked - Missing.
 */
.card {}
.card__body:disabled {}`;
  const service = new CssDocLanguageService(createIndex(""));
  const hover = service.hover(text, { line: 2, character: 16 }, "card.css", "css");

  expect(hover?.contents).toContain(".card__body:disabled");
  expect(hover?.contents).toContain("Body disabled");
  expect(service.hover(text, { line: 3, character: 16 }, "card.css", "css")).toBeUndefined();
});

test("qualified modifier hover shows the owning part and its description", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--compact - Compact body.
 */
.card {}
.card__body {}
.card__body--compact {}`;
  const service = new CssDocLanguageService(createIndex(""));
  const hover = service.hover(text, { line: 2, character: 16 }, "card.css", "css");

  expect(hover?.contents).toContain("body");
  expect(hover?.contents).toContain("card__body--compact");
  expect(hover?.contents).toContain("Compact body");
});

test("qualified modifier hover includes its replacement and targeted guidance", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--old {@deprecated} {@replacement .card__body--new} - Old.
 * @remarks deprecation {@for body.card__body--old} - Use the new variant.
 */
.card {}
.card__body {}
.card__body--old {}
.card__body--new {}`;
  const service = new CssDocLanguageService(createIndex(""));
  const hover = service.hover(text, { line: 2, character: 20 }, "card.css", "css");

  expect(hover?.contents).toContain("**Deprecated**");
  expect(hover?.contents).toContain("`.card__body--new`");
  expect(hover?.contents).toContain("Use the new variant.");
});
