/**
 * Generate native regex capture types and validate required shared identifier fragments.
 *
 * @module
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { parseRegExpLiteral, visitRegExpAST, type AST } from "@eslint-community/regexpp";

import { PATTERN_DEFINITIONS, type UnifiedPatternDef } from "../../packages/regex/src/index.ts";
import {
  localCaptureMaps,
  localCaptureTargets,
  namedCaptureNames,
  validateSharedCaptureAssertions,
} from "./regex-local.mts";

/** Holds native pattern definitions needed by capture-map generation. */
type Registry = Readonly<Record<string, Pick<UnifiedPatternDef, "regex">>>;

/** Default generated capture-map destination. */
const TARGET = fileURLToPath(
  new URL("../../packages/regex/src/generated/capture-names.ts", import.meta.url),
);
/** Selects shared identifier fragments whose capture shapes must remain aligned. */
const IDENTIFIER_FRAGMENTS: Readonly<
  Record<string, "outer" | "first-nested" | "dimension-unit" | "property-suffix">
> = {
  CSS_IDENTIFIER: "outer",
  CSSDOC_COMPONENT_REF: "first-nested",
  CSSDOC_PART_NAME: "outer",
  CSSDOC_CSSSTATE_NAME: "outer",
  CSSDOC_VARIANT_NAME: "outer",
  CSSDOC_MODIFIER_NAME: "outer",
  CSS_DIMENSION: "dimension-unit",
  CSS_PROPERTY_NAME: "property-suffix",
  CSSDOC_CSSPROP_NAME: "property-suffix",
};

/** Selects the dimension boundary, numeric capture, and unit capture from a pattern. */
function dimensionElements(
  name: string,
  ast: AST.RegExpLiteral,
): readonly [AST.Element, AST.Element, AST.Element] {
  const { alternatives } = ast.pattern;
  const elements = alternatives[0]?.elements;
  if (alternatives.length !== 1 || elements?.length !== 3) {
    throw new Error(`${name}: expected a dimension boundary, numeric capture, and unit capture`);
  }
  const [boundary, value, unit] = elements;
  return [boundary, value, unit];
}

/** Validates the lookbehind that separates a dimension's number from its unit. */
function assertDimensionBoundary(name: string, boundary: AST.Element): void {
  if (boundary.type !== "Assertion" || boundary.kind !== "lookbehind" || !boundary.negate) {
    throw new Error(`${name}: expected a dimension boundary, numeric capture, and unit capture`);
  }
}

/** Validates and returns the unit capture in a dimension pattern. */
function dimensionUnitCapture(
  name: string,
  value: AST.Element,
  unit: AST.Element,
): AST.CapturingGroup {
  if (
    value.type !== "CapturingGroup" ||
    unit.type !== "CapturingGroup" ||
    unit.alternatives.length !== 1
  ) {
    throw new Error(`${name}: expected a dimension boundary, numeric capture, and unit capture`);
  }
  return unit;
}

/** Extracts the required unit fragment from a dimension pattern. */
function dimensionFragment(name: string, ast: AST.RegExpLiteral): string {
  const [boundary, value, unit] = dimensionElements(name, ast);
  assertDimensionBoundary(name, boundary);
  const unitCapture = dimensionUnitCapture(name, value, unit);
  return unitCapture.alternatives[0].raw;
}

/** Validates and returns the sole outer capture of a reference pattern. */
function outerCapture(name: string, ast: AST.RegExpLiteral): AST.CapturingGroup {
  const { alternatives } = ast.pattern;
  const outer = alternatives[0]?.elements[0];
  if (
    alternatives.length !== 1 ||
    alternatives[0].elements.length !== 1 ||
    outer?.type !== "CapturingGroup" ||
    outer.alternatives.length !== 1
  ) {
    throw new Error(
      `${name}: expected a single outer capture at pattern.alternatives[0].elements[0]`,
    );
  }
  return outer;
}

/** Extracts the identifier suffix from a custom-property capture. */
function propertyFragment(name: string, selected: AST.CapturingGroup): string {
  const [prefix, ...identifier] = selected.alternatives[0].elements;
  if (
    prefix?.type !== "Quantifier" ||
    prefix.min !== 0 ||
    prefix.max !== 1 ||
    prefix.element.type !== "CapturingGroup" ||
    prefix.element.alternatives.length !== 1 ||
    prefix.element.alternatives[0].raw !== "--" ||
    identifier.length !== 2 ||
    identifier[0].type !== "CharacterClass" ||
    identifier[1].type !== "Quantifier"
  ) {
    throw new Error(
      `${name}: expected an optional custom-property capture followed by an identifier`,
    );
  }
  return identifier.map((element) => element.raw).join("");
}

/** Extracts the identifier fragment selected by the shared pattern metadata. */
function identifierFragment(name: string, ast: AST.RegExpLiteral): string {
  visitRegExpAST(ast, {
    onGroupEnter(group) {
      if (group.modifiers) {
        throw new Error(`${name}: inline flag modifiers aren't supported by identifier checks`);
      }
    },
  });
  if (IDENTIFIER_FRAGMENTS[name] === "dimension-unit") return dimensionFragment(name, ast);
  const outer = outerCapture(name, ast);
  const selected =
    IDENTIFIER_FRAGMENTS[name] === "first-nested" ? outer.alternatives[0].elements[0] : outer;
  if (selected?.type !== "CapturingGroup" || selected.alternatives.length !== 1) {
    throw new Error(
      `${name}: expected the first nested capture inside the outer reference capture`,
    );
  }
  if (IDENTIFIER_FRAGMENTS[name] === "property-suffix") {
    return propertyFragment(name, selected);
  }
  return selected.alternatives[0].raw;
}

