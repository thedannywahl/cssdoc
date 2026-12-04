import { expect, test } from "vite-plus/test";

import { parsePlainDocComment } from "../../src/grammar.ts";
import { splitModifierArg } from "../../src/grammar/headers.ts";
import { scanSelectorHeaderMetadata } from "../../src/inline.ts";
import { splitAstPartArg as splitPartArg } from "../../src/part-identity.ts";

test("selector headers retain malformed selectors and resolve valid compound prefixes", () => {
  const valid = parsePlainDocComment("/** @selector .card.active > .icon */");

  expect(valid.className).toBe(".card.active");
  expect(valid.selectorHasCombinator).toBe(true);

  const invalid = parsePlainDocComment("/** @selector .card[ */");

  expect(invalid.fullSelector).toBe(".card[");
  expect(invalid.selectorHasCombinator).toBeUndefined();
});

test("recognizes selector metadata only outside CSS strings and nested functions", () => {
  const header =
    '@part :is([data-label="{@as hidden}"], [data-other="x"]) {@as visible} {@private}';
  const metadata = scanSelectorHeaderMetadata(header);

  expect(metadata.map(({ tag }) => tag)).toEqual(["as", "private"]);
  expect(header.slice(metadata[0].nameEnd, metadata[0].end - 1).trim()).toBe("visible");
  expect(scanSelectorHeaderMetadata('@part [data-label="{@as hidden}"]')).toEqual([]);
});

test("reads documentation names without changing tag-shaped CSS string content", () => {
  const selector = '[data-label="{@as hidden}"]:is(.action, .submit)';

  expect(splitPartArg(`${selector} {@as label} - Action.`)).toEqual({
    selector,
    name: "label",
    description: "Action.",
  });
  expect(splitModifierArg(".card--busy {@as loading} - Busy.")).toEqual({
    selector: ".card--busy",
    name: "loading",
    description: "Busy.",
  });
  expect(splitPartArg(".item {@as invalid name} - Text.").name).toBe("item");
  expect(splitPartArg(".item - {@as literal} text.").description).toBe("{@as literal} text.");
});

test("keeps descendant type selectors instead of guessing positional aliases", () => {
  for (const selector of [".card span", ".a:is(.b, .c) label"]) {
    expect(splitPartArg(`${selector} - The label.`)).toEqual({
      selector,
      name: selector.endsWith("span") ? "span" : "label",
      description: "The label.",
    });
  }

  expect(splitPartArg(".card span {@as text} - The label.")).toEqual({
    selector: ".card span",
    name: "text",
    description: "The label.",
  });
});

test("parses modifier status markers and selector aliases", () => {
  const doc = parsePlainDocComment(`/**
 * @component card
 * @modifier .card--old {@deprecated} {@replacement .card--new} - Use new.
 * @modifier .card--alt {@alias .card--new} - Alternate.
 * @modifier .card--busy {@interaction} - Busy.
 * @modifier .card--global {@global} - Shared.
 * @modifier .card--nested - @affects child.expanded - Expands child.
 * @modifier .card--unknown - @affects free-form note
 * @part [data-slot="title"] {@as title} - Heading.
 */`);

  expect(doc.modifiers.get("card--old")).toMatchObject({
    deprecatedCanonical: "card--new",
    description: "Use new.",
  });
  expect(doc.modifiers.get("card--alt")).toMatchObject({
    aliasCanonical: "card--new",
    description: "Alternate.",
  });
  expect(doc.modifiers.get("card--busy")).toMatchObject({
    interaction: true,
    description: "Busy.",
  });
  expect(doc.modifiers.get("card--global")).toMatchObject({ global: true, description: "Shared." });
  expect(doc.modifiers.get("card--nested")?.description).toBe(
    "@affects child.expanded - Expands child.",
  );
  expect(doc.modifiers.get("card--unknown")).toEqual({ description: "@affects free-form note" });
  expect(doc.partSelectors.get("title")).toBe('[data-slot="title"]');
  expect(splitModifierArg('[data-size="big"] {@as size} - Large')).toMatchObject({
    name: "size",
    selector: '[data-size="big"]',
    description: "Large",
  });
  expect(splitPartArg(".card > button - Action")).toMatchObject({
    selector: ".card > button",
    name: "button",
  });
});

test("keeps functional modifier subjects intact and retains their prose", () => {
  expect(splitModifierArg(":is(.card--x, .card--y) - Either.")).toMatchObject({
    selector: ":is(.card--x, .card--y)",
    description: "Either.",
  });
});

test("keeps dividers inside CSS subjects and queries out of descriptions", () => {
  const selector = '[data-label="Save - changes"]:is(.action, .submit)';

  expect(splitPartArg(`${selector} - Action label.`)).toEqual({
    selector,
    name: "data-label",
    description: "Action label.",
  });

  const doc = parsePlainDocComment(`/**
 * @component card
 * @part ${selector} - Action label.
 * @supports (font-family: "A - B") - Custom font.
 * @container style(--status: "a - b") - Status container.
 */`);

  expect(doc.partSelectors.get("data-label")).toBe(selector);
  expect(doc.parts.get("data-label")).toBe("Action label.");
  expect(doc.conditions).toEqual([
    { type: "supports", query: '(font-family: "A - B")', description: "Custom font." },
    { type: "container", query: 'style(--status: "a - b")', description: "Status container." },
  ]);
});
