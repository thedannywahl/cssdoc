import { expect, test } from "vite-plus/test";

import { escapeHoverProse, linkedSyntax } from "../src/aspects/hover-format.ts";
import { mdnUrlForType, specUrlForType } from "../src/mdn.ts";
import { propertySyntaxError, registrationSyntax } from "../src/property-syntax.ts";
import { matchesSyntax } from "../src/syntax.ts";

test("formats hover syntax and escapes HTML outside code spans", () => {
  expect(linkedSyntax("auto")).toBe("`auto`");
  expect(linkedSyntax("<length>")).toContain("[spec](");
  expect(linkedSyntax("<constructor>")).toContain("Values/constructor");
  expect(linkedSyntax("<constructor>")).not.toContain("[spec](");
  expect(escapeHoverProse("A <tag> and `<code>`")).toBe("A &lt;tag> and `<code>`");
});

test("type links ignore inherited object properties", () => {
  expect(specUrlForType("constructor")).toBeUndefined();
  expect(mdnUrlForType("constructor")).toBe(
    "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/constructor",
  );
});

test("reads only complete CSS string tokens as registration syntax", () => {
  expect(registrationSyntax(String.raw`/* before */ "\3c length\3e" /* after */`)).toBe("<length>");
  expect(registrationSyntax(String.raw`"<length>\"`)).toBeUndefined();
  expect(registrationSyntax('"<length>" extra')).toBeUndefined();
  expect(registrationSyntax("<length>")).toBeUndefined();
});

test("suggests components for a single insertion, deletion, or substitution", () => {
  for (const typo of ["<lengt>", "<lengthh>", "<lengtx>"]) {
    expect(propertySyntaxError(typo)).toContain("Did you mean <length>?");
  }

  expect(propertySyntaxError("<lenght>")).not.toContain("Did you mean <length>?");
});

test.each([
  "<length>",
  "<length> | auto",
  "<color>#",
  "<transform-list>",
  "small | large",
  "*",
  String.raw`foo\|bar`,
])("accepts property syntax %s", (syntax) => expect(propertySyntaxError(syntax)).toBeUndefined());

test.each([
  ["<colour>", "<color>"],
  ["<length-percent>", "Unknown syntax component"],
  ["<transform-list>+", "multiplier"],
  ["<length> | *", "alone"],
  ["inherit", "Reserved"],
  [String.raw`\69 nherit`, "Reserved"],
  ["", "empty"],
  ["<length> |", "Invalid"],
])("rejects property syntax %s", (syntax, reason) => {
  expect(propertySyntaxError(syntax)).toContain(reason);
  expect(matchesSyntax(syntax, "red")).toEqual({ ok: true, skipped: true });
});

test("matches basic data types", () => {
  expect(matchesSyntax("<length>", "4px").ok).toBe(true);
  expect(matchesSyntax("<length>", "red").ok).toBe(false);
  expect(matchesSyntax("<color>", "#fff").ok).toBe(true);
  expect(matchesSyntax("<color>", "10px").ok).toBe(false);
  expect(matchesSyntax("<integer>", "3.5").ok).toBe(false);
});

test("handles alternations, multipliers, and keywords", () => {
  expect(matchesSyntax("<length> | <percentage>", "50%").ok).toBe(true);
  expect(matchesSyntax("<length>+", "4px 8px").ok).toBe(true);
  expect(matchesSyntax("<length>#", "4px, 8px").ok).toBe(true);
  expect(matchesSyntax("small | large", "small").ok).toBe(true);
  expect(matchesSyntax("small | large", "huge").ok).toBe(false);
  expect(matchesSyntax("<length>", "auto")).toEqual({ ok: false, skipped: false });
  expect(matchesSyntax("<length> | auto", "auto")).toEqual({ ok: true, skipped: false });
});

test("skips what can't be checked statically", () => {
  expect(matchesSyntax("*", "anything at all").skipped).toBe(true);
  expect(matchesSyntax("<length>", "var(--x)").skipped).toBe(true);
  expect(matchesSyntax("<length>", "env(safe-area-inset-top)").skipped).toBe(true);
  expect(matchesSyntax("<length>", "inherit").skipped).toBe(true);
  // A skipped value never counts as a failure.
  expect(matchesSyntax("<length>", "var(--x)").ok).toBe(true);

  for (const value of [
    "attr(data-size)",
    "if(style(--x: 1): 2px)",
    "inherit(foo)",
    "calc(1px + var(--x))",
  ]) {
    expect(matchesSyntax("<length>", value)).toEqual({ ok: true, skipped: true });
  }

  expect(matchesSyntax("<unknown-cssdoc-type>", "anything")).toEqual({ ok: true, skipped: true });
});

