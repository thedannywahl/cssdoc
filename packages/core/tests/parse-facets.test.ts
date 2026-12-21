import { comment } from "postcss";
import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import { projectPublicEntry } from "../src/examples.ts";
import { isCssDocComment, parseCssDocs } from "../src/parse.ts";
import { scopeKey, supportsKey } from "../src/selectors.ts";

test("collects generated-root states and declarations without inventing a selector", () => {
  const css = `/** @component card */
color: var(--card-color);
&:disabled { color: var(--disabled-color); }
& > .label { &:checked { color: red; } }`;
  const [entry] = parseCssDocs(css, { generatedRootOffsets: [0] });

  expect(entry.className).toBeUndefined();
  expect(entry.states.map((state) => state.name)).toContain("disabled");
  expect(entry.states.map((state) => state.name)).not.toContain("checked");
  expect(entry.cssPropertiesConsumed.map((property) => property.name)).toEqual([
    "--card-color",
    "--disabled-color",
  ]);
  expect(entry.parts.map((part) => part.name)).toContain("label");
});

test("keeps explicitly authored selectors on generated-root evidence", () => {
  const css = "/** @component card\n * @selector .card\n */ .card {}";

  expect(parseCssDocs(css, { generatedRootOffsets: [0] })[0].className).toBe(".card");
});

test("functional selectors remain valid in scope and supports queries", () => {
  expect(scopeKey("(:is(.card, .panel))").status).toBe("valid");
  expect(supportsKey("selector(:is(.card, .panel))").status).toBe("valid");
});

test("root states and pseudo-elements exclude descendant subjects and relational arguments", () => {
  const [entry] = parseCssDocs(`/** @component alert
 * @cssstate :disabled - Child state must not become a root state.
 */
.alert {}
.alert button:disabled::before {}
.alert:has(button:checked) {}
.alert:required::after {}
.alert { &:enabled {} button { &:invalid {} } }
:is(.alert, .alert):read-only {}
@scope (.alert) { &:valid {} & > button:indeterminate {} }`);

  expect(entry.states.map(({ name }) => name)).toEqual([
    "enabled",
    "read-only",
    "required",
    "valid",
  ]);
  expect(entry.pseudoElements.map(({ name }) => name)).toEqual(["after"]);
});

test("a missing part pseudo annotation does not document a root pseudo or invent a part", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo missing::before - Missing part.
 */
.card::before {}`);

  expect(entry.parts).toEqual([]);
  expect(entry.pseudoElements).toEqual([{ name: "before", description: undefined }]);
});

test("discovers distinct root and part pseudo-elements and resolves aliases in either tag order", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo body::before {@as swatch} - Body decoration.
 * @part .card__body {@as body} - Body.
 * @pseudo .card__footer::before - Footer decoration.
 * @pseudo ::before - Root decoration.
 */
.card::before {}
.card__body::before, .card__footer::before {}
.card__footer::after {}
.card__body::not-a-native-pseudo {}
.card__body:has(.card__footer::marker) {}
.card__body .unrelated::selection {}`);

  expect(entry.pseudoElements).toEqual([{ name: "before", description: "Root decoration." }]);
  expect(entry.parts.find((part) => part.name === "body")?.pseudoElements).toEqual([
    { name: "swatch", selector: "::before", description: "Body decoration." },
  ]);
  expect(entry.parts.find((part) => part.name === "card__footer")?.pseudoElements).toEqual([
    { name: "after" },
    { name: "before", description: "Footer decoration." },
  ]);
});

test.each([
  {
    title:
      "matches escaped and attribute part identities without treating annotations as CSS evidence",
    css: `/** @component card
 * @part .card__body\\.wide {@as body} - Wide body.
 * @part [data-slot="label"] {@as label} - Label.
 * @pseudo body::before - Body decoration.
 * @pseudo [data-slot="label"]::after - Label decoration.
 * @pseudo label::marker - Missing marker.
 */
.card__body\\.wide::before {}
.card [data-slot="label"]::after {}`,
    parts: [
      { name: "body", pseudos: [{ name: "before", description: "Body decoration." }] },
      { name: "label", pseudos: [{ name: "after", description: "Label decoration." }] },
    ],
  },
  {
    title: "derives part-owned pseudos from a part's scope root",
    css: `/** @component card
 * @part .card__body {@as body}
 * @pseudo body::before - Body.
 * @part [data-slot="label"] {@as label}
 * @pseudo label::after - Label.
 */
.card {}
@scope (.card__body) {
  :scope::before {}
  &::after {}
}
@scope ([data-slot="label"]) {
  :scope::after {}
}`,
    parts: [
      { name: "body", pseudos: [{ name: "after" }, { name: "before", description: "Body." }] },
      { name: "label", pseudos: [{ name: "after", description: "Label." }] },
    ],
  },
])("$title", ({ css, parts }) => {
  const [entry] = parseCssDocs(css);

  for (const { name, pseudos } of parts) {
    expect(entry.parts.find((part) => part.name === name)?.pseudoElements).toEqual(pseudos);
  }
});

test("does not apply pseudo aliases that collide within one part", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo .card__body::before {@as decoration} - Before.
 * @pseudo .card__body::after {@as decoration} - After.
 */
.card__body::before, .card__body::after {}`);

  expect(entry.parts[0].pseudoElements).toEqual([{ name: "after" }, { name: "before" }]);
});

test("discovers part pseudos in nested rules, selector lists, and scopes", () => {
  const [entry] = parseCssDocs(`/** @component card */
.card {}
.card__body, .card__footer {
  &::before {}
  &:disabled { &::after {} }
  & > .other { &::selection {} }
}
@scope (.card) { .card__body::marker {} }`);

  for (const name of ["card__body", "card__footer"]) {
    const pseudoElements = entry.parts.find((part) => part.name === name)?.pseudoElements ?? [];

    expect(pseudoElements.map((pseudo) => pseudo.name)).toEqual(
      name === "card__body" ? ["after", "before", "marker"] : ["after", "before"],
    );
  }
});

test("collects part pseudos under generated root evidence", () => {
  const [entry] = parseCssDocs(
    `/** @component card */
& > .body { &::before {} }`,
    { generatedRootOffsets: [0] },
  );

  expect(entry.parts.find((part) => part.name === "body")?.pseudoElements).toEqual([
    { name: "before" },
  ]);
});

test("does not attribute a pseudo on a compound with multiple part owners", () => {
  const [entry] = parseCssDocs(`/** @component card */
.card__body.card__footer::before {}`);

  expect(entry.parts.every((part) => !part.pseudoElements?.length)).toBe(true);
});

test("discovers a pseudo from a BEM part modifier without creating a root pseudo", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo .card__body::before - Body decoration.
 */ .card {}
.card__body--compact::before {}`);

  expect(entry.pseudoElements).toEqual([]);
  expect(entry.parts.find((part) => part.name === "card__body")?.pseudoElements).toEqual([
    { name: "before", description: "Body decoration." },
  ]);
});

