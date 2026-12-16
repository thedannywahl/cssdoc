import type { CssDocIndex } from "@cssdoc/index";
import { CSS_CLASS_ATTRIBUTE_SELECTOR, DOT_CHAR, type NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";

/** The `--custom-property` under `offset`, if any. */
export function propertyAt(
  text: string,
  offset: number,
): { name: string; start: number; end: number } | undefined {
  const CUSTOM_PROPERTY: RegExp = /--[\w-]+/gu;
  for (const m of text.matchAll(CUSTOM_PROPERTY)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (offset >= start && offset <= end) return { name: m[0], start, end };
  }
  return undefined;
}

/** Removes one leading class-selector dot. */
const stripLeadingDot = (s: string): string => (s.startsWith(DOT_CHAR) ? s.slice(1) : s);
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures CSS class selector names while excluding decimal fragments. */
const CSS_CLASS_TOKEN = /(?<!\d)\.(?<name>[\w\-]+)/gu as NamedRegExp<
  LocalCaptureNames["service/selectors.CSS_CLASS_TOKEN"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** The CSS class name under `offset` in a stylesheet — a `.name` selector token — else undefined. The
 *  `(?<!\d)` guard keeps decimals like `0.5em` from looking like a `.5em` class. */
export function cssClassTokenAt(text: string, offset: number): string | undefined {
  for (const m of text.matchAll(CSS_CLASS_TOKEN)) {
    const dot = m.index ?? 0;
    if (offset >= dot && offset <= dot + m[0].length) return m[1];
  }
  return undefined;
}

/** Resolve a bare CSS class token to the component that owns it: its base, a modifier, or a member. */
export function resolveCssClass(
  token: string,
  index: CssDocIndex,
): { base: string; token: string } | undefined {
  if (index.componentForClass(token)) return { base: token, token };
  const classes = index.entries.flatMap((entry) => (entry.className ? [entry.className] : []));
  const modOwner = classes.find((name) => index.isModifier(stripLeadingDot(name), token));
  if (modOwner) return { base: stripLeadingDot(modOwner), token };
  // A part/element/state selector — attribute it to the component whose base is the longest prefix.
  const owner = classes
    .filter((name) => token.startsWith(stripLeadingDot(name)))
    .toSorted((a, b) => stripLeadingDot(b).length - stripLeadingDot(a).length)[0];
  return owner === undefined ? undefined : { base: stripLeadingDot(owner), token };
}
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Reuses the shared class-attribute selector pattern. */
const CLASS_ATTR_SELECTOR = new RegExp(
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  "gu",
) as typeof CSS_CLASS_ATTRIBUTE_SELECTOR;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** The `[class OP="value"]` attribute selector under `offset` (its operator, value, and start), if any. */
export function cssClassAttrSelectorAt(
  text: string,
  offset: number,
): { op: string; value: string; start: number } | undefined {
  for (const m of text.matchAll(CLASS_ATTR_SELECTOR)) {
    if (m[4] !== undefined) continue;
    const start = m.index ?? 0;
    if (offset >= start && offset <= start + m[0].length) {
      return { op: m[1], value: m[2] ?? m[3] ?? "", start };
    }
  }
  return undefined;
}

/** The first documented component class in the selector segment ending at `before` (its base class). */
export function baseComponentInSelector(
  text: string,
  before: number,
  index: CssDocIndex,
): string | undefined {
  const boundary = Math.max(
    text.lastIndexOf("{", before),
    text.lastIndexOf("}", before),
    text.lastIndexOf(";", before),
    text.lastIndexOf(",", before),
    text.lastIndexOf("\n", before),
  );
  const segment = text.slice(boundary + 1, before);
  for (const m of segment.matchAll(CSS_CLASS_TOKEN)) {
    if (index.componentForClass(m[1])) return m[1];
  }
  return undefined;
}

/** Derives a sibling record name from a token and component prefix. */
function siblingNameFromToken(
  token: string,
  className: string,
  componentName: string | undefined,
): string | undefined {
  const own = stripLeadingDot(className);
  const prefix =
    componentName && own.endsWith(componentName)
      ? own.slice(0, own.length - componentName.length)
      : "";
  if (prefix === "" || !token.startsWith(prefix)) return undefined;
  return token.slice(prefix.length);
}

/** Finds the projected base class for a named sibling component. */
function projectSiblingClass(name: string, project: CssDocIndex): string | undefined {
  const target = project.entries.find((entry) => entry.kind === "component" && entry.name === name);
  return target?.className ? stripLeadingDot(target.className) : undefined;
}

/**
 * A class token that isn't a member of `perFile`'s component but names a sibling component in `project`
 * — mask-aware: the reference wears this file's own prefix (e.g. the projected `aaaa` for `${p}`), so
 * stripping it should leave a known component name. Returns that sibling's own base class (in `project`).
 */
export function siblingComponentClass(
  token: string,
  perFile: CssDocIndex,
  project: CssDocIndex,
): string | undefined {
  for (const e of perFile.entries) {
    if (e.kind !== "component" || !e.className) continue;
    const name = siblingNameFromToken(token, e.className, e.name);
    if (name === undefined) continue;
    const targetClass = projectSiblingClass(name, project);
    if (targetClass) return targetClass;
  }
  return undefined;
}
