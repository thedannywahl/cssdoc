import type { SELECTORS_AND_CLASS_USAGE } from "../definitions/selectors-and-class-usage.ts";
import type { RuleFixtures } from "../types.ts";

/** A BEM card with one documented modifier, a part, and a state. */
const CARD = `/** @component card - A surface.
 * @modifier card--featured - A promoted card.
 * @part .card__title - The heading.
 */
.card { color: red; }
.card--featured { color: blue; }
.card__title {}
.card.is-open {}`;

/** BEM with an `is-` state prefix, so the consumer scan can tell states from modifiers. */
const CARD_CONFIG = {
  modifierConvention: {
    structure: "suffix",
    separator: "--",
    elementSeparator: "__",
    statePrefixes: ["is-"],
  },
};

/** An rscss button with a deprecated modifier. */
const BUTTON = `/** @component button - The primary action control.
 * @modifier -color-secondary - A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 */
.button {}
.button.-color-secondary {}
.button.-variant-old {}`;

/** Pass and fail examples for selectors-and-class-usage rules. */
export const SELECTOR_AND_CLASS_USAGE_FIXTURES: Partial<
  Record<keyof typeof SELECTORS_AND_CLASS_USAGE, RuleFixtures>
> = {
  "undocumented-template-selector": {
    passes: [
      {
        language: "javascript",
        css: `/** @component button - Button. */
const Button = styled.button\`color: red;\`;
const Card = styled.div\`\${Button}:hover .card {}\`;`,
      },
    ],
    fails: [
      {
        language: "javascript",
        css: `const Button = styled.button\`color: red;\`;
const Card = styled.div\`\${Button}:hover .card {}\`;`,
        reason: "The local component used as a selector has no documentation record.",
      },
    ],
  },
  "component-name-case": {
    passes: [
      {
        css: "/** @component card - Card. */\n.card {}",
        config: { naming: { component: "lowercase" } },
      },
    ],
    fails: [
      {
        css: "/** @component Card - Card. */\n.Card {}",
        config: { naming: { component: "lowercase" } },
        reason: "`Card` doesn't match the configured `lowercase` name case.",
      },
    ],
  },
  "part-name-case": {
    passes: [
      {
        css: "/** @component Card - Card.\n * @part .Card-title - The heading.\n */\n.Card {}\n.Card-title {}",
        config: { naming: { part: "^Card-[a-z]+$" } },
      },
    ],
    fails: [
      {
        css: "/** @component Card - Card.\n * @part .Card-Title - The heading.\n */\n.Card {}\n.Card-Title {}",
        config: { naming: { part: "^Card-[a-z]+$" } },
        reason: "`Card-Title` doesn't match the configured part pattern.",
      },
    ],
  },
  "conflicting-global-modifier": {
    passes: [
      {
        css: `/** @component button - Button.
 * @modifier -color-secondary - A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/** @utility theme - Theme overrides.
 * @global
 * @modifier -color-inverse - Inverted colors.
 */
.theme {}
.theme.-color-inverse {}`,
        config: { modifierConvention: "rscss" },
      },
    ],
    fails: [
      {
        css: `/** @component button - Button.
 * @modifier -color-secondary - A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/** @utility theme - Theme overrides.
 * @global
 * @modifier -color-secondary - Themed override.
 */
.theme {}
.theme.-color-secondary {}`,
        config: { modifierConvention: "rscss" },
        reason: "The component and a `@global` record both define `-color-secondary`.",
        expect: { count: 1 },
      },
    ],
  },
  "deprecated-modifier": {
    passes: [
      {
        css: BUTTON,
        config: { modifierConvention: "rscss" },
        consumer: {
          language: "html",
          source: '<button class="button -color-secondary">Save</button>',
        },
      },
    ],
    fails: [
      {
        css: BUTTON,
        config: { modifierConvention: "rscss" },
        consumer: { language: "html", source: '<button class="button -variant-old">Save</button>' },
        reason: "`-variant-old` is deprecated in favor of `-color-secondary`.",
      },
    ],
  },
  "disallowed-element": {
    passes: [
      {
        css: "/** @component button - A primary action.\n * @element button\n */\n.button {}",
        consumer: { language: "html", source: '<button class="button">Save</button>' },
      },
    ],
    fails: [
      {
        css: "/** @component button - A primary action.\n * @element button\n */\n.button {}",
        consumer: { language: "html", source: '<div class="button">Save</div>' },
        reason: "The component allows only `button` elements.",
      },
    ],
  },
  "unknown-modifier": {
    passes: [
      {
        css: CARD,
        consumer: { language: "html", source: '<div class="card card--featured">x</div>' },
      },
    ],
    fails: [
      {
        css: CARD,
        consumer: { language: "html", source: '<div class="card card--bogus">x</div>' },
        reason: "`card--bogus` isn't a documented modifier of `card`.",
      },
      {
        css: BUTTON,
        config: { modifierConvention: "rscss" },
        consumer: {
          language: "jsx",
          source: 'export const Danger = () => <button className="button -color-danger" />;',
        },
        reason: "`-color-danger` isn't a documented modifier of `button`.",
      },
    ],
  },
  "unknown-part": {
    passes: [
      {
        css: CARD,
        config: CARD_CONFIG,
        consumer: {
          language: "html",
          source: '<div class="card"><h2 class="card card__title"></h2></div>',
        },
      },
    ],
    fails: [
      {
        css: CARD,
        config: CARD_CONFIG,
        consumer: { language: "html", source: '<h2 class="card card__bogus"></h2>' },
        reason: "`card__bogus` isn't a documented part of `card`.",
      },
    ],
  },
  "unknown-state": {
    passes: [
      {
        css: CARD,
        config: CARD_CONFIG,
        consumer: { language: "vue", source: '<template><div class="card is-open" /></template>' },
      },
    ],
    fails: [
      {
        css: CARD,
        config: CARD_CONFIG,
        consumer: {
          language: "vue",
          source: '<template><div class="card is-frobbed" /></template>',
        },
        reason: "`is-frobbed` isn't a documented state of `card`.",
      },
    ],
  },
  "ambiguous-surface": {
    passes: [
      {
        css: `/** @component card - Card.
 * @media (min-width: 40rem) - Wide layout.
 */
@media (min-width: 40rem) { .card { color: red; } }`,
      },
    ],
    fails: [
      {
        css: `/** @component card - Card.
 * @scope (.card) - Card scope.
 */
@scope (.card) { .card {} }
@scope ( .card ) { .card { color: red; } }`,
        reason: "Two scope blocks match the same subject, so the tag can't pick one.",
      },
    ],
  },
  "invalid-surface-subject": {
    passes: [
      {
        css: "/** @component card - Card.\n * @property --card-gap - Gap.\n */\n.card { gap: var(--card-gap); }",
      },
    ],
    fails: [
      {
        css: "/** @component card - Card.\n * @property -- - Invalid property.\n */\n.card {}",
        reason: "`--` isn't a valid custom-property name.",
        expect: { tag: "property" },
      },
      {
        css: `/** @component card - Card.
 * @media ??? - Invalid media condition.
 */
@media (min-width:40rem) { .card {} }`,
        reason: "`???` isn't a media condition.",
        expect: { tag: "media" },
      },
    ],
  },
  "modifier-guidance-mismatch": {
    passes: [
      {
        css: `/** @component card - Component.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
.card--old {}`,
      },
    ],
    fails: [
      {
        css: `/** @component card - Component.
 * @modifier card--old - Old variant.
 * @remarks alias {@for .card--old} - Prefer the canonical variant.
 */
.card {}
.card--old {}`,
        reason: "Alias guidance targets a modifier that isn't an alias.",
      },
    ],
  },
  "surface-not-found": {
    passes: [
      {
        css: `/** @component card - Card.
 * @media (min-width: 40rem) - Wide layout.
 */
@media (min-width:40rem) { .card {} }`,
      },
    ],
    fails: [
      {
        css: `/** @component card - Card.
 * @media (max-width: 20rem) - Narrow layout.
 */
@media (min-width:40rem) { .card {} }`,
        reason: "No `@media (max-width: 20rem)` block styles the card.",
        expect: { tag: "media" },
      },
      {
        css: `/** @component card - Card.
 * @modifier -missing - Not in the CSS.
 */
.card {}`,
        config: { modifierConvention: "rscss" },
        reason: "The CSS never defines `-missing` on `.card`.",
        expect: { tag: "modifier" },
      },
    ],
  },
};