test("keeps private CSS-backed pseudo prose out of public projections", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body}
 * @pseudo body::before {@private} - Private decoration.
 */ .card {} .card__body::before {}`);

  expect(entry.prose?.some((body) => body.private && body.text === "Private decoration.")).toBe(
    true,
  );
  expect(JSON.stringify(projectPublicEntry(entry))).not.toContain("Private decoration.");
});

test("global prefixed utilities own standalone modifier classes, not descendant or unrelated classes", () => {
  const configuration = new CssDocConfiguration();
  configuration.setModifierConvention("rscss");
  const [entry, local] = parseCssDocs(
    `/**
 * @utility spacing
 * @global
 * @selector .--p-md
 * @modifier .--mb-sm - Small bottom margin.
 */
:where(*).--p-md.--p-md.--p-md {}
@media (min-width: 30em) { :where( * ).--mb-sm.--mb-sm.--mb-sm {} }
.unrelated {}
.parent .--nested {}
:where(.parent).--foreign {}
:where(*, .parent).--mixed {}
/** @utility local */
.local {}
.--local {}`,
    { configuration },
  );

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["--mb-sm", "--p-md"]);
  expect(entry.modifiers.find(({ name }) => name === "--mb-sm")?.description).toBe(
    "Small bottom margin.",
  );
  expect(local.modifiers).toEqual([]);
});

test("type roots retain states and shadow parts without adopting descendants or same-named classes", () => {
  const [entry] = parseCssDocs(`/** @component x-toggle
 * @selector x-toggle
 * @csspart label - Switch label.
 */
x-toggle {}
x-toggle:checked::part(label) {}
x-toggle button:disabled::before {}
.x-toggle:required {}
:where(x-toggle, x-toggle):enabled {}
x-toggle { &:valid {} button { &:invalid {} } }`);

  expect(entry.states.map(({ name }) => name)).toEqual(["checked", "enabled", "valid"]);
  expect(entry.shadowParts).toEqual([{ name: "label", description: "Switch label." }]);
  expect(entry.pseudoElements).toEqual([]);
});

test.each([false, true])(
  "distinct attribute parts retain selectors and aliases (reversed: %s)",
  (reverse) => {
    const declarations = [
      '@part [class$="-description"] - Description.',
      '@part [class$="-poll-question"] {@as poll-label} - Label.',
    ];
    const rules = ['.x [class$="-description"] {}', '.x [class$="-poll-question"] {}'];
    if (reverse) declarations.reverse();
    const [entry] = parseCssDocs(`/** @component x
 * ${declarations.join("\n * ")}
 */
${rules.join("\n")}`);

    expect(entry.parts).toEqual([
      { name: "class", selector: '[class$="-description"]', description: "Description." },
      { name: "poll-label", selector: '[class$="-poll-question"]', description: "Label." },
    ]);
  },
);

test("compound and descendant record selectors retain their own selected subject", () => {
  const [compound, descendant, suffix] = parseCssDocs(`/** @component selected
 * @selector .alert.selected
 */
.alert:disabled {}
.alert.selected:enabled {}
:is(.alert.selected, .alert.selected):valid {}
.alert.selected { &:required {} }
/** @component child
 * @selector .alert > button
 */
.alert:disabled {}
.alert > button:enabled::after {}
.elsewhere > button:invalid {}
/** @component button */
.button {}
.button--busy:read-only {}
.button--busy > span:checked {}`);

  expect(compound.states.map(({ name }) => name)).toEqual(["enabled", "required", "valid"]);
  expect(descendant.states.map(({ name }) => name)).toEqual(["enabled"]);
  expect(descendant.pseudoElements.map(({ name }) => name)).toEqual(["after"]);
  expect(suffix.states.map(({ name }) => name)).toEqual(["read-only"]);
});

test("collects nested record boundaries without mixing their CSS", () => {
  const entries = parseCssDocs(`/** @component before */ .before {}
@layer components {
  .before--layered {}
  /** @component card */ .prefix-card {}
  .prefix-card--large { color: var(--card-color); }
  @media (hover: hover) {
    /** @component menu */ .prefix-menu {}
    .prefix-menu--open {}
    @supports (display: grid) {
      /** @component panel */ .prefix-panel {}
      .prefix-panel--wide {}
    }
  }
}
 .prefix-panel--after {}
