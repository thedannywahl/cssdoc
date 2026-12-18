import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import { projectPublicEntry } from "../src/examples.ts";
import { parseCssDocs, parseDocComment } from "../src/index.ts";
import { mergeInheritedEntry } from "../src/inheritance.ts";
import { resolvePartStateSubject } from "../src/part-state-identity.ts";

test("parses qualified state subjects without changing root subjects", () => {
  const parsed = parseDocComment(`/** @component card
 * @cssstate :disabled - Root.
 * @cssstate body:focus - Focus.
 * @cssstate .card__body.is-open - Open.
 * @cssstate body[aria-expanded="true"] - Expanded.
 * @cssstate body:state(active) - Active.
 */`);

  expect([...parsed.cssStates.keys()]).toEqual([":disabled"]);
  expect(parsed.partStates).toMatchObject([
    { owner: "body", state: ":focus", description: "Focus." },
    { owner: ".card__body", state: ".is-open", description: "Open." },
    { owner: "body", state: '[aria-expanded="true"]', description: "Expanded." },
    { owner: "body", state: ":state(active)", description: "Active." },
  ]);
});

test("state resolution rejects invalid selectors and absent state collections", () => {
  const parts = [{ name: "body" }];

  expect(resolvePartStateSubject(parts, "body", ":disabled").status).toBe("missing");
  expect(resolvePartStateSubject(parts, "body", "[").status).toBe("invalid-subject");
});

test("discovers states only on the owning compound and attaches qualified prose", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:focus - Focused body.
 * @cssstate body.is-open - Open body.
 * @cssstate body[aria-expanded="true"] - Expanded body.
 * @cssstate body:state(active) - Active body.
 * @cssstate body:disabled - Missing.
 */
.card {}
.card__body {}
.card__body:focus {}
.card__body.is-open {}
.card__body[aria-expanded="true"] {}
.card__body:state(active) {}
.card__body .child:disabled {}
.card__body::before:checked {}
.card__body:has(.child:checked) {}`,
    {
      modifierConvention: {
        structure: "chained",
        separator: "",
        statePrefixes: ["is-"],
        statePseudoClasses: ["focus", "disabled", "checked"],
      },
    },
  );
  const body = entry.parts.find((part) => part.name === "body");

  expect(body?.states).toEqual([
    { name: "active", kind: "custom", description: "Active body." },
    {
      name: "aria-expanded=true",
      kind: "attribute",
      selector: '[aria-expanded="true"]',
      description: "Expanded body.",
    },
    { name: "focus", kind: "pseudo-class", description: "Focused body." },
    { name: "is-open", kind: "class", description: "Open body." },
  ]);
  expect(entry.states).toEqual([]);
});

test("keeps every state kind separate on the root and multiple parts", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .card__body {@as body} - Body.
 * @part .card__footer {@as footer} - Footer.
 * @cssstate :disabled - Root disabled.
 * @cssstate .is-open - Root open.
 * @cssstate [aria-expanded="true"] - Root expanded.
 * @cssstate :state(active) - Root active.
 * @cssstate body:disabled - Body disabled.
 * @cssstate body.is-open - Body open.
 * @cssstate body[aria-expanded="true"] - Body expanded.
 * @cssstate body:state(active) - Body active.
 * @cssstate footer:disabled - Footer disabled.
 * @cssstate footer.is-open - Footer open.
 * @cssstate footer[aria-expanded="true"] - Footer expanded.
 * @cssstate footer:state(active) - Footer active.
 */
.card:disabled, .card__body:disabled, .card__footer:disabled {}
.card.is-open, .card__body.is-open, .card__footer.is-open {}
.card[aria-expanded="true"], .card__body[aria-expanded="true"], .card__footer[aria-expanded="true"] {}
.card:state(active), .card__body:state(active), .card__footer:state(active) {}`,
    {
      modifierConvention: {
        structure: "chained",
        separator: "",
        statePrefixes: ["is-"],
        statePseudoClasses: ["disabled"],
      },
    },
  );
  const states = (owner: string) => [
    { name: "active", kind: "custom", description: `${owner} active.` },
    {
      name: "aria-expanded=true",
      kind: "attribute",
      selector: '[aria-expanded="true"]',
      description: `${owner} expanded.`,
    },
    { name: "disabled", kind: "pseudo-class", description: `${owner} disabled.` },
    { name: "is-open", kind: "class", description: `${owner} open.` },
  ];

  expect(entry.states).toMatchObject(states("Root"));
  expect(entry.parts.find((part) => part.name === "body")?.states).toMatchObject(states("Body"));
  expect(entry.parts.find((part) => part.name === "footer")?.states).toMatchObject(
    states("Footer"),
  );
});

