import { expect, test } from "vite-plus/test";

import {
  CSSDOC_TAG_NAMES,
  CSSDOC_TAGS,
  cssdocTagNamesByArgument,
  cssdocTagNamesByKind,
} from "../src/index.ts";

test("every tag has a name and a kind", () => {
  for (const tag of CSSDOC_TAGS) {
    expect(tag.name).toMatch(/^[A-Za-z][A-Za-z0-9]*$/u);
    expect(["record", "block", "modifier", "inline"]).toContain(tag.kind);
  }
});

test("every tag has a one-line description for editor completions", () => {
  for (const tag of CSSDOC_TAGS) {
    expect(tag.description?.length ?? 0, `${tag.name} has no description`).toBeGreaterThan(0);
  }
});

test("tag names are unique and match CSSDOC_TAG_NAMES order", () => {
  expect(CSSDOC_TAG_NAMES).toEqual(CSSDOC_TAGS.map((t) => t.name));
  expect(new Set(CSSDOC_TAG_NAMES).size).toBe(CSSDOC_TAG_NAMES.length);
});

test("@class is not a standard tag", () => {
  expect(CSSDOC_TAG_NAMES).not.toContain("class");
  expect(CSSDOC_TAG_NAMES).toContain("selector");
});

test("the removed record tag is absent from the standard vocabulary", () => {
  expect(CSSDOC_TAG_NAMES).not.toContain("layout");
});

test("the removed inline example-label tag is absent from the standard vocabulary", () => {
  expect(CSSDOC_TAG_NAMES).not.toContain("label");
  expect(CSSDOC_TAG_NAMES).not.toContain("inheritDoc");
});

test("every alias points at a real canonical tag of the same kind", () => {
  for (const tag of CSSDOC_TAGS) {
    if (!tag.aliasFor) continue;
    const target = CSSDOC_TAGS.find((t) => t.name === tag.aliasFor);

    expect(target, `${tag.name} aliases missing ${tag.aliasFor}`).toBeDefined();
    expect(target?.kind).toBe(tag.kind);
  }
});

test("exposes the groups grammars need", () => {
  expect(cssdocTagNamesByKind("inline")).toEqual([
    "link",
    "private",
    "as",
    "interaction",
    "alias",
    "replacement",
    "restricted",
    "syntax",
    "initial",
    "inherits",
    "profile",
    "for",
  ]);
  expect(cssdocTagNamesByArgument("modifier-name")).toEqual(["modifier"]);
  expect(cssdocTagNamesByArgument("part-name")).toEqual(["part", "csspart", "wrapper", "slot"]);
  expect(cssdocTagNamesByArgument("custom-property")).toEqual(["property"]);
  expect(cssdocTagNamesByArgument("custom-property-list")).toEqual(["token"]);
});

test("the new hoisted tags are registered with the expected kinds", () => {
  const byName = (name: string) => CSSDOC_TAGS.find((t) => t.name === name);

  expect(byName("annotations")).toBeUndefined();
  expect(byName("annotation")).toMatchObject({ kind: "block", allowMultiple: true });
  expect(byName("ref")).toMatchObject({ kind: "block", allowMultiple: true });
  expect(byName("readonly")).toMatchObject({ kind: "block" });
  expect(byName("preventExtensions")).toMatchObject({ kind: "block" });
  expect(byName("noextend")).toBeUndefined();
  expect(byName("sealed")).toMatchObject({ kind: "block" });
  expect(byName("frozen")).toMatchObject({ kind: "block" });
  expect(byName("token")).toMatchObject({
    kind: "block",
    allowMultiple: true,
    argument: "custom-property-list",
  });
  expect(byName("tokens")).toBeUndefined();
  expect(byName("usage")).toBeUndefined();
  expect(byName("compat")).toBeUndefined();
  expect(byName("related")).toMatchObject({ kind: "block", allowMultiple: true });
  expect(byName("stage")).toMatchObject({ kind: "block" });
  expect(byName("visibility")).toBeUndefined();
  expect(byName("defaultValue")).toBeUndefined();
  expect(byName("privateRemarks")).toBeUndefined();
  expect(byName("rule")).toBeUndefined();

  for (const name of ["alpha", "beta", "experimental", "internal", "public", "stable"]) {
    expect(byName(name)).toBeUndefined();
  }
});

test("metadata-only inline tags are marked as header-scoped", () => {
  const headerOnly = CSSDOC_TAGS.filter(({ headerOnly: isHeaderOnly }) => isHeaderOnly);

  expect(headerOnly.map(({ name }) => name)).toEqual([
    "as",
    "interaction",
    "alias",
    "replacement",
    "restricted",
    "syntax",
    "initial",
    "inherits",
    "profile",
    "for",
  ]);
  expect(headerOnly.every(({ kind }) => kind === "inline")).toBe(true);
});

test("block tags with brace-delimited header metadata are explicit", () => {
  expect(
    CSSDOC_TAGS.filter(({ headerMetadata }) => headerMetadata).map(({ name }) => name),
  ).toEqual(["deprecated", "global"]);
});