/** @component after */ .after {}`);

  expect(entries.map(({ name }) => name)).toEqual(["before", "card", "menu", "panel", "after"]);

  const [before, card, menu, panel, after] = entries;

  expect(entries.map(({ className }) => className)).toEqual([
    ".before",
    ".prefix-card",
    ".prefix-menu",
    ".prefix-panel",
    ".after",
  ]);
  expect(before.modifiers.map(({ name }) => name)).toEqual(["before--layered"]);
  expect(card.modifiers.map(({ name }) => name)).toEqual(["prefix-card--large"]);
  expect(card.cssPropertiesConsumed).toContainEqual({ name: "--card-color" });
  expect(menu.modifiers.map(({ name }) => name)).toEqual(["prefix-menu--open"]);
  expect(panel.modifiers.map(({ name }) => name)).toEqual([
    "prefix-panel--after",
    "prefix-panel--wide",
  ]);
  expect(after.modifiers).toEqual([]);
  expect(card.layers.map(({ name }) => name)).toContain("components");
  expect(menu.conditions).toContainEqual(expect.objectContaining({ type: "media" }));
  expect(panel.conditions).toContainEqual(expect.objectContaining({ type: "supports" }));
});

test("record end offsets prevent following embedded regions from contributing facts", () => {
  const first = "/** @component card */ .card {} .card--large {}";
  const css = `${first}\n.card--foreign { color: var(--foreign); }`;
  const [unbounded] = parseCssDocs(css);
  const [bounded] = parseCssDocs(css, { recordEndOffsets: [first.length] });

  expect(unbounded.modifiers.map(({ name }) => name)).toContain("card--foreign");
  expect(bounded.modifiers.map(({ name }) => name)).toEqual(["card--large"]);
  expect(bounded.cssPropertiesConsumed).toEqual([]);
  expect(() => parseCssDocs(css, { recordEndOffsets: [css.length + 1] })).toThrow(
    "Record end offsets",
  );
  expect(() => parseCssDocs(css, { recordEndOffsets: [first.length, first.length] })).toThrow(
    "Record end offsets",
  );
  expect(() => parseCssDocs(css, { recordEndOffsets: [first.indexOf("large")] })).toThrow(
    "crosses a record end offset",
  );
});

test("annotation privacy comes from header metadata, not prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation examples - Use \`{@private}\` sparingly.
 * @annotation focus - Focus detail.
 * @annotation 1 - A literal {@private} in prose.
 * @ref focus - Refer to \`{@private}\` here.
 * @ref 2. A literal {@private} in prose.
 * @annotation secret {@private} - Hidden detail.
 * @ref 3 {@private} - Hidden reference.
 */
.card {}`);

  expect(entry.annotations).toEqual(
    expect.arrayContaining([
      { ref: "examples", text: "Use `{@private}` sparingly." },
      { ref: "focus", text: "Refer to `{@private}` here." },
      { ref: 1, text: "A literal {@private} in prose." },
      { ref: 2, text: "A literal {@private} in prose." },
      { ref: "secret", text: "Hidden detail.", private: true },
      { ref: 3, text: "Hidden reference.", private: true },
    ]),
  );
  expect(entry.refs).toContainEqual({
    ref: "focus",
    text: "Refer to `{@private}` here.",
    attachment: "record",
  });

  expect(entry.refs).toContain(2);
});

test("annotation prose requires a divider", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation invalid This isn't separated.
 * @annotation secret {@private} Hidden without a divider.
 * @annotation valid — Separated prose.
 */
.card {}`);

  expect(entry.annotations).toEqual([{ ref: "valid", text: "Separated prose." }]);
});

test("applies composed modifier header metadata without consuming the description", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @modifier .button--busy {@interaction} {@global} - Toggled by JavaScript.
 * @modifier .button--old {@deprecated} {@replacement .button--new} - The legacy layout.
 * @modifier .button--subtle {@alias .button--new} - Alternative spelling.
 */
.button {}
.button--busy {}
.button--old {}
.button--subtle {}
.button--new {}`);

  expect(entry.modifiers.find((modifier) => modifier.name === "button--busy")).toMatchObject({
    interaction: true,
    global: true,
    description: "Toggled by JavaScript.",
  });
  expect(entry.modifiers.find((modifier) => modifier.name === "button--old")).toMatchObject({
    deprecated: { canonical: "button--new" },
    description: "The legacy layout.",
  });
  expect(entry.modifiers.find((modifier) => modifier.name === "button--subtle")).toMatchObject({
    alias: { canonical: "button--new" },
    description: "Alternative spelling.",
  });
});

test("keeps prose links separate from modifier relationships", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @modifier .button--old {@deprecated} - @alias {@link .button--new} is prose.
 */
.button {}
.button--old {}
.button--new {}`);

  expect(entry.modifiers.find((modifier) => modifier.name === "button--old")).toMatchObject({
    deprecated: {},
    description: "@alias {@link .button--new} is prose.",
  });
  expect(
    entry.modifiers.find((modifier) => modifier.name === "button--old")?.alias,
  ).toBeUndefined();
});

test("treats modifier flag names in prose as prose, not header metadata", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @modifier .button--busy - @interaction describes the event.
 * @modifier .button--wide - @global describes the context.
 */
.button {}
.button--busy {}
.button--wide {}`);

  const busy = entry.modifiers.find(({ name }) => name === "button--busy");
  const wide = entry.modifiers.find(({ name }) => name === "button--wide");

  expect(busy?.description).toBe("@interaction describes the event.");
  expect(busy?.interaction).toBeUndefined();
  expect(wide?.description).toBe("@global describes the context.");
  expect(wide?.global).toBeUndefined();
});

test("does not turn legacy-looking prose links into modifier relationships", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @modifier .button--old - @deprecated {@link .button--new} is prose.
 * @modifier .button--alt - @alias {@link .button--new} is prose.
 */
.button {}
.button--old {}
.button--alt {}
.button--new {}`);

  const old = entry.modifiers.find(({ name }) => name === "button--old");
  const alt = entry.modifiers.find(({ name }) => name === "button--alt");

  expect(old?.description).toBe("@deprecated {@link .button--new} is prose.");
  expect(old?.deprecated).toBeUndefined();
  expect(alt?.description).toBe("@alias {@link .button--new} is prose.");
  expect(alt?.alias).toBeUndefined();
});

test("keeps a CSS-derived replacement when header metadata conflicts", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @modifier .button--old {@deprecated} {@replacement .button--alternative} - Old.
 */
.button {}
.button--new {}
.button--alternative {}
/* @deprecated use .button--new */
.button--old {}`);

  expect(entry.modifiers.find((modifier) => modifier.name === "button--old")).toMatchObject({
    deprecated: {
      canonical: "button--new",
      canonicalSource: "css",
      authoredTarget: ".button--alternative",
      target: ".button--new",
      targetSpan: { start: { line: 7, column: 1 }, end: { line: 7, column: 34 } },
    },
    description: "Old.",
  });
});

