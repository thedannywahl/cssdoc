import type { PROPERTIES_AND_VALUES } from "../definitions/properties-and-values.ts";
import type { RuleFixtures } from "../types.ts";

/** A slider whose `--track` registration requires a length. */
const SLIDER = `/** @component slider - A slider.
 * @property --track - The rail width.
 */
@property --track {
  syntax: "<length>";
  inherits: false;
  initial-value: 4px;
}`;

/** A slider whose documented property sits in the `acme` namespace. */
const ACME_SLIDER = `/** @component slider - A slider.
 * @property --acme-track - The rail width.
 */
@property --acme-track {
  syntax: "<length>";
  inherits: false;
  initial-value: 4px;
}`;

/** Pass and fail examples for properties-and-values rules. */
export const PROPERTY_AND_VALUE_FIXTURES: Partial<
  Record<keyof typeof PROPERTIES_AND_VALUES, RuleFixtures>
> = {
  "invalid-default-value": {
    passes: [{ css: `${SLIDER}\n.slider {}` }],
    fails: [
      {
        css: `/** @component slider - A slider.
 * @property --track - The rail width.
 */
@property --track {
  syntax: "<length>";
  inherits: false;
  initial-value: red;
}
.slider {}`,
        reason: "`red` isn't a `<length>`.",
        expect: { count: 1 },
      },
    ],
  },
  "invalid-fallback-value": {
    passes: [{ css: `${SLIDER}\n.slider { width: var(--track, 2em); }` }],
    fails: [
      {
        css: `${SLIDER}\n.slider { height: var(--track, green); }`,
        reason: "The fallback `green` isn't a `<length>`.",
        expect: { count: 1 },
      },
    ],
  },
  "invalid-property-value": {
    passes: [
      {
        css: `${SLIDER}\n.slider { --track: 8px; --track: var(--other); --track: inherit; }`,
        note: "`var()` substitutions and CSS-wide keywords aren't checked against the syntax.",
      },
    ],
    fails: [
      {
        css: `${SLIDER}\n.slider { --track: blue; }`,
        reason: "`blue` isn't a `<length>`.",
        expect: { count: 1 },
      },
    ],
  },
  "readonly-redefinition": {
    passes: [
      {
        css: "/** @component card - Card.\n * @readonly\n */\n.card { color: red; }\n.card { color: red; }",
      },
    ],
    fails: [
      {
        css: "/** @component card - Card.\n * @readonly\n */\n.card { color: red; }\n.card { color: blue; }",
        reason: "The `@readonly` record sets `color` to two different values.",
      },
    ],
  },
  "sealed-reset-value": {
    passes: [
      {
        css: "/** @component card - Card.\n * @sealed\n */\n.card { margin: inherit; }",
        config: { ruleOptions: { values: { allowInherit: true } } },
        note: "`allowInherit` permits `inherit` in sealed records.",
      },
    ],
    fails: [
      {
        css: "/** @component card - Card.\n * @sealed\n */\n.card { padding: unset; }",
        reason: "A `@sealed` record can't reset `padding` with `unset`.",
      },
      {
        css: "/** @component card - Card.\n * @frozen\n */\n.card { display: revert-layer; }",
        reason: "`@frozen` implies sealed, so `revert-layer` isn't allowed.",
      },
    ],
  },
  "unknown-custom-property": {
    passes: [
      {
        css: `${ACME_SLIDER}\n.slider { width: var(--acme-track); margin: var(--vendor-gap); }`,
        config: { ruleOptions: { propertyNamespaces: ["acme"] } },
        note: "`--vendor-gap` is outside the `acme` namespace, so it isn't checked.",
      },
    ],
    fails: [
      {
        css: `${ACME_SLIDER}\n.slider { width: var(--acme-missing); }`,
        config: { ruleOptions: { propertyNamespaces: ["acme"] } },
        reason: "`--acme-missing` is in the project's `acme` namespace but isn't documented.",
      },
    ],
  },
  "conflicting-token-description": {
    passes: [
      {
        css: `/** @component example - Component.
 * @token --other - Shared description.
 * @token --other - Shared description.
 */
.example { background: var(--other); }`,
        note: "Repeating the same description isn't a conflict.",
      },
    ],
    fails: [
      {
        css: `/** @component example - Component.
 * @token --color - First description.
 * @token --color - Later description.
 */
.example { color: var(--color); }`,
        reason: "The second `@token --color` disagrees with the first.",
        expect: { count: 1, tag: "token" },
      },
    ],
  },
  "property-descriptor-conflict": {
    passes: [
      {
        css: `/** @component example - Component.
 * @property --value {@syntax '<length>'} {@inherits false} {@initial 4px} - A value.
 */
.example {}
@property --value { syntax: "<length>"; inherits: false; initial-value: 4px; }`,
      },
    ],
    fails: [
      {
        css: `/** @component example - Component.
 * @property --syntax {@syntax "<length>"} - A value with a syntax descriptor.
 */
.example {}
@property --syntax { syntax: "<color>"; }`,
        reason: "The authored `{@syntax}` says `<length>`, but the CSS registers `<color>`.",
        expect: { tag: "property" },
      },
      {
        css: `/** @component example - Component.
 * @property --different {@initial 0} - Different unit.
 */
.example {}
@property --different { syntax: "*"; inherits: false; initial-value: 0px; }`,
        reason: "`0` and `0px` aren't the same CSS tokens.",
        expect: { count: 1 },
      },
    ],
  },
};
