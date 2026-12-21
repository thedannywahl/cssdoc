import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import { projectPublicEntry } from "../src/examples.ts";
import { mergeInheritedEntry } from "../src/inheritance.ts";
import { toJson } from "../src/lite.ts";
import { parseCssDocs } from "../src/parse.ts";
import { partModifierBodyKey, resolvePartModifierSubject } from "../src/part-modifier-identity.ts";

test("modifier resolution rejects absent modifiers on a known part", () => {
  expect(resolvePartModifierSubject([{ name: "body" }], "body", ".-compact").status).toBe(
    "missing",
  );
});

test("unqualified modifier prose has no owner identity when no unique surface exists", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .-compact {@private} - Private.
 */ .card {}`);
  const body = entry.prose!.find((item) => item.tag === "modifier")!;
  const modifier = { name: "-compact", prop: "compact" };

  expect(partModifierBodyKey(entry, body).status).toBe("invalid");

  entry.parts = [{ name: "body", modifiers: [modifier] }];

  expect(partModifierBodyKey(entry, body).status).toBe("valid");

  entry.parts.push({ name: "label", modifiers: [modifier] });

  expect(partModifierBodyKey(entry, body).status).toBe("invalid");
});

test("inherits descriptions only for uniquely matching canonical surfaces", () => {
  const [base, child] = parseCssDocs(`/** @component base */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    { name: "label", selector: String.raw`.\6c abel`, description: "Label prose." },
    { name: "unused", description: "Not present." },
  ];
  child.parts = [{ name: "label" }, { name: "local", description: "Local prose." }];
  base.cssPropertiesDeclared = [{ name: "--color", description: "Color prose." }];
  child.cssPropertiesDeclared = [{ name: "--color" }];
  base.conditions = [{ type: "media", query: "(min-width: 20rem)", description: "Wide." }];
  child.conditions = [{ type: "media", query: "( min-width : 20rem )" }];
  const merged = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(merged.parts).toMatchObject([
    { name: "label", description: "Label prose.", inheritedDescription: { name: "base" } },
    { name: "local", description: "Local prose." },
  ]);
  expect(merged.cssPropertiesDeclared[0].description).toBe("Color prose.");
  expect(merged.conditions[0].description).toBe("Wide.");
  expect(child.parts[0].description).toBeUndefined();

  child.parts.push({ name: "label" });

  expect(
    mergeInheritedEntry(child, base, new CssDocConfiguration()).parts[0].description,
  ).toBeUndefined();
});

test("inherits prose for matching CSS surface kinds without creating missing surfaces", () => {
  const [base, child] = parseCssDocs(`/** @component base */ .base {}
/** @component child */ .child {}`);
  base.modifiers = [{ name: "shared", prop: "shared", description: "Modifier." }];
  child.modifiers = [{ name: "shared", prop: "shared" }];
  base.states = [{ name: "disabled", kind: "pseudo-class", description: "State." }];
  child.states = [{ name: "disabled", kind: "pseudo-class" }];
  base.shadowParts = [{ name: "thumb", description: "Shadow part." }];
  child.shadowParts = [{ name: "thumb" }];
  base.pseudoElements = [{ name: "before", description: "Pseudo." }];
  child.pseudoElements = [{ name: "before" }];
  base.cssPropertiesConsumed = [{ name: "--color", description: "Token." }];
  child.cssPropertiesConsumed = [{ name: "--color" }];
  base.functions = [{ name: "--mix", parameters: [], description: "Function." }];
  child.functions = [{ name: "--mix", parameters: [] }];
  base.animations = [{ name: "fade", description: "Animation." }];
  child.animations = [{ name: "fade" }];
  base.layers = [{ name: "theme.dark", description: "Layer." }];
  child.layers = [{ name: "theme.dark" }];
  base.scopes = [{ prelude: "(.card)", description: "Scope." }];
  child.scopes = [{ prelude: "(.card)" }];
  base.conditions = [
    { type: "supports", query: "(display: grid)", description: "Supports." },
    {
      type: "container",
      containerName: "sidebar",
      query: "(width > 1px)",
      description: "Container.",
    },
  ];
  child.conditions = [
    { type: "supports", query: "(display: grid)" },
    { type: "container", containerName: "sidebar", query: "(width > 1px)" },
  ];

  const merged = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect([
    merged.modifiers[0].description,
    merged.states[0].description,
    merged.shadowParts[0].description,
    merged.pseudoElements[0].description,
    merged.cssPropertiesConsumed[0].description,
    merged.functions[0].description,
    merged.animations[0].description,
    merged.layers[0].description,
    merged.scopes[0].description,
    ...merged.conditions.map(({ description }) => description),
  ]).toEqual([
    "Modifier.",
    "State.",
    "Shadow part.",
    "Pseudo.",
    "Token.",
    "Function.",
    "Animation.",
    "Layer.",
    "Scope.",
    "Supports.",
    "Container.",
  ]);
});