test("keeps unresolved authored relationships out of CSS-backed modifier metadata", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @modifier .button--old {@deprecated} {@replacement .button--missing} - Old.
 * @modifier .button--alias {@alias .button--missing} - Alias.
 * @modifier .button--self {@alias .button--self} - Self.
 */
.button {}
.button--old {}
.button--alias {}
.button--self {}`);

  expect(entry.modifiers.find((modifier) => modifier.name === "button--old")?.deprecated).toEqual(
    {},
  );
  expect(
    entry.modifiers.find((modifier) => modifier.name === "button--alias")?.alias,
  ).toBeUndefined();
  expect(
    entry.modifiers.find((modifier) => modifier.name === "button--self")?.alias,
  ).toBeUndefined();
});

test("preserves attribute selector spelling for resolved aliases", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @modifier [data-variant="old"] {@alias [data-variant="quiet"]} - Old.
 */
.card {}
.card[data-variant="old"] {}
.card[data-variant="quiet"] {}`,
    {
      modifierConvention: { structure: "attribute", separator: "data-" },
    },
  );
  const alias = entry.modifiers.find(({ selector }) => selector === '[data-variant="old"]')?.alias;

  expect(alias).toMatchObject({ target: '[data-variant="quiet"]', canonicalSource: "authored" });
});

test("resolves element profiles without treating prose or metadata as element names", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @element button, a {@profile compact} - Compact controls.
 * @element !button {@profile compact} - Exclude buttons.
 * @element button - Default controls.
 * @element inputs {@profile forms}
 */
.button {}`);

  expect(entry.elements?.default.allowed).toEqual(["button"]);
  expect(entry.elements?.profiles.compact.allowed).toEqual(["a"]);
  expect(entry.elements?.profiles.compact.exclude).toEqual(["button"]);
  expect(entry.elements?.declarations).toEqual([
    { selection: "button, a", profile: "compact", description: "Compact controls." },
    { selection: "!button", profile: "compact", description: "Exclude buttons." },
    { selection: "button", description: "Default controls." },
    { selection: "inputs", profile: "forms" },
  ]);
  expect(
    entry.prose
      ?.filter((item) => item.tag === "element")
      .map(({ header, text }) => ({
        header,
        text,
      })),
  ).toEqual([
    { header: "@element button, a {@profile compact} ", text: "Compact controls." },
    { header: "@element !button {@profile compact} ", text: "Exclude buttons." },
    { header: "@element button ", text: "Default controls." },
  ]);
});

test("treats an object-prototype name as an element name rather than a group", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @element constructor
 */
.card {}`);

  expect(entry.elements?.default.allowed).toContain("constructor");
});

test("keeps unmatched modifier and part annotations out of CSS surfaces", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--missing {@interaction} - Script hook.
 * @modifier .button--old {@deprecated} - Old.
 * @part .missing - Missing.
 * @part [data-slot="label"] - Label.
 */
.button {}
.button [data-slot=label] {}`);

  expect(entry.modifiers).toEqual([]);
  expect(entry.parts).toContainEqual(
    expect.objectContaining({ name: "data-slot", selector: '[data-slot="label"]' }),
  );
  expect(entry.parts.some(({ name }) => name === "missing")).toBe(false);
  expect(entry.prose?.filter(({ tag }) => tag === "modifier")).toHaveLength(2);
});

test("attaches CSS-backed BEM part modifier prose to its owning part", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@interaction} - Compact body.
 * @modifier .card--dense - Dense card.
 * @modifier .card__missing--small - Missing part.
 */
.card {}
.card--dense {}
.card__body {}
.card__body--compact {}`);

  expect(entry.modifiers).toMatchObject([{ name: "card--dense", description: "Dense card." }]);
  expect(entry.modifiers).toHaveLength(1);
  expect(entry.parts).toMatchObject([
    {
      name: "body",
      modifiers: [{ name: "card__body--compact", description: "Compact body.", interaction: true }],
    },
  ]);
});

test.each([
  ["bare", ".compact", "compact"],
  ["rscss", ".-compact", "-compact"],
  [
    { structure: "attribute", separator: "data-" } as const,
    '[data-size="compact"]',
    'data-size="compact"',
  ],
] as const)(
  "discovers a CSS-backed part modifier with the %s convention",
  (modifierConvention, suffix, name) => {
    const [entry] = parseCssDocs(
      `/** @component card
 * @part .body {@as content} - Body.
 */ .card {}
.card .body {}
.card .body${suffix} {}
.card .body${suffix}:hover {}
.card .body .child${suffix} {}`,
      { modifierConvention },
    );
    const body = entry.parts.find((part) => part.name === "content");

    expect(body?.modifiers).toMatchObject([{ name }]);
    expect(body?.modifiers).toHaveLength(1);
    expect(entry.modifiers).toEqual([]);
  },
);

test("does not guess between independently evidenced parts in one compound", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body - Body.
 * @part .label - Label.
 */ .card {}
.card .body {}
.card .label {}
.card .body.label {}`,
    { modifierConvention: "bare" },
  );

  expect(entry.parts.flatMap((part) => part.modifiers ?? [])).toEqual([]);
});

test("discovers a modifier on an explicitly documented part without a standalone rule", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body {@as content} - Body.
 * @modifier .-compact - Compact.
 */ .card {}
.card .body.-compact {}`,
    { modifierConvention: "rscss" },
  );

  expect(entry.parts).toMatchObject([
    { name: "content", modifiers: [{ name: "-compact", description: "Compact." }] },
  ]);
  expect(entry.modifiers).toEqual([]);
});

test("attaches qualified modifier prose to the named owner without affecting siblings", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @modifier body.-compact {@as condensed} {@interaction} - Compact body.
 * @modifier .label.-compact - Compact label.
 * @affects modifier(body.-compact) -> card - Changes the card.
 * @part .body {@as body} - Body.
 * @part .label - Label.
 */ .card {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );

  expect(entry.parts.find((part) => part.name === "body")?.modifiers).toMatchObject([
    {
      name: "condensed",
      selector: ".-compact",
      description: "Compact body.",
      interaction: true,
      affects: [{ target: "card", description: "Changes the card." }],
    },
  ]);
  expect(entry.parts.find((part) => part.name === "label")?.modifiers).toMatchObject([
    { name: "-compact", description: "Compact label." },
  ]);
  expect(entry.parts.find((part) => part.name === "label")?.modifiers?.[0].affects).toBeUndefined();
  expect(entry.modifiers).toEqual([]);
});

test("attaches qualified attribute modifier prose without creating missing modifiers", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body {@as content} - Body.
 * @modifier content[data-size="compact"] - Compact.
 * @modifier content[data-size="missing"] - Missing.
 */ .card {}
.card .body[data-size="compact"] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );

  expect(entry.parts[0].modifiers).toMatchObject([
    { selector: '[data-size="compact"]', description: "Compact." },
  ]);
  expect(entry.parts[0].modifiers).toHaveLength(1);
});