test.each([
  ["<length>", "calc(1px + 2px)", true],
  ["<color>", "rgb(0 0 0)", true],
  ["<length>", "rgb(0 0 0)", false],
  ["<color>", "color-mix(in oklch, red, blue)", true],
  ["<color>", "oklch(70% 0.1 200)", true],
  ["<color>", "rgb(from red r g b)", true],
  ["<length>", "round(10px, 3px)", true],
  ["<color>", "light-dark(#fff, #000)", true],
])("checks modern values for %s: %s", (syntax, value, ok) => {
  expect(matchesSyntax(syntax, value)).toEqual({ ok, skipped: false });
});

test.each([
  ["<url>", "url(foo.png)"],
  ["<url>", 'url("foo.png")'],
  ["<image>", "url(a.png)"],
  ["<image>", "image-set(url(a.png) 1x)"],
  ["<color>", "oklch(from red l c h)"],
  ["<color>", "hsl(from red h s l / alpha)"],
  ["<color>", "hwb(from red h w b)"],
  ["<color>", "lab(from red l a b)"],
  ["<color>", "oklab(from red l a b)"],
  ["<color>", "lch(from red l c h)"],
  ["<color>", "rgb(from red b g r)"],
  ["<color>", "color(from red srgb r g b)"],
  ["<color>", "color(from red xyz x y z / 0.5)"],
  ["<color>", "color(from red srgb r g b / r)"],
  ["<color>", "color(from red --brand foo bar baz)"],
  ["<color>", "alpha(from red / alpha)"],
  ["<color>", "jzczhz(from red jz cz hz)"],
  ["<color>", "oklch(from red calc(l + 0.1) c h)"],
  ["<color>", "lab(from oklch(0.5 0.1 200) l a b)"],
])("checks %s with %s and accepts it", (syntax, value) => {
  expect(matchesSyntax(syntax, value)).toEqual({ ok: true, skipped: false });
});

test.each([
  "rgb(from red h s l)",
  "oklch(from red r g b)",
  "hsl(from red h w b)",
  "color(from red srgb x y z)",
  "color(from red xyz r g b)",
])("rejects another color function's channel keywords in %s", (value) => {
  expect(matchesSyntax("<color>", value)).toEqual({ ok: false, skipped: false });
});

test("rejects channel keywords outside relative color syntax", () => {
  expect(matchesSyntax("<color>", "oklch(l c h)")).toEqual({ ok: false, skipped: false });
  expect(matchesSyntax("<color>", "oklch(from red 1px c h)")).toEqual({
    ok: false,
    skipped: false,
  });
  expect(matchesSyntax("<color>", "rgb(from rgb(0 0 0) r g 5px)")).toEqual({
    ok: false,
    skipped: false,
  });
});

test.each([
  ["<color>", "contrast-color(red)", "placeholder grammar"],
  ["<integer>", "sibling-index()", "function the lexer doesn't define"],
  ["<color>", "-webkit-focus-ring-color", "vendor-prefixed keyword"],
  ["<image>", "-webkit-linear-gradient(red, blue)", "vendor-prefixed function"],
])("skips %s with %s (%s)", (syntax, value) => {
  expect(matchesSyntax(syntax, value)).toEqual({ ok: true, skipped: true });
});

test("still reports mismatches that don't involve an uncheckable function", () => {
  expect(matchesSyntax("<length>", "rgb(0 0 0)")).toEqual({ ok: false, skipped: false });
  expect(matchesSyntax("<color>", "10px")).toEqual({ ok: false, skipped: false });
});

test.each([
  ["<length>", String.raw`\76 ar(--x)`],
  ["<length>", String.raw`calc(\76 ar(--x) + 1px)`],
  ["<length>", "VAR(--x)"],
])("skips the escaped or uppercase substitution function in %s with %s", (syntax, value) => {
  expect(matchesSyntax(syntax, value)).toEqual({ ok: true, skipped: true });
});