/** Returns the matching flags supported by the identifier-fragment comparison. */
function matchingFlags(flags: AST.Flags): string {
  return [
    flags.ignoreCase ? "i" : "",
    flags.multiline ? "m" : "",
    flags.dotAll ? "s" : "",
    flags.unicode ? "u" : "",
    flags.unicodeSets ? "v" : "",
  ].join("");
}

/** Ensures designated patterns preserve the canonical identifier fragment and flags. */
function validateIdentifiers(asts: ReadonlyMap<string, AST.RegExpLiteral>): void {
  const canonical = asts.get("CSS_IDENTIFIER");
  if (!canonical) {
    throw new Error("CSS_IDENTIFIER: missing native regex for the canonical fragment");
  }
  const expected = identifierFragment("CSS_IDENTIFIER", canonical);
  const expectedFlags = matchingFlags(canonical.flags);
  for (const name of Object.keys(IDENTIFIER_FRAGMENTS)) {
    const ast = asts.get(name);
    if (!ast) throw new Error(`${name}: missing native regex for the identifier fragment`);
    const actual = identifierFragment(name, ast);
    const actualFlags = matchingFlags(ast.flags);
    if (actual !== expected) {
      throw new Error(
        `${name}: identifier fragment differs from CSS_IDENTIFIER\nExpected: ${expected}\nActual: ${actual}`,
      );
    }
    if (actualFlags !== expectedFlags) {
      throw new Error(
        `${name}: identifier flags differ from CSS_IDENTIFIER\nExpected: ${JSON.stringify(expectedFlags)}\nActual: ${JSON.stringify(actualFlags)}`,
      );
    }
  }
}

/** Render a deterministic capture map in-process after validating required shared fragments. */
export function generateCaptureNames(definitions: Registry = PATTERN_DEFINITIONS): string {
  const asts = new Map<string, AST.RegExpLiteral>();
  const entries: string[] = [];
  for (const key of Object.keys(definitions).toSorted()) {
    const { regex } = definitions[key];
    if (!regex) continue;
    const ast = parseRegExpLiteral(regex, { ecmaVersion: 2025 });
    asts.set(key, ast);
    const names = namedCaptureNames(ast);
    if (names.length > 0) {
      entries.push(
        `  ${JSON.stringify(key)}: ${[...names].map((name) => JSON.stringify(name)).join(" | ")};`,
      );
    }
  }
  validateIdentifiers(asts);
  const source = `// Generated by vp run sync:regex. Don't edit by hand.

/** Named captures derived from native regex literals. */
export interface CaptureNames {
${entries.join("\n")}
}
`;
  return source;
}

/** Apply workspace formatting only at the CLI boundary. */
export function formatCaptureMap(source: string, target: string): string {
  return execFileSync("vp", ["fmt", "--stdin-filepath", target], {
    input: source,
    encoding: "utf8",
  });
}

/** Rejects unexpected generated maps and reports stale orphan maps in check mode. */
function validateOrphanMaps(orphans: readonly string[], check: boolean): void {
  for (const path of orphans) {
    if (!readFileSync(path, "utf8").startsWith("// Generated by vp run sync:regex.")) {
      throw new Error(`Refusing to remove an unrecognized capture map at ${path}`);
    }
    if (check) throw new Error(`Orphan regex capture map at ${path}; run \`vp run sync:regex\``);
  }
}

/** Writes generated maps or verifies that existing files exactly match them. */
function writeCaptureMaps(outputs: ReadonlyMap<string, string>, check: boolean): void {
  for (const [output, contents] of outputs) {
    if (check) {
      if (!existsSync(output) || readFileSync(output, "utf8") !== contents) {
        throw new Error(
          `Regex capture types are missing or stale at ${output}; run \`vp run sync:regex\``,
        );
      }
    } else {
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, contents);
    }
  }
}

/** Validate shared fragments and write or read-only check the generated capture map. */
export function syncRegex(
  check: boolean,
  target: string = TARGET,
  definitions: Registry = PATTERN_DEFINITIONS,
  root?: string,
  format: (source: string, target: string) => string = formatCaptureMap,
): void {
  if (target === TARGET) {
    validateSharedCaptureAssertions(fileURLToPath(new URL("../..", import.meta.url)), definitions);
  }
  const source = format(generateCaptureNames(definitions), target);
  const outputs = new Map([[target, source]]);
  const localRoot =
    root ?? (target === TARGET ? fileURLToPath(new URL("../..", import.meta.url)) : undefined);
  if (localRoot) {
    for (const [localTarget, names] of localCaptureMaps(localRoot)) {
      const entries = Object.keys(names)
        .toSorted()
        .map(
          (key) =>
            `  ${JSON.stringify(key)}: ${names[key].map((name) => JSON.stringify(name)).join(" | ")};`,
        );
      const localSource = `// Generated by vp run sync:regex. Don't edit by hand.

/** Named captures from this owner's local native declarations. */
export interface CaptureNames {
${entries.join("\n")}
}
`;
      outputs.set(localTarget, format(localSource, localTarget));
    }
  }
  const orphans = localRoot
    ? localCaptureTargets(localRoot).filter((path) => !outputs.has(path))
    : [];
  validateOrphanMaps(orphans, check);
  writeCaptureMaps(outputs, check);
  if (!check) for (const path of orphans) unlinkSync(path);
}

if (import.meta.main) {
  syncRegex(process.argv.includes("--check"));
}
