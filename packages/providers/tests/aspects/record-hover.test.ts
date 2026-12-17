import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { hoverForClass } from "../../src/index.ts";

test("record hover includes part pseudos with their owner, alias, and CSS selector", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Public decoration.
 */ .card {}
.card__body::before {}`);
  const compact = hoverForClass("card", "card", index, "compact")?.contents;
  const full = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(compact).toContain("1 pseudo-elements");
  expect(full).toContain("`.card__body::before` (part: `body`; as `decoration`)");
  expect(full).toContain("Public decoration.");
});

test("record hover counts and displays part states with their owner", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Body disabled.
 */ .card:disabled {}
.card__body:disabled {}`);
  const compact = hoverForClass("card", "card", index, "compact")?.contents;
  const full = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(compact).toContain("2 states");
  expect(full).toContain("`.card__body:disabled` (part: `body`)");
  expect(full).toContain("Body disabled.");
});

test("record hover counts part modifiers and shows their CSS selectors and owners", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@as condensed} - Compact body.
 */ .card {}
.card--wide {}
.card__body {}
.card__body--compact {}`);
  const compact = hoverForClass("card", "card", index, "compact")?.contents;
  const full = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(compact).toContain("2 modifiers");
  expect(full).toContain("`condensed` (`.card__body--compact`) (part: `body`)");
  expect(full).toContain("Compact body.");
});

test("record hovers render missing prose references as labels", () => {
  const index = createIndex("/** @component button - See {@link elsewhere}. */ .button {}");

  const hover = hoverForClass("button", "button", index)?.contents;

  expect(hover).toContain("See elsewhere.");
  expect(hover).not.toContain("{@link");
});

test("full record hover renders the available CSS facets", () => {
  const index = createIndex(`/** @component card - A card.
 * @csspart icon - Icon.
 * @pseudo ::before - Decoration.
 * @cssstate pending - Pending.
 * @slot action - Action.
 * @function --scale - Scale.
 * @keyframes fade - Fade.
 * @layer cards - Layer.
 * @media (hover: hover) - Hovering.
 * @remarks see - https://example.com
 * @remarks todo - Review.
 */
/* @todo Check inline work. */
.card:state(pending)::part(icon)::before {}
@function --scale(--value) { result: var(--value); }
@keyframes fade {}
@layer cards { @media (hover: hover) { .card {} } }
`);
  const hover = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    undefined,
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;

  expect(hover).toContain("Shadow parts");
  expect(hover).toContain("Pseudo-elements");
  expect(hover).toContain("States");
  expect(hover).toContain(":state(pending)");
  expect(hover).toContain("Functions");
  expect(hover).toContain("Slots");
  expect(hover).toContain("Animations");
  expect(hover).toContain("Layers");
  expect(hover).toContain("Conditions");
  expect(hover).toContain("See also");
  expect(hover).toContain("To do");
  expect(hover).toContain("Private, not published");
});

test("custom hover sections show requested empty fields and omit disabled content", () => {
  const index = createIndex(`/** @component card - A card.
 * @deprecated Use panel.
 * @example - Example content.
 */
.card {}
`);
  const hover = hoverForClass(
    "card",
    "card",
    index,
    "custom",
    { summary: "off", deprecated: "off", structure: "on", examples: "off", states: "on" },
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(hover).not.toContain("A card.");
  expect(hover).not.toContain("Use panel.");
  expect(hover).not.toContain("Example content.");
  expect(hover).toContain("**Structure**");
  expect(hover).toContain("**States**");
  expect(hover).toContain("_—_");

  const emptyIndex = createIndex("/** @component blank */\n.blank {}");
  const empty = hoverForClass(
    "blank",
    "blank",
    emptyIndex,
    "custom",
    { deprecated: "on", examples: "on", summary: "on" },
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(empty).toContain("**Deprecated**");
  expect(empty).toContain("**Example**");
  expect(empty).toContain("_—_");
});

test("compact and full hovers preserve internal release and deprecation details", () => {
  const index = createIndex(`/** @component card {@private} - Internal card.
 * @stage beta
 * @since 1.2.0
 * @deprecated Use panel.
 * @cssstate :disabled - Disabled.
 * @property --tone - Tone.
 */
.card:disabled {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
`);
  const compact = hoverForClass(
    "card",
    "card",
    index,
    "compact",
    undefined,
    undefined,
    undefined,
    "markdown",
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;

  expect(compact).toContain("beta");
  expect(compact).toContain("since 1.2.0");
  expect(compact).toContain("Internal card.");
  expect(compact).toContain("Use panel.");
  expect(compact).toContain("1 states");

  const full = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;

  expect(full).toContain("**Deprecated**");
  expect(full).toContain(":disabled");
  expect(full).toContain("`*`");
  expect(full).toContain("red");
});
