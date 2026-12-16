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