test("collects part states through nested selectors and scope without inventing state prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:checked - Missing.
 */
.card {}
.card__body {
  &:disabled, &[aria-expanded="true"] {}
}
@scope (.card__body) { &:state(active) {} }`);
  const body = entry.parts.find((part) => part.name === "body");

  expect(body?.states).toEqual([
    { name: "active", kind: "custom" },
    { name: "aria-expanded=true", kind: "attribute", selector: '[aria-expanded="true"]' },
    { name: "disabled", kind: "pseudo-class" },
  ]);
});

test("recognizes explicitly documented optional states only on the matching part", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @part .card__footer {@as footer} - Footer.
 * @cssstate .card__body:optional - Optional body.
 * @cssstate footer:disabled - Disabled footer.
 */
.card {}
.card__body:optional {}
.card__footer:optional {}`);

  expect(entry.parts.find((part) => part.name === "body")?.states).toEqual([
    { name: "optional", kind: "pseudo-class", description: "Optional body." },
  ]);
  expect(entry.parts.find((part) => part.name === "footer")?.states ?? []).toEqual([]);
});

test("a different state annotation does not make an optional state explicit", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Disabled body.
 */
.card {}
.card__body:optional {}`);

  expect(entry.parts.find((part) => part.name === "body")?.states ?? []).toEqual([]);
});

test("discovers escaped custom states by CSS identifier identity", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:state(active) - Active.
 */
.card {}
.card__body:state(\\61 ctive) {}
.card__body:state(active extra) {}`);

  expect(entry.parts[0].states).toEqual([
    {
      name: "active",
      kind: "custom",
      selector: String.raw`:state(\61 ctive)`,
      description: "Active.",
    },
  ]);
});

test.each([":host(.icon)", "#icon", '[data-slot="icon"]'])(
  "keeps pseudo-elements and states on the %s part",
  (selector) => {
    const [entry] = parseCssDocs(`/** @component card
 * @part ${selector} {@as icon} - Icon.
 * @pseudo icon::before - Decoration.
 * @cssstate icon:disabled - Disabled.
 */
.card {}
${selector}::before {}
${selector}:disabled {}`);

    expect(entry.parts.find((part) => part.name === "icon")).toMatchObject({
      selector,
      pseudoElements: [{ name: "before", description: "Decoration." }],
      states: [{ name: "disabled", kind: "pseudo-class", description: "Disabled." }],
    });
    expect(entry.pseudoElements).toEqual([]);
    expect(entry.states).toEqual([]);
  },
);

test("inherits part-state prose by CSS identity and redacts private descriptions", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @cssstate body:disabled {@private} - Internal state.
 */ .base {}
 /** @component child */ .child {}`);
  base.parts = [
    {
      name: "body",
      selector: ".shared",
      states: [{ name: "disabled", kind: "pseudo-class", description: "Internal state." }],
    },
  ];
  child.parts = [
    {
      name: "content",
      selector: ".shared",
      states: [
        { name: "disabled", kind: "pseudo-class" },
        { name: "checked", kind: "pseudo-class" },
      ],
    },
  ];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(inherited.parts[0].states?.[0]).toMatchObject({
    description: "Internal state.",
    inheritedDescription: { private: true },
  });

  expect(inherited.parts[0].states?.[1].description).toBeUndefined();
  expect(projectPublicEntry(base).parts[0].states?.[0].description).toBeUndefined();
  expect(projectPublicEntry(inherited).parts[0].states?.[0].description).toBeUndefined();
});

test("does not expose inherited part-state prose when a private root state has the same text", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @cssstate :disabled {@private} - Internal.
 * @cssstate body:disabled - Internal.
 */ .base {}
 /** @component child */ .child {}`);
  base.parts = [
    {
      name: "body",
      states: [{ name: "disabled", kind: "pseudo-class", description: "Internal." }],
    },
  ];
  child.parts = [{ name: "body", states: [{ name: "disabled", kind: "pseudo-class" }] }];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(projectPublicEntry(inherited).parts[0].states?.[0].description).toBeUndefined();
});