test("resolves qualified modifier relationships without choosing a same-named sibling", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-old {@deprecated} {@replacement body.-new} - Old.
 * @modifier label.-old {@alias body.-new} - Alias.
 */ .card {}
.card .body.-old {}
.card .body.-new {}
.card .label.-old {}
.card .label.-new {}`,
    { modifierConvention: "rscss" },
  );
  const body = entry.parts.find((part) => part.name === "body");
  const label = entry.parts.find((part) => part.name === "label");

  expect(body?.modifiers?.find((modifier) => modifier.name === "-old")?.deprecated).toMatchObject({
    target: "body.-new",
    canonicalSource: "authored",
  });
  expect(label?.modifiers?.find((modifier) => modifier.name === "-old")?.alias).toMatchObject({
    target: "body.-new",
    canonicalSource: "authored",
  });
});

test("projects private qualified modifier prose by owner, not just modifier spelling", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-compact {@private} - Shared prose.
 * @modifier label.-compact - Shared prose.
 */ .card {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const body = entry.parts.find((part) => part.name === "body")!;
  const label = entry.parts.find((part) => part.name === "label")!;
  body.modifiers![0].description = "Shared prose.";

  const projected = projectPublicEntry(entry);

  expect(
    projected.parts.find((part) => part.name === "body")?.modifiers?.[0].description,
  ).toBeUndefined();
  expect(projected.parts.find((part) => part.name === "label")?.modifiers?.[0].description).toBe(
    "Shared prose.",
  );
  expect(label.modifiers?.[0].description).toBe("Shared prose.");
});

test("collects scoped and nested part modifiers without entering pseudo-element selectors", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body - Body.
 */ .card {}
@scope (.card) {
  :scope .body {
    &.-compact {}
    &::before.-invalid {}
    &:is(.-nested) {}
  }
}`,
    { modifierConvention: "rscss" },
  );

  expect(entry.parts.find((part) => part.name === "body")?.modifiers).toMatchObject([
    { name: "-compact" },
  ]);
  expect(entry.parts.find((part) => part.name === "body")?.modifiers).toHaveLength(1);
});

test("preserves the CSS selector when naming a part modifier", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card__body--compact {@as condensed} {@deprecated} - Use the default body.
 */
.card {}
.card__body {}
.card__body--compact {}`);

  expect(entry.modifiers).toEqual([]);
  expect(entry.parts[0].modifiers).toMatchObject([
    {
      name: "condensed",
      selector: ".card__body--compact",
      description: "Use the default body.",
      deprecated: {},
    },
  ]);
});

test("resolves authored relationships between CSS-backed part modifiers", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card__body--old {@as old-body} {@deprecated} {@replacement .card__body--new} - Old.
 * @modifier .card__body--alias {@alias .card__body--new} - Alias.
 * @modifier .card__body--broken {@alias .card__body--absent} - Broken.
 */
.card {}
.card__body {}
.card__body--old {}
.card__body--new {}
.card__body--alias {}
.card__body--broken {}`);

  const modifiers = entry.parts[0].modifiers ?? [];

  expect(modifiers.find(({ name }) => name === "old-body")?.deprecated).toMatchObject({
    canonical: "card__body--new",
    target: ".card__body--new",
    canonicalSource: "authored",
  });
  expect(modifiers.find(({ name }) => name === "card__body--alias")?.alias).toMatchObject({
    canonical: "card__body--new",
    target: ".card__body--new",
    canonicalSource: "authored",
  });
  expect(modifiers.find(({ name }) => name === "card__body--broken")?.alias).toBeUndefined();
  expect(entry.modifiers).toEqual([]);
});

test("does not apply attribute documentation to a different same-named class", () => {
  const [entry] = parseCssDocs(
    `/** @component menu - Menu.
 * @part [data-slot="title"] {@as data-slot} - Attribute description.
 * @modifier [data-mode="grid"] {@as menu--grid} - Attribute modifier.
 */
.menu {}
@scope (.menu) { :scope .data-slot {} }
.menu.menu--grid {}
.menu [data-slot="title"] {}
.menu[data-mode="grid"] {}`,
    { modifierConvention: "bem" },
  );

  expect(entry.parts.find(({ name }) => name === "data-slot")?.description).toBeUndefined();
  expect(entry.modifiers.find(({ name }) => name === "menu--grid")?.description).toBeUndefined();
});

test("names the same CSS-backed modifier and part with header metadata", () => {
  const [entry] = parseCssDocs(
    `/** @component button - Button.
 * @modifier .button--busy {@as loading} {@interaction} - Loading.
 * @part .button__icon {@as glyph} - Icon.
 */
.button {}
.button--busy {}
.button__icon {}`,
    { modifierConvention: "bem" },
  );

  expect(entry.modifiers).toHaveLength(1);
  expect(entry.modifiers[0]).toMatchObject({
    name: "loading",
    selector: ".button--busy",
    prop: "busy",
    description: "Loading.",
    interaction: true,
  });
  expect(entry.parts).toHaveLength(1);
  expect(entry.parts[0]).toMatchObject({
    name: "glyph",
    selector: ".button__icon",
    description: "Icon.",
  });
});

test("names wrapper structure nodes without changing their selectors", () => {
  const [entry] = parseCssDocs(`/** @component card - Card.
 * @wrapper [data-slot="body"] {@as content} - Body wrapper.
 * @structure
 * .card { [data-slot=body] {} }
 */
.card {}
.card [data-slot=body] {}`);

  expect(entry.structure?.[0].children[0]).toMatchObject({
    selector: "[data-slot=body]",
    name: "content",
    description: "Body wrapper.",
  });
});