test("inherits part modifier prose only through a uniquely matching part", () => {
  const [base, child] = parseCssDocs(`/** @component base */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    {
      name: "label",
      modifiers: [{ name: "label--large", prop: "large", description: "Large label." }],
    },
  ];
  child.parts = [{ name: "label", modifiers: [{ name: "label--large", prop: "large" }] }];
  const config = new CssDocConfiguration();

  expect(mergeInheritedEntry(child, base, config).parts[0].modifiers?.[0].description).toBe(
    "Large label.",
  );

  base.parts.push({ name: "label", modifiers: [] });

  expect(
    mergeInheritedEntry(child, base, config).parts[0].modifiers?.[0].description,
  ).toBeUndefined();
});

test("keeps local part members when the inherited part has no corresponding lists", () => {
  const [base, child] = parseCssDocs(`/** @component base */ .base {}
/** @component child */ .child {}`);
  base.parts = [{ name: "body" }, { name: "label" }];
  child.parts = [
    {
      name: "body",
      modifiers: [{ name: "compact", prop: "compact" }],
      pseudoElements: [{ name: "before" }],
      states: [{ name: "disabled", kind: "pseudo-class" }],
    },
    { name: "label", modifiers: [] },
  ];

  expect(mergeInheritedEntry(child, base, new CssDocConfiguration()).parts).toEqual(child.parts);
});

test("inherits part modifier prose by owner and CSS identity without conflating privacy", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @modifier one.-compact - Shared.
 * @modifier two.-compact {@private} - Shared.
 */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    {
      name: "one",
      modifiers: [
        { name: "small", prop: "compact", selector: ".-compact", description: "Shared." },
      ],
    },
    { name: "two", modifiers: [{ name: "-compact", prop: "compact", description: "Shared." }] },
  ];
  child.parts = [
    { name: "one", modifiers: [{ name: "-compact", prop: "compact" }] },
    { name: "two", modifiers: [{ name: "compact", prop: "compact", selector: ".-compact" }] },
  ];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());
  const projected = projectPublicEntry(inherited);

  expect(inherited.parts[0].modifiers?.[0].description).toBe("Shared.");
  expect(inherited.parts[0].modifiers?.[0].inheritedDescription?.private).toBeUndefined();
  expect(inherited.parts[1].modifiers?.[0].inheritedDescription?.private).toBe(true);
  expect(projected.parts[0].modifiers?.[0].description).toBe("Shared.");
  expect(projected.parts[1].modifiers?.[0].description).toBeUndefined();
});

test("keeps private unqualified BEM part modifier prose private through inheritance", () => {
  const [base] = parseCssDocs(`/** @component card
 * @modifier .card__body--compact {@private} - Internal variant.
 */ .card {}
.card__body--compact {}`);
  const [child] = parseCssDocs("/** @component child */ .child {}");
  base.parts = [
    {
      name: "card__body",
      modifiers: [
        { name: "card__body--compact", prop: "compact", description: "Internal variant." },
      ],
    },
  ];
  child.parts = [
    { name: "card__body", modifiers: [{ name: "card__body--compact", prop: "compact" }] },
  ];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(inherited.parts[0].modifiers?.[0]).toMatchObject({
    description: "Internal variant.",
    inheritedDescription: { private: true },
  });
  expect(projectPublicEntry(inherited).parts[0].modifiers?.[0].description).toBeUndefined();
});

test("inherits part pseudo prose by owner and CSS identity and keeps it private", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @part .body {@as content}
 * @pseudo content::before {@private} - Secret decoration.
 */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    {
      name: "content",
      selector: ".body",
      pseudoElements: [{ name: "banner", selector: "::before", description: "Secret decoration." }],
    },
    { name: "other", pseudoElements: [{ name: "before", description: "Other." }] },
  ];
  child.parts = [
    { name: "body", pseudoElements: [{ name: "swatch", selector: "::before" }] },
    { name: "other", pseudoElements: [{ name: "after" }] },
  ];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(projectPublicEntry(base).parts[0].pseudoElements?.[0].description).toBeUndefined();
  expect(inherited.parts[0].pseudoElements?.[0]).toMatchObject({
    name: "swatch",
    selector: "::before",
    description: "Secret decoration.",
    inheritedDescription: { private: true },
  });
  expect(inherited.parts[1].pseudoElements?.[0].description).toBeUndefined();
  expect(projectPublicEntry(inherited).parts[0].pseudoElements?.[0]).toEqual({
    name: "swatch",
    selector: "::before",
  });
});

test("keeps same-named part pseudos and their private prose separate", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @pseudo one::before - Shared.
 * @pseudo two::before {@private} - Shared.
 */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    { name: "one", pseudoElements: [{ name: "before", description: "Shared." }] },
    { name: "two", pseudoElements: [{ name: "before", description: "Shared." }] },
  ];
  child.parts = [
    { name: "one", pseudoElements: [{ name: "before" }] },
    { name: "two", pseudoElements: [{ name: "before" }] },
  ];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());
  const direct = projectPublicEntry(base);
  const projected = projectPublicEntry(inherited);

  expect(direct.parts[0].pseudoElements?.[0].description).toBe("Shared.");
  expect(direct.parts[1].pseudoElements?.[0].description).toBeUndefined();
  expect(projected.parts[0].pseudoElements?.[0].description).toBe("Shared.");
  expect(projected.parts[1].pseudoElements?.[0].description).toBeUndefined();
});

test("does not inherit pseudo prose across ambiguous owners or pseudo identities", () => {
  const [base, child] = parseCssDocs(`/** @component base */ .base {}
/** @component child */ .child {}`);
  base.parts = [
    {
      name: "body",
      pseudoElements: [
        { name: "first", selector: "::before", description: "First." },
        { name: "second", selector: "::before", description: "Second." },
      ],
    },
  ];
  child.parts = [{ name: "body", pseudoElements: [{ name: "before" }, { name: "after" }] }];

  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(inherited.parts[0].pseudoElements?.map(({ description }) => description)).toEqual([
    undefined,
    undefined,
  ]);
});

test("redacts private part pseudo prose when the authored owner is ambiguous", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo body::before {@private} - Secret.
 */ .card {}`);
  entry.parts = [
    {
      name: "body",
      selector: ".first",
      pseudoElements: [{ name: "before", description: "Secret." }],
    },
    {
      name: "body",
      selector: ".second",
      pseudoElements: [{ name: "before", description: "Secret." }],
    },
  ];

  const projected = projectPublicEntry(entry);

  expect(projected.parts.map((part) => part.pseudoElements?.[0].description)).toEqual([
    undefined,
    undefined,
  ]);
});

