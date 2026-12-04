import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import { projectPublicEntry } from "../src/examples.ts";
import { parseCssDocs } from "../src/parse.ts";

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

test("unresolved inheritance chains and cycles retain only local documentation", () => {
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
.c {}
/** @component parent - Parent local.
 * @extends missing
 */
.parent {}
/** @component child
 * @extends parent
 */
.child {}`,
  );
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  expect(byName.get("a")?.summary).toBe("A local.");
  expect(byName.get("b")?.summary).toBe("B local.");
  expect(byName.get("c")?.summary).toBeUndefined();
  expect(byName.get("child")?.summary).toBeUndefined();
  for (const entry of entries) expect(entry.inheritedFrom).toBeUndefined();
  for (const name of ["a", "b", "c"]) {
    expect(byName.get(name)?.inheritance).toEqual({ status: "cycle" });
  }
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