test("keeps CSS surfaces intact when distinct modifiers or parts share a documentation name", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @modifier .button--waiting {@as loading} - Waiting.
 * @part .button__icon {@as glyph} - Icon.
 * @part .button__image {@as glyph} - Image.
 */
.button {}
.button--busy {}
.button--waiting {}
.button__icon {}
.button__image {}`);

  expect(entry.modifiers.map(({ name }) => name).sort()).toEqual([
    "button--busy",
    "button--waiting",
  ]);
  expect(entry.parts.map(({ name }) => name).sort()).toEqual(["button__icon", "button__image"]);
  expect(entry.modifiers.every(({ description }) => !description)).toBe(true);
  expect(entry.parts.every(({ description }) => !description)).toBe(true);
});

test("an unbacked competing name doesn't hide a CSS-backed annotation", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @modifier .button--absent {@as loading} - Missing.
 * @part .button__icon {@as glyph} - Icon.
 * @part .button__absent {@as glyph} - Missing.
 */
.button {}
.button--busy {}
.button__icon {}`);

  expect(entry.modifiers).toMatchObject([
    { name: "loading", selector: ".button--busy", description: "Busy." },
  ]);
  expect(entry.parts).toMatchObject([
    { name: "glyph", selector: ".button__icon", description: "Icon." },
  ]);
});

test("does not apply relationship metadata when a renamed modifier collides with a derived name", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--busy {@as button--waiting} {@alias .button--ready} - Busy.
 */
.button {}
.button--busy {}
.button--waiting {}
.button--ready {}`);
  const busy = entry.modifiers.find(({ name }) => name === "button--busy");

  expect(busy?.description).toBeUndefined();
  expect(busy?.alias).toBeUndefined();
});

test("coalesces repeated names for equivalent CSS selectors", () => {
  const [entry] = parseCssDocs(`/** @component card - Card.
 * @part [data-slot=icon] {@as glyph} - First.
 * @part [data-slot="icon"] {@as glyph} - Second.
 */
.card {}
.card [data-slot=icon] {}`);

  expect(entry.parts).toMatchObject([
    { name: "glyph", selector: '[data-slot="icon"]', description: "Second." },
  ]);
});

test("does not rename wrappers when different CSS-backed selectors share a name", () => {
  const [entry] = parseCssDocs(`/** @component card - Card.
 * @wrapper .body {@as content} - Body.
 * @wrapper .footer {@as content} - Footer.
 * @structure
 * .card { .body {} .footer {} }
 */
.card {}
.card .body {}
.card .footer {}`);
  const children = entry.structure?.[0].children ?? [];

  expect(children.map(({ selector }) => selector)).toEqual([".body", ".footer"]);
  expect(children.every(({ name, description }) => !name && !description)).toBe(true);
});

test("does not rename a wrapper to another structure node's derived name", () => {
  const [entry] = parseCssDocs(`/** @component card - Card.
 * @wrapper .body {@as footer} - Body.
 * @structure
 * .card { .body {} .footer {} }
 */
.card {}
.card .body {}
.card .footer {}`);
  const children = entry.structure?.[0].children ?? [];

  expect(children[0]).toMatchObject({ selector: ".body" });
  expect(children[0].name).toBeUndefined();
  expect(children[0].description).toBeUndefined();
});

test("keeps an element declaration with invalid profile metadata in the default", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @element a {@profile compact mode} - Invalid profile.
 */
.button {}`);

  expect(entry.elements?.default.allowed).toEqual(["a"]);
  expect(entry.elements?.profiles).toEqual({});
});

test("keeps an element declaration with unclosed profile metadata in the default", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @element a {@profile compact
 */
.button {}`);

  expect(entry.elements?.default.allowed).toEqual(["a"]);
  expect(entry.elements?.profiles).toEqual({});
});

test("uses the first profile when duplicate profile metadata is authored", () => {
  const [entry] = parseCssDocs(`/** @component button - A button.
 * @element button {@profile compact} {@profile wide} - Controls.
 */
.button {}`);

  expect(entry.elements?.profiles.compact.allowed).toEqual(["button"]);
  expect(entry.elements?.profiles.wide).toBeUndefined();
});

test("accepts CSS identifier spellings in profile and alias metadata", () => {
  const [entry] = parseCssDocs(String.raw`/** @component button - A button.
 * @element a {@profile -compact} - Compact.
 * @element button {@profile \63 ompact} - Escaped.
 * @part .icon {@as -icon} - Icon.
 */
.button {}
.button .icon {}`);

  expect(entry.elements?.profiles["-compact"].allowed).toEqual(["a"]);
  expect(entry.elements?.profiles[String.raw`\63 ompact`].allowed).toEqual(["button"]);
  expect(entry.parts.map(({ name }) => name)).toContain("-icon");
});

test("applies one authored description to each comma-separated layer", () => {
  const [entry] = parseCssDocs(`/** @component card - Card.
 * @layer theme.dark, theme.light - Themes.
 */
@layer theme.dark, theme.light;
.card {}`);

  expect(entry.layers.map(({ name, description }) => [name, description])).toEqual([
    ["theme.dark", "Themes."],
    ["theme.light", "Themes."],
  ]);
});

test("merges authored facets with declarations and selector-derived members", () => {
  const [entry] = parseCssDocs(`/**
 * @component card
 * @modifier .card--busy {@interaction} - Busy.
 * @modifier .card--old {@deprecated} {@replacement .card--new} - Use the new variant.
 * @part .card__title - Heading.
 * @csspart label - Label text.
 * @cssstate :disabled - Disabled.
 * @cssstate [aria-expanded="true"] - Expanded.
 * @property --gap {@syntax "<length>"} - Spacing.
 * @function --scale - Scale a value.
 * @keyframes fade - Fade in.
 * @layer cards - Card layer.
 * @media (hover: hover) - Hovering.
 */
@property --gap { syntax: "<length>"; inherits: false; initial-value: 4px; }
@function --scale(--value <length>) returns <length> { result: var(--value); }
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
@layer cards {
  .card { gap: var(--gap); }
  .card--busy {}
  .card--old {}
  .card--new {}
  .card__title {}
  .card:disabled[aria-expanded="true"]::part(label) {}
  @media (hover: hover) { .card {} }
  @container panel (width > 20px) { .card {} }
  @supports (display: grid) { .card {} }
}`);

  expect(entry.modifiers.find((m) => m.name === "card--busy")).toMatchObject({
    interaction: true,
    description: "Busy.",
  });
  expect(entry.modifiers.find((m) => m.name === "card--old")).toMatchObject({
    deprecated: { canonical: "card--new" },
    description: "Use the new variant.",
  });
  expect(entry.parts.find((p) => p.name === "card__title")?.description).toBe("Heading.");
  expect(entry.shadowParts).toContainEqual({ name: "label", description: "Label text." });
  expect(entry.states).toContainEqual({
    name: "disabled",
    kind: "pseudo-class",
    description: "Disabled.",
  });
  expect(entry.states).toContainEqual({
    name: "aria-expanded=true",
    kind: "attribute",
    selector: '[aria-expanded="true"]',
    description: "Expanded.",
  });
  expect(entry.cssPropertiesDeclared).toContainEqual({
    name: "--gap",
    syntax: "<length>",
    syntaxSource: "css",
    inherits: false,
    inheritsSource: "css",
    initialValue: "4px",
    initialValueSource: "css",
    description: "Spacing.",
  });
  expect(entry.functions).toContainEqual({
    name: "--scale",
    parameters: ["--value"],
    result: "<length>",
    description: "Scale a value.",
  });
  expect(entry.animations).toContainEqual({ name: "fade", description: "Fade in." });
  expect(entry.layers).toContainEqual({ name: "cards", description: "Card layer." });
  expect(entry.conditions).toContainEqual({
    type: "media",
    query: "(hover: hover)",
    description: "Hovering.",
  });
  expect(entry.conditions).toContainEqual({
    type: "container",
    containerName: "panel",
    query: "(width > 20px)",
  });
  expect(entry.conditions).toContainEqual({ type: "supports", query: "(display: grid)" });
});

test("merges functional custom-state descriptions with their AST-derived identity", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @cssstate :state(open) - Open.
 * @cssstate .is-busy - Busy.
 */
.button:state(open).is-busy {}`);

  expect(entry.states).toContainEqual({ name: "open", kind: "custom", description: "Open." });
  expect(entry.states).toContainEqual({ name: "is-busy", kind: "class", description: "Busy." });
});

