import { expect, test, vi } from "vite-plus/test";

import { cachedNormalization } from "../src/normalization-cache.ts";
import {
  isStandalonePartUnion,
  selectorPartCandidates,
  selectorPartClassNames,
  selectorPartFamilyName,
  selectorPartName,
  splitAstPartArg,
} from "../src/part-identity.ts";
import { createSelectorSubjectMatcher } from "../src/selector-normalization.ts";
import {
  identifierKey,
  matchSelectorSubject,
  queryKey,
  scopeKey,
  selectorKey,
  supportsKey,
} from "../src/selectors.ts";

test("derives part identities only from the final selector compound", () => {
  const selector = String.raw`.card .\69 con.large:not(.nested)`;

  expect(selectorPartClassNames(selector)).toEqual(["icon", "large"]);
  expect(selectorPartCandidates(selector, new Set(["icon"]))).toEqual(["icon"]);
  expect(selectorPartName(selector)).toBe("icon");
  expect(selectorPartClassNames(".broken[")).toEqual([]);
  expect(isStandalonePartUnion(":is(.icon, .label)")).toBe(true);
  expect(isStandalonePartUnion(".card:is(.icon, .label)")).toBe(false);
  expect(isStandalonePartUnion(":is(")).toBe(false);
  expect(splitAstPartArg(".card .icon {@as glyph} - Icon")).toMatchObject({
    selector: ".card .icon",
    name: "glyph",
  });
});

test("wildcard part families require exactly one bare class", () => {
  expect(selectorPartFamilyName(".icon*")).toBe("icon*");

  for (const selector of [".icon", "icon*", ".icon *", ".icon,.label*", ".icon.large*"]) {
    expect(selectorPartFamilyName(selector)).toBeUndefined();
  }
});

test.each([
  [".icon", [String.raw`.button > .\69 con:hover`], "part", "found"],
  ['[data-size="big"]', [".button[data-size = big]"], "modifier", "found"],
  [".button > .icon", [".button>.icon:hover"], "part", "found"],
  [".button:is(.small, .large)", [".button:is(.small,.large)"], "part", "found"],
  [".icon", ['.button[data-label=".icon"]'], "part", "missing"],
  [".icon", [".button:not(.icon)"], "part", "missing"],
  [".icon", [".button:is(.active, :not(.icon))"], "part", "missing"],
  [".icon", [".button:not(.other):is(.icon)"], "part", "found"],
  [".button .icon", [".button>.icon"], "part", "missing"],
  ["[broken=", [".button"], "part", "unavailable"],
  [".icon", [".button["], "part", "unavailable"],
] as const)("matches %s against CSS selector ASTs", (subject, selectors, kind, expected) => {
  expect(matchSelectorSubject(subject, selectors, kind)).toBe(expected);
});

test("indexed matching preserves selector and unsupported-syntax semantics", () => {
  const selectors = [
    ".button:not(.hidden):is(.active, .ready)",
    ".button > .icon:hover",
    ".button[data-size=big]",
    ".broken[",
  ];
  const indexed = createSelectorSubjectMatcher(selectors);
  for (const [subject, kind] of [
    [".hidden", "part"],
    [".active", "part"],
    [".button > .icon", "part"],
    ['[data-size="big"]', "modifier"],
    [".absent", "part"],
    ["[broken=", "modifier"],
  ] as const) {
    expect(indexed(subject, kind)).toBe(matchSelectorSubject(subject, selectors, kind));
  }
});

test("cached selector identities retain kind and aren't changed by callers", () => {
  const first = selectorKey(".button .icon", "part");

  expect(first).toEqual({ status: "valid", key: ".button .icon" });

  if (first.status !== "valid") throw new Error("Expected a valid selector");
  first.key = "changed";

  expect(selectorKey(".button .icon", "part")).toEqual({
    status: "valid",
    key: ".button .icon",
  });
  expect(selectorKey(".button .icon", "modifier")).toEqual({ status: "invalid" });
});

test.each([
  [".active", "valid", "valid"],
  ["[aria-expanded]", "valid", "valid"],
  [":hover", "valid", "valid"],
  ["#active", "valid", "invalid"],
  [":is(.active)", "invalid", "valid"],
] as const)("validates %s for modifier and state identities", (selector, modifier, state) => {
  expect(selectorKey(selector, "modifier").status).toBe(modifier);
  expect(selectorKey(selector, "state").status).toBe(state);
});

test("cached identifiers retain their parsing options and are isolated from callers", () => {
  const first = identifierKey("theme.dark", true, false);

  expect(first).toEqual(["theme", "dark"]);

  first?.push("changed");

  expect(identifierKey("theme.dark", true, false)).toEqual(["theme", "dark"]);
  expect(identifierKey("theme.dark", false, false)).toBeUndefined();
  expect(identifierKey(" ", false, true)).toEqual([]);
  expect(identifierKey(" ", false, false)).toBeUndefined();
});

test("cached scope and query identities are isolated from callers", () => {
  for (const get of [
    () => scopeKey("(.card)"),
    () => supportsKey("(display: grid)"),
    () => queryKey("(width > 1px)", "media"),
  ]) {
    const first = get();

    expect(first.status).toBe("valid");

    if (first.status !== "valid") throw new Error("Expected a valid identity");
    const { key } = first;
    first.key = "changed";

    expect(get()).toMatchObject({ status: "valid", key });
  }

  expect(queryKey("sidebar (width > 1px)", "container").status).toBe("valid");
  expect(queryKey("sidebar (width > 1px)", "media").status).not.toBe("valid");
});

test("query normalization rejects excessively long numeric exponents", () => {
  const number = `1e${"1".repeat(1001)}`;

  expect(queryKey(`(width > ${number}px)`, "media")).toEqual({ status: "unsupported" });
  expect(supportsKey(`(width: ${number}px)`)).toEqual({ status: "unsupported" });
});

test("query normalization preserves signed decimal and exponent identity", () => {
  expect(queryKey("(width > +.05E+2px)", "media")).toEqual(queryKey("(width > 5px)", "media"));
  expect(queryKey("(width > -001.20E+2px)", "media")).toEqual(
    queryKey("(width > -120px)", "media"),
  );
  expect(queryKey("(width > -.05px)", "media")).not.toEqual(queryKey("(width > .05px)", "media"));
});

test("normalization caches failures and evicts the oldest entry at capacity", () => {
  const cache = new Map<string, string | undefined>();
  const missing = vi.fn<() => undefined>(() => undefined);

  expect(cachedNormalization(cache, "missing", missing)).toBeUndefined();
  expect(cachedNormalization(cache, "missing", missing)).toBeUndefined();
  expect(missing).toHaveBeenCalledOnce();

  for (let index = 0; index < 511; index++) {
    cachedNormalization(cache, String(index), () => String(index));
  }
  cachedNormalization(cache, "new", () => "new");

  expect(cache.size).toBe(512);
  expect(cache.has("missing")).toBe(false);
  expect(cache.has("0")).toBe(true);
});

test("oversized normalization inputs bypass the cache", () => {
  const cache = new Map<string, number>();
  const compute = vi.fn<() => number>(() => 1);
  const key = "x".repeat(2049);
  cachedNormalization(cache, key, compute);
  cachedNormalization(cache, key, compute);

  expect(compute).toHaveBeenCalledTimes(2);
  expect(cache.size).toBe(0);
});
