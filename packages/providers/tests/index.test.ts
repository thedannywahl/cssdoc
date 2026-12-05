import { createIndex, cssValueSites } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  checkPropertyAssignments,
  checkPropertyUsage,
  completeFunctions,
  customPropertyReferenceSites,
  definitionForClass,
  definitionForCustomProperty,
  definitionForFunction,
  hoverForFunction,
  resolveRuleSeverities,
} from "../src/index.ts";

const source = `
/** @component widget
 * @function --scale - Scale a value.
 */
@property --size { syntax: "<length>"; inherits: false; initial-value: 1px; }
@function --scale(--value <number>) returns <number> { result: var(--value); }
.widget { --size: 2px; }
`;
const index = createIndex(source, { file: "widget.css" });

test("provides function completions, hover, and source definitions", () => {
  expect(completeFunctions(index).map((item) => item.label)).toContain("--scale");
  expect(hoverForFunction("--scale", index)?.contents).toContain("Scale a value.");
  expect(definitionForFunction("--scale", index)?.file).toBe("widget.css");
  expect(definitionForFunction("--missing", index)).toBeUndefined();
  expect(definitionForCustomProperty("--size", index)?.file).toBe("widget.css");
  expect(definitionForCustomProperty("--missing", index)).toBeUndefined();
  expect(definitionForClass("widget", "widget", index)?.file).toBe("widget.css");
});

test("custom property reference sites handle dialect comments without changing CSS defaults", () => {
  const dialectSource = "// var(--hidden) url(\r\nvar(--visible)";

  expect(customPropertyReferenceSites(dialectSource, true)).toEqual([
    { name: "--visible", start: dialectSource.indexOf("--visible") },
  ]);
  expect(customPropertyReferenceSites("// var(--visible)")).toEqual([
    { name: "--visible", start: 7 },
  ]);
  expect(customPropertyReferenceSites("// var(--hidden)", true)).toEqual([]);
});

test("property diagnostics respect severity for assignments and fallback values", () => {
  const sites = cssValueSites(".widget { --size: red; width: var(--size, red); }");
  const errors = resolveRuleSeverities({
    "invalid-property-value": "error",
    "invalid-fallback-value": "error",
  });

  expect(checkPropertyAssignments(sites.assignments, index, errors)).toMatchObject([
    { rule: "invalid-property-value", severity: "error" },
  ]);
  expect(checkPropertyUsage(sites.usages, index, {}, errors)).toMatchObject([
    { rule: "invalid-fallback-value", severity: "error" },
  ]);

  const disabled = resolveRuleSeverities({
    "invalid-property-value": "off",
    "invalid-fallback-value": "off",
  });

  expect(checkPropertyAssignments(sites.assignments, index, disabled)).toEqual([]);
  expect(checkPropertyUsage(sites.usages, index, {}, disabled)).toEqual([]);
});

test("invalid registration syntax doesn't cascade into assignment or fallback diagnostics", () => {
  const invalid = createIndex(`/** @component widget - A widget. */
@property --size { syntax: "<colour>"; inherits: false; initial-value: red; }
.widget { --size: red; width: var(--size, red); }`);
  const sites = cssValueSites(".widget { --size: red; width: var(--size, red); }");

  expect(checkPropertyAssignments(sites.assignments, invalid)).toEqual([]);
  expect(checkPropertyUsage(sites.usages, invalid, {})).toEqual([]);
});

test("unquoted registration syntax doesn't cause cascading value diagnostics", () => {
  const invalid = createIndex(`/** @component widget - A widget. */
@property --size { syntax: <length>; inherits: false; initial-value: red; }
.widget { --size: red; width: var(--size, red); }`);
  const sites = cssValueSites(".widget { --size: red; width: var(--size, red); }");

  expect(checkPropertyAssignments(sites.assignments, invalid)).toEqual([]);
  expect(checkPropertyUsage(sites.usages, invalid, {})).toEqual([]);
});