test("explicit descendant roots accept ancestor qualifiers without owning unrelated paths", () => {
  const [entry] = parseCssDocs(`/** @component item
 * @selector .list > li
 * @pseudo ::marker - List marker.
 */
.list.-ordered > li::marker {}
.other > li::before {}
.list > li button::after {}`);

  expect(entry.pseudoElements).toEqual([{ name: "marker", description: "List marker." }]);
});

test("universal roots own implicit universal pseudo-element selectors", () => {
  const [entry] = parseCssDocs(`/** @component reset
 * @selector *
 * @pseudo ::selection - Highlighted text.
 */
::selection { color: red; }`);

  expect(entry.pseudoElements).toEqual([{ name: "selection", description: "Highlighted text." }]);
});

test("keeps authored-only members and resolves missing descriptor defaults", () => {
  const [entry] = parseCssDocs(
    `/**
   * @component menu
   * @modifier [data-mode="grid"] {@as grid} - Grid mode.
   * @modifier menu--busy {@interaction} - Busy.
   * @modifier menu--global {@global} - Shared.
   * @modifier menu--layout - @affects child.expanded - Expands.
   * @part #label {@as title} - Label.
   * @csspart icon - Icon.
   * @pseudo ::before - Decoration.
   * @cssstate pending - Pending.
   * @cssstate [aria-selected="true"] - Selected.
   * @property --tone - Tone.
   * @function --missing - Authored function.
   * @keyframes missing - Authored animation.
   * @layer absent - Authored layer.
   * @container (width > 5px) - Narrow.
   * @element any, !<script>
   * @element <a>, !<button> {@profile links}
   * @member item, panel
   * @member item {@restricted}
   */
  .menu { color: var(--tone); }
  @property --tone {}
  @function --dynamic(--size) { result: calc(var(--size) * 2); }
  @container (width > 5px) { .menu {} }
  .menu::part(icon) {}
  .menu::before {}
  `,
    { modifierConvention: "bem" },
  );

  expect(entry.modifiers).toEqual([]);
  expect(entry.parts).toEqual([]);
  expect(entry.shadowParts).toContainEqual({ name: "icon", description: "Icon." });
  expect(entry.pseudoElements).toContainEqual({ name: "before", description: "Decoration." });
  expect(entry.states).toContainEqual({ name: "pending", kind: "custom", description: "Pending." });
  expect(entry.cssPropertiesDeclared).toContainEqual({
    name: "--tone",
    syntax: undefined,
    inherits: undefined,
    description: "Tone.",
  });
  expect(entry.functions).toContainEqual({
    name: "--dynamic",
    parameters: ["--size"],
    result: "calc(var(--size) * 2)",
  });
  expect(entry.functions).not.toContainEqual({
    name: "--missing",
    parameters: [],
    description: "Authored function.",
  });
  expect(entry.animations).toEqual([]);
  expect(entry.layers).toEqual([]);
  expect(entry.elements?.default.any).toBe(true);
  expect(entry.elements?.default.exclude).toContain("script");
  expect(entry.elements?.profiles.links.allowed).toContain("a");
  expect(entry.memberDeclarations).toContainEqual({ name: "item", private: true });
  expect(entry.conditions).toContainEqual({
    type: "container",
    query: "(width > 5px)",
    description: "Narrow.",
  });
});

test.each([
  {
    name: "CSS property descriptors take precedence over conflicting authored descriptors",
    css: `/** @component token - Token.
 * @property --value {@syntax "<length>"} - A documented value.
 */
.token {}
@property --value { syntax: "<number>"; inherits: false; initial-value: 4px; }`,
    expected: {
      name: "--value",
      syntax: "<number>",
      syntaxSource: "css",
      inherits: false,
      inheritsSource: "css",
      initialValue: "4px",
      initialValueSource: "css",
      description: "A documented value.",
    },
  },
  {
    name: "authored property descriptors fill gaps in CSS registrations and retain provenance",
    css: `/** @component token - Token.
 * @property --value {@syntax "<length>"} {@inherits false} {@initial 2px} - A documented value.
 */
.token {}
@property --value {}`,
    expected: {
      name: "--value",
      syntax: "<length>",
      syntaxSource: "authored",
      inherits: false,
      inheritsSource: "authored",
      initialValue: "2px",
      initialValueSource: "authored",
      description: "A documented value.",
    },
  },
])("$name", ({ css, expected }) => {
  const [entry] = parseCssDocs(css);

  expect(entry.cssPropertiesDeclared).toContainEqual(expected);
});

