import type { RuleFixtures } from "../types.ts";

/** Builds a component fixture containing one authored tag. */
const component = (tag: string): string =>
  `/** @component example - An example.\n * ${tag}\n */\n.example {}`;
/** Builds a fixture with a property registration using the given syntax. */
const registration = (syntax: string): string =>
  `/** @component example - An example. */\n.example {}\n@property --value { syntax: "${syntax}"; inherits: false; initial-value: 1px; }`;

/** Executable examples for rules backed by generated webref data. */
export const WEBREF_FIXTURES: Record<
  "unknown-element" | "obsolete-element" | "invalid-property-syntax",
  RuleFixtures
> = {
  "unknown-element": {
    passes: [{ css: component("@element button, svg, my-widget") }],
    fails: [
      {
        css: component("@element buton"),
        reason: "The name isn't a known element or a valid custom element name.",
        expect: { count: 1, tag: "element" },
      },
    ],
  },
  "obsolete-element": {
    passes: [{ css: component("@element button") }],
    fails: [
      {
        css: component("@element marquee"),
        reason: "The element is obsolete.",
        expect: { count: 1, tag: "element" },
      },
    ],
  },
  "invalid-property-syntax": {
    passes: [
      "<length>",
      "<length> | auto",
      "<color>#",
      "<transform-list>",
      "small | large",
      "*",
    ].map((syntax) => ({ css: registration(syntax) })),
    fails: [
      { syntax: "<colour>", reason: "The component name is unknown." },
      { syntax: "<length-percent>", reason: "The component name is unknown." },
      {
        syntax: "<transform-list>+",
        reason: "The transform-list component can't have a multiplier.",
      },
      { syntax: "<length> | *", reason: "The universal syntax must appear alone." },
      { syntax: "inherit", reason: "CSS-wide keywords aren't custom identifiers." },
      { syntax: "", reason: "The syntax string is empty." },
    ].map(({ syntax, reason }) => ({ css: registration(syntax), reason, expect: { count: 1 } })),
  },
};