test("inherits authored prose without creating child CSS surfaces", () => {
  const entries = parseCssDocs(`/** @component base
 * @part .label - Label description.
 */ .base {}
.base .label {}
/** @component child
 * @extends base
 * @part .label
 */ .child {}
.child .label {}`);
  const child = entries.find((item) => item.name === "child")!;

  expect(child.parts).toContainEqual(
    expect.objectContaining({ name: "label", description: "Label description." }),
  );
});

test("inherited surface descriptions retain privacy through transitive inheritance", () => {
  const [base, middle, leaf] = parseCssDocs(`/** @component base {@private} */ .base {}
/** @component middle */ .middle {}
/** @component leaf */ .leaf {}`);
  base.slots = [{ name: "label", description: "Secret surface." }];
  middle.slots = [{ name: "label" }];
  leaf.slots = [{ name: "label" }];
  const config = new CssDocConfiguration();
  const inherited = mergeInheritedEntry(leaf, mergeInheritedEntry(middle, base, config), config);

  expect(inherited.slots[0]).toMatchObject({
    description: "Secret surface.",
    inheritedDescription: { name: "base", private: true },
  });
  expect(projectPublicEntry(inherited).slots[0]).toEqual({ name: "label" });
});

test("inherited surface descriptions preserve an explicit private prose marker", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @slot label {@private} - Secret label.
 */ .base {}
/** @component child */ .child {}`);
  base.slots = [{ name: "label", description: "Secret label." }];
  child.slots = [{ name: "label" }];
  const merged = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(merged.slots[0]).toMatchObject({
    description: "Secret label.",
    inheritedDescription: { private: true },
  });
  expect(projectPublicEntry(merged).slots[0].description).toBeUndefined();
});

test("inherited surface prose follows its matching subject, not a shared description", () => {
  const [base, child] = parseCssDocs(`/** @component base
 * @slot visible - Shared description.
 * @slot hidden {@private} - Shared description.
 * @slot absent - Unrelated description.
 */ .base {}
/** @component child */ .child {}`);
  child.slots = [{ name: "visible" }];
  const merged = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(merged.slots[0].description).toBe("Shared description.");
  expect(projectPublicEntry(merged).slots[0].description).toBe("Shared description.");
  expect(
    merged.prose?.filter((body) => body.tag === "slot").map((body) => body.header.trim()),
  ).toEqual(["@slot visible"]);
  expect(JSON.stringify(merged)).not.toContain("Unrelated description.");
});

test("retains inherited surface source bodies when general prose inheritance is local-only", () => {
  const config = new CssDocConfiguration();
  config.setInheritanceSettings({ fields: { prose: "local-only" } });
  const [base, child] = parseCssDocs(`/** @component base
 * @slot label - See {@link target}.
 */ .base {}
/** @component child
 * @slot label
 */ .child {}`);
  const merged = mergeInheritedEntry(child, base, config);

  expect(merged.slots[0].description).toBe("See {@link target}.");
  expect(
    merged.prose?.find((body) => body.tag === "slot" && body.text.includes("@link")),
  ).toMatchObject({
    inheritedFrom: { name: "base" },
  });
});

test("lite JSON redacts unavailable surface and prose origins", () => {
  const [base, child] = parseCssDocs(`/** @component origin
 * @slot label - Label text.
 */ .origin {}
/** @component child */ .child {}`);
  child.slots = [{ name: "label" }];
  const merged = mergeInheritedEntry(child, base, new CssDocConfiguration());

  expect(toJson([base, merged])).toContain('"name": "origin"');

  const unavailable = toJson([merged]);

  expect(unavailable).toContain("Label text.");
  expect(unavailable).not.toContain('"name": "origin"');
  expect(toJson([merged], { includePrivate: true })).toContain('"name": "origin"');
});

test("documentation inheritance retains private base prose only in internal output", () => {
  const entries = parseCssDocs(
    `/**
 * @component base - Base summary.
 * @remarks - Base details.
 */
.base {}
/**
 * @component child
 * @extends base
 */
.child {}
/**
 * @component secret {@private} - Secret summary.
 * @example - Secret example.
 */
.secret {}
/**
 * @component public-child
 * @extends secret
 */
.public-child {}`,
    { modifierConvention: "bem" },
  );

  expect(entries.find((entry) => entry.name === "child")).toMatchObject({
    extends: "base",
    inheritedFrom: { name: "base" },
    summary: "Base summary.",
    remarks: "Base details.",
  });

  const child = entries.find((entry) => entry.name === "public-child")!;

  expect(child).toMatchObject({
    inheritedFrom: { name: "secret" },
    summary: "Secret summary.",
    privateFields: ["summary"],
    examples: [{ text: "Secret example.", private: true }],
  });

  const projected = projectPublicEntry(child);

  expect(projected.summary).toBeUndefined();
  expect(projected.examples).toEqual([]);
  expect(JSON.stringify(projected)).not.toContain("Secret");
});

test("public ancestor prose stays public when inherited through an internal record", () => {
  const entries = parseCssDocs(`/** @component base - Public summary.
 * @example - Public example.
 */ .base {}
/** @component middle {@private}
 * @extends base
 * @example - Private example.
 */ .middle {}
/** @component leaf
 * @extends middle
 */ .leaf {}`);
  const leaf = entries.find((entry) => entry.name === "leaf")!;

  expect(
    leaf.examples.map(({ text, private: isPrivate, inheritedFrom }) => ({
      text,
      isPrivate,
      origin: inheritedFrom?.name,
    })),
  ).toEqual([
    { text: "Public example.", isPrivate: undefined, origin: "base" },
    { text: "Private example.", isPrivate: true, origin: "middle" },
  ]);

  const projected = projectPublicEntry(leaf);

  expect(projected.summary).toBe("Public summary.");
  expect(projected.examples.map(({ text }) => text)).toEqual(["Public example."]);
});

test("inheritance cycles retain only local documentation", () => {
  const entries = parseCssDocs(
    `/** @component a - A local.
 * @extends b
 */
.a {}
/** @component b - B local.
 * @extends a
 */
.b {}
/** @component c
 * @extends a
 */
.c {}`,
  );
  const byName = new Map(entries.map((entry) => [entry.name, entry]));

  expect(byName.get("a")?.summary).toBe("A local.");
  expect(byName.get("b")?.summary).toBe("B local.");
  expect(byName.get("c")?.summary).toBeUndefined();

  for (const entry of entries) expect(entry.inheritedFrom).toBeUndefined();
  for (const name of ["a", "b", "c"]) {
    expect(byName.get(name)?.inheritance).toEqual({ status: "cycle" });
  }
});

test("missing inheritance chains retain only local documentation", () => {
  const entries = parseCssDocs(`/** @component parent - Parent local.
 * @extends missing
 */
.parent {}
/** @component child
 * @extends parent
 */
.child {}`);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));

  expect(byName.get("child")?.summary).toBeUndefined();

  for (const entry of entries) expect(entry.inheritedFrom).toBeUndefined();
  for (const name of ["parent", "child"]) {
    expect(byName.get(name)?.inheritance).toEqual({ status: "missing" });
  }
});

test("local inheritance resolves qualified references and reports incomplete scopes", () => {
  const entries = parseCssDocs(`/** @component base.part - Base summary.
 */ .base-part {}
/** @component child
 * @extends component:base.part - Inherited documentation.
 */ .child {}
/** @component external
 * @extends provider(lib)::component:base
 */ .external {}
/** @component remote
 * @extends source("other.css")::component:base
 */ .remote {}`);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));

  expect(byName.get("child")).toMatchObject({
    extends: "component:base.part",
    inheritance: { status: "resolved" },
    summary: "Base summary.",
  });
  expect(byName.get("external")).toMatchObject({
    extends: "provider(lib)::component:base",
    inheritance: { status: "unavailable" },
  });
  expect(byName.get("remote")).toMatchObject({
    extends: 'source("other.css")::component:base',
    inheritance: { status: "unavailable" },
  });
});

test("local inheritance distinguishes ambiguous and kind-qualified records", () => {
  const entries = parseCssDocs(`/** @component base - First. */ .first {}
/** @component base - Second. */ .second {}
/** @component child
 * @extends base
 */ .child {}
/** @component wrong-kind
 * @extends utility:base
 */ .wrong-kind {}`);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));

  expect(byName.get("child")?.inheritance).toEqual({ status: "ambiguous" });
  expect(byName.get("wrong-kind")?.inheritance).toEqual({ status: "missing" });
});

test("parsing can defer inheritance for project-wide resolution", () => {
  const css = `/**
 * @component base - Base summary.
 */
.base {}
/** @component child
 * @extends base
 */
.child {}`;

  expect(parseCssDocs(css)[1].summary).toBe("Base summary.");

  const child = parseCssDocs(css, { deferInheritance: true })[1];

  expect(child.extends).toBe("base");
  expect(child.summary).toBeUndefined();
  expect(child.inheritedFrom).toBeUndefined();
});

test.each(["append", "prepend"] as const)(
  "inheritance keeps example privacy and labels attached with %s ordering",
  (policy) => {
    const config = new CssDocConfiguration();
    config.setInheritanceSettings({ fields: { examples: policy } });
    const entries = parseCssDocs(
      `/**
 * @component base - Base.
 * @example docs - Base public.
 * @example internal {@private} - Base secret.
 */
.base {}
/**
 * @component child - Child.
 * @extends base
 * @example demo - Child public.
 * @example internal {@private} - Child secret.
 */
.child {}`,
      { configuration: config },
    );
    const child = entries.find((entry) => entry.name === "child")!;
    const projected = projectPublicEntry(child);
    const expected =
      policy === "append" ? ["Base public.", "Child public."] : ["Child public.", "Base public."];

    expect(projected.examples.map((example) => example.text)).toEqual(expected);
    expect(projected.examples.map((example) => example.labels)).toEqual(
      policy === "append" ? [["docs"], ["demo"]] : [["demo"], ["docs"]],
    );
    expect(JSON.stringify(projected)).not.toContain("secret");

    const exampleBodies = projected.examples.map((example) => example.prose!);

    expect(exampleBodies).toHaveLength(2);
    expect(exampleBodies.map((body) => body.text)).toEqual(
      projected.examples.map((example) => example.text),
    );
  },
);

test("inherited private prose is retained for authors but excluded from public output", () => {
  const entries = parseCssDocs(
    `/**
 * @component base - Base.
 * @remarks {@private} - Base secret.
 */
.base {}
/**
 * @component child - Child.
 * @extends base
 */
.child {}
/**
 * @component override - Override.
 * @extends base
 * @remarks - Public override.
 */
.override {}`,
  );
  const child = entries.find((entry) => entry.name === "child")!;
  const override = entries.find((entry) => entry.name === "override")!;

  expect(child.prose).toContainEqual(
    expect.objectContaining({ text: "Base secret.", private: true }),
  );
  expect(JSON.stringify(projectPublicEntry(child))).not.toContain("Base secret.");
  expect(projectPublicEntry(child).inheritedFields?.remarks).toBeUndefined();
  expect(projectPublicEntry(override).remarks).toBe("Public override.");
});

test.each([
  ["append", ["Base usage.", "Child usage."]],
  ["prepend", ["Child usage.", "Base usage."]],
  ["local-if-present", ["Child usage."]],
  ["local-only", ["Child usage."]],
] as const)("inherits each remark kind with its %s policy", (policy, expected) => {
  const config = new CssDocConfiguration();
  config.setInheritanceSettings({ remarkKinds: { usage: policy } });
  const entries = parseCssDocs(
    `/** @component base
 * @remarks usage - Base usage.
 * @remarks accessibility - Base accessibility.
 */
.base {}
/** @component child
 * @extends base
 * @remarks usage - Child usage.
 */
.child {}`,
    { configuration: config },
  );
  const child = entries[1];
  const remarks = child.prose?.filter((body) => body.tag === "remarks") ?? [];

  expect(remarks.filter((body) => body.remarkKind === "usage").map((body) => body.text)).toEqual(
    expected,
  );
  expect(
    remarks.filter((body) => body.remarkKind === "accessibility").map((body) => body.text),
  ).toEqual(["Base accessibility."]);
  expect(child.remarks).toBeUndefined();
});

test("local-only remark kinds don't revive a removed legacy remarks field", () => {
  const config = new CssDocConfiguration();
  config.setInheritanceSettings({ remarkKinds: { usage: "local-only" } });
  const [, child] = parseCssDocs(
    `/** @component base
 * @remarks usage {@private} - Secret usage.
 * @remarks accessibility - Public accessibility.
 */
.base {}
/** @component child
 * @extends base
 */
.child {}`,
    { configuration: config },
  );

  expect(child.remarks).toBeUndefined();
  expect(child.inheritedFields?.remarks).toBeUndefined();
  expect(child.prose?.filter((body) => body.tag === "remarks").map((body) => body.text)).toEqual([
    "Public accessibility.",
  ]);
  expect(JSON.stringify(projectPublicEntry(child))).not.toContain("Secret usage.");
});

test("remark-kind policies apply independently of the general prose policy", () => {
  const config = new CssDocConfiguration();
  config.setInheritanceSettings({
    fields: { prose: "local-only" },
    remarkKinds: { usage: "append" },
  });
  const [, child] = parseCssDocs(
    `/** @component base
 * @remarks usage - Base usage.
 */
.base {}
/** @component child
 * @extends base
 * @remarks usage - Child usage.
 */
.child {}`,
    { configuration: config },
  );

  expect(
    child.prose?.filter((body) => body.remarkKind === "usage").map((body) => body.text),
  ).toEqual(["Base usage.", "Child usage."]);
});