test("standalone parsing uses stylesheet registrations outside a record", () => {
  const css = `@property --before { inherits: false; initial-value: 2px; }
/** @component first
 * @property --before {@inherits} {@initial 1px} - Before.
 * @property --escaped {@initial 3px} - After.
 */ .first {}
/** @component second */ .second {}
@property --esc\\61 ped { inherits: true; initial-value: 4px; }`;
  const entries = parseCssDocs(css);

  expect(parseCssDocs(css, { recordEndOffsets: [] })).toEqual(entries);
  expect(entries[0].cssPropertiesDeclared).toMatchObject([
    { name: "--before", inherits: false, initialValue: "2px", initialValueSource: "css" },
    { name: "--escaped", inherits: true, initialValue: "4px", initialValueSource: "css" },
  ]);
});

test.each([
  ["append", "Authored.\n\nInline."],
  ["prepend", "Inline.\n\nAuthored."],
  ["replace", "Inline."],
  ["ignore", "Authored."],
] as const)("combines inline and authored modifier prose in %s mode", (mode, expected) => {
  const configuration = new CssDocConfiguration();
  configuration.setInlineComments(mode);
  const [entry] = parseCssDocs(
    `/** @component card
   * @modifier card--busy - Authored.
   */
  .card {}
  /* Inline. */
  .card--busy {}
  /* @todo Review busy state. */
  .card--other {}
  `,
    { configuration },
  );

  expect(entry.modifiers.find((m) => m.name === "card--busy")?.description).toBe(expected);
  expect(entry.todos).toContain("Review busy state.");
});

test("collects authored annotations and inline references with their prose", () => {
  const [entry] = parseCssDocs(`/** @component card
   * @annotation detail - Explain the surface.
   * @annotation 1 - Contrast
   *    meets requirements.
   * @annotation 2 - Keyboard support.
   * @ref detail - Further detail.
   * @ref 3. Focus ring.
   */
  .card {}
  /* @ref 4. Local note. */
  .card--focus {}
  `);

  expect(entry.annotations).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ ref: "detail", text: "Further detail." }),
      expect.objectContaining({ ref: 3, text: "Focus ring." }),
      expect.objectContaining({ ref: 1, text: "Contrast\n   meets requirements." }),
      expect.objectContaining({ ref: 4, text: "Local note." }),
    ]),
  );
  expect(entry.refs).toEqual(
    expect.arrayContaining([3, 4, expect.objectContaining({ ref: "detail" })]),
  );
});

test("merges inline replacement and selector descriptions with authored modifier metadata", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier card--old {@alias .card--new} - Preferred.
 * @modifier card--busy {@interaction} - Busy.
 * @modifier card--wide {@global} - Shared.
 * @affects modifier(.card--layout) -> child#state(.expanded) - Expands.
 * @part .card__title - Heading.
 * @pseudo ::before - Decoration.
 */
.card {}
/* @deprecated use .card--new */
.card--old {}
.card--new {}
.card--busy {}
.card--wide {}
.card--layout {}
/* Inline heading. */
.card__title {}
/* Inline decoration. */
.card::before {}
`);

  expect(entry.modifiers.find((m) => m.name === "card--old")).toMatchObject({
    deprecated: { canonical: "card--new" },
    alias: { canonical: "card--new" },
    description: "Preferred.",
  });
  expect(entry.modifiers.find((m) => m.name === "card--busy")?.interaction).toBe(true);
  expect(entry.modifiers.find((m) => m.name === "card--wide")?.global).toBe(true);
  expect(entry.modifiers.find((m) => m.name === "card--layout")?.affects).toMatchObject([
    { target: "child#state(.expanded)" },
  ]);
  expect(entry.parts.find((p) => p.name === "card__title")?.description).toContain("Heading.");
  expect(entry.pseudoElements.find((p) => p.name === "before")?.description).toContain(
    "Decoration.",
  );
});

test("preserves examples and explicit groups in assembled entries", () => {
  const [entry] = parseCssDocs(`/** @component card
 * A short introduction.
 * @element forms, !<button>
 * @example docs, demo {@private} - Example.
 * @readonly
 * @sealed
 * @frozen
 */
.card {}
`);

  expect(entry.elements?.default.groups).toContain("forms");
  expect(entry.elements?.default.exclude).toContain("button");
  expect(entry.examples[0]).toMatchObject({
    text: "Example.",
    labels: ["docs", "demo"],
    private: true,
  });
  expect(entry.decorators).toEqual(expect.arrayContaining(["readonly", "sealed", "frozen"]));
});

test("supports custom record boundaries and comments without source offsets", () => {
  expect(isCssDocComment(comment({ text: "* @component card" }), "")).toBe(true);
  expect(isCssDocComment(comment({ text: "ordinary comment" }), "")).toBe(false);

  const visited: string[] = [];
  const entries = parseCssDocs("/** @component card */\n.card {}\n/** ignored */", {
    isRecordBoundary: (text) => {
      visited.push(text);
      return text.includes("@component card") ? "custom-card" : undefined;
    },
    fileName: "cards.css",
  });

  expect(entries).toHaveLength(1);
  expect(visited).toHaveLength(2);
  expect(entries[0]).toMatchObject({
    name: "custom-card",
    source: { file: "cards.css", line: 1, column: 1 },
  });
});

test("uses the first record tag for the boundary and parses following prose", () => {
  const entries = parseCssDocs(`/**
 * @component first - First summary.
 * @component second - Second summary.
 * @remarks - See {@link first}.
 */
.first {}`);

  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({ name: "first", summary: "Second summary." });
  expect(entries[0].prose).toEqual(
    expect.arrayContaining([expect.objectContaining({ text: "See {@link first}." })]),
  );
});

test("merges definitions over references and collects deduplicated conditional rules", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation 1 - Legend text.
 */
.card {}
/* @ref 1. Reference text.
 * @ref 2.
 */
.card--active {}
@media (hover: hover) { .card {} }
@media (hover: hover) { .card--active {} }
@function invalid() { result: red; }
@function --empty { color: red; }
`);

  expect(entry.annotations.filter(({ ref }) => ref === 1)).toEqual([
    { ref: 1, text: "Legend text." },
  ]);
  expect(entry.refs).toEqual([1, 2]);
  expect(entry.conditions.filter((c) => c.type === "media")).toHaveLength(1);
  expect(entry.functions).toContainEqual({ name: "--empty", parameters: [], result: undefined });
});
