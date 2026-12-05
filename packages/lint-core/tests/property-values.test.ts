import { expect, test } from "vite-plus/test";

import { type Violation, lintCssDocs } from "../src/index.ts";

const only = (css: string, rule: string): Violation[] =>
  lintCssDocs(css).filter((v) => v.rule === rule);

const CSS = `
/**
 * @component slider - A slider.
 * @property --track — the rail.
 */
@property --track {
  syntax: "<length>";
  inherits: false;
  initial-value: red;
}
.slider {
  --track: 8px;
  --track: blue;
  --track: var(--x);
  width: var(--track, 2em);
  height: var(--track, green);
}
`;

test("check 1: an initial-value that doesn't match the syntax", () => {
  const v = only(CSS, "invalid-default-value");

  expect(v).toHaveLength(1);
  expect(v[0].message).toContain("<length>");
});

test("check 2: an assignment that doesn't match the syntax", () => {
  const v = only(CSS, "invalid-property-value");

  expect(v).toHaveLength(1);
  expect(v[0].message).toContain("blue");
});

test("check 3: a var() fallback that doesn't match the syntax", () => {
  const v = only(CSS, "invalid-fallback-value");

  expect(v).toHaveLength(1);
  expect(v[0].message).toContain("green");
});

test("valid values, var() substitution, and CSS-wide keywords are not flagged", () => {
  const ok = `
/**
 * @component x - X.
 * @property --n — N.
 */
@property --n {
  syntax: "<length>";
  inherits: false;
  initial-value: 4px;
}
.x {
  --n: 8px;
  --n: var(--other);
  --n: inherit;
  width: var(--n, 2rem);
}
`;
  const values = lintCssDocs(ok).filter((v) =>
    ["invalid-default-value", "invalid-property-value", "invalid-fallback-value"].includes(v.rule),
  );

  expect(values).toEqual([]);
});

test("properties without a declared syntax are not value-checked", () => {
  const noSyntax = `
/**
 * @component y - Y.
 * @property --c — C.
 */
.y {
  --c: whatever-goes-here;
}
`;

  expect(only(noSyntax, "invalid-property-value")).toEqual([]);
});

test("a value rule can be toggled off", () => {
  const off = lintCssDocs(CSS, { rules: { "invalid-property-value": "off" } });

  expect(off.filter((v) => v.rule === "invalid-property-value")).toEqual([]);
});

test("unknown-custom-property checks var() names in the configured namespaces only", () => {
  const css = `/** @component slider - A slider.
 * @property --acme-track - The rail.
 */
.slider { width: var(--acme-track); height: var(--acme-missing); margin: var(--vendor-gap); }`;
  const lint = (propertyNamespaces?: string[]) =>
    lintCssDocs(css, {
      rules: { "unknown-custom-property": "warn" },
      ruleOptions: propertyNamespaces ? { propertyNamespaces } : undefined,
    })
      .filter((v) => v.rule === "unknown-custom-property")
      .map((v) => v.message);

  expect(lint(["acme"])).toEqual(["`--acme-missing` is not a documented custom property."]);
  expect(lint()).toEqual([]);
});

test("an unquoted url() initial-value matches <url> and <image>", () => {
  const css = `
/** @component card - A card. */
@property --icon { syntax: "<url>"; inherits: false; initial-value: url(a.png); }
@property --bg { syntax: "<image>"; inherits: false; initial-value: url(a.png); }
.card { --icon: url(b.png); --bg: image-set(url(c.png) 1x); --icon: 3px; }
`;

  expect(only(css, "invalid-default-value")).toEqual([]);
  // The one bad assignment shows the values are checked, not skipped.
  expect(only(css, "invalid-property-value").map((v) => v.message)).toEqual([
    expect.stringContaining("`3px`"),
  ]);
});
