/**
 * Generate the spec data used by cssdoc from pinned webref packages.
 *
 * @module
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { definitionSyntax } from "css-tree";

import { PROPERTY_SYNTAX_COMPONENT_NAMES } from "../packages/spec/src/index.ts";

const Feature = type({ name: "string", href: "string", "syntax?": "string", "for?": "string[]" });
const CssData = type({ types: Feature.array(), functions: Feature.array() });
const Element = type({ name: "string", "obsolete?": "boolean" });
const ElementData = type({ elements: Element.array() });
const PackageData = type({ version: "string" });

/** Input needed to generate the published data. */
export interface WebrefInput {
  css: {
    types: Array<{ name: string; href: string; syntax?: string; for?: string[] }>;
    functions: Array<{ name: string; href: string; syntax?: string; for?: string[] }>;
  };
  elements: Array<{ name: string; obsolete?: boolean }>;
  cssVersion: string;
  elementsVersion: string;
}

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("..", import.meta.url));
/** Types css-tree already matches at the token level, which webref's grammar can't express. */
const NATIVE_TYPES = new Set(["url"]);
/** Channel keywords allowed in place of a channel value in relative color syntax. */
const RELATIVE_CHANNELS = "r | g | b | h | s | l | w | a | c | x | y | z | alpha";
/** The optional origin color webref writes in each color function. */
const OPTIONAL_FROM = /\[\s*from <color>\s*\]\?/u;
/** Spec placeholder keywords such as `tbd-fg`, which no real value uses. */
const PLACEHOLDER = /(?<![\w-])tbd-/u;

/**
 * Adds a relative-color alternative to a color function grammar. Webref marks `from <color>` as
 * optional but leaves channel keywords out of the channel slots, so `oklch(from red l c h)` would
 * fail. The added form requires `from` and accepts a channel keyword wherever `none` is allowed.
 */
function withRelativeColor(syntax: string): string {
  if (!OPTIONAL_FROM.test(syntax)) return syntax;
  const relative = syntax
    .replace(OPTIONAL_FROM, "from <color>")
    .replaceAll(/(?<![\w-])none(?![\w-])/gu, `none | ${RELATIVE_CHANNELS}`)
    // `color()` keeps its channel slots in a shared type, so spell them out here.
    .replace(
      "<colorspace-params>",
      `[ [ <predefined-rgb> | <xyz-space> ] [ <number> | <percentage> | none | ${RELATIVE_CHANNELS} ]{3} | <dashed-ident> [ <number> | <percentage> | none | ${RELATIVE_CHANNELS} ]+ ]`,
    );
  return `[ ${syntax} | ${relative} ]`;
}

const ordered = <T,>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** Computes the grammar closure rooted at the registered-property component names. */
export function generateWebref(input: WebrefInput): Record<string, string> {
  const unverified = new Set<string>();
  const features = [...input.css.types, ...input.css.functions];
  const names = new Set(PROPERTY_SYNTAX_COMPONENT_NAMES);
  const syntax: Record<string, string> = {};
  const links: Record<string, string> = {};
  const queue = [...names];
  const processed = new Set<string>();
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const name of queue) {
      if (processed.has(name)) continue;
      const matches = features.filter((feature) => feature.name === name);
      const feature =
        matches.find((item) => !item.for?.length) ??
        matches.find((item) =>
          item.for?.some((scope) =>
            names.has(scope.startsWith("<") && scope.endsWith(">") ? scope.slice(1, -1) : scope),
          ),
        );
      if (!feature) continue;
      progressed = true;
      processed.add(name);
      links[name] = feature.href;
      if (!feature.syntax || NATIVE_TYPES.has(name)) continue;
      // Keep a placeholder grammar so references to it resolve, and list the function so a value
      // that doesn't match it is skipped rather than reported.
      if (PLACEHOLDER.test(feature.syntax) && name.endsWith("()")) {
        unverified.add(name.slice(0, -2));
      }
      const definition = withRelativeColor(feature.syntax);
      syntax[name] = definition;
      definitionSyntax.walk(definitionSyntax.parse(definition), (node) => {
        const reference = node.type === "Type" ? node.name : undefined;
        if (!reference || names.has(reference)) return;
        names.add(reference);
        queue.push(reference);
      });
    }
  }
  for (const name of PROPERTY_SYNTAX_COMPONENT_NAMES) {
    if (!input.css.types.some((feature) => feature.name === name)) {
      throw new Error(`Missing webref property syntax component: ${name}`);
    }
  }
  const known = new Set(input.elements.map((element) => element.name));
  const obsolete = new Set(
    input.elements.filter((element) => element.obsolete).map((element) => element.name),
  );
  const header = `// Generated from @webref/css ${input.cssVersion} and @webref/elements ${input.elementsVersion} (MIT). Do not edit.\n`;
  return {
    "packages/providers/src/generated/css-syntax.ts": `${header}export const CSS_SYNTAX: { types: Record<string, string> } = ${JSON.stringify({ types: ordered(syntax) }, null, 2)};\n\n/** Functions whose spec grammar still uses placeholder keywords, so mismatches can't be trusted. */\nexport const UNVERIFIED_FUNCTIONS: readonly string[] = ${JSON.stringify([...unverified].sort(), null, 2)};\n`,
    "packages/providers/src/generated/css-spec-links.ts": `${header}export const CSS_SPEC_LINKS: Record<string, string> = ${JSON.stringify(ordered(links), null, 2)};\n`,
    "packages/spec/src/generated/html-elements.ts": `${header}export const KNOWN_ELEMENTS: readonly string[] = ${JSON.stringify([...known].sort(), null, 2)};\nexport const OBSOLETE_ELEMENTS: readonly string[] = ${JSON.stringify([...obsolete].sort(), null, 2)};\n`,
  };
}

/** Reads the pinned packages and generates or verifies the checked-in files. */
function syncWebref(check: boolean): boolean {
  const cssDir = dirname(require.resolve("@webref/css"));
  const elementsDir = dirname(require.resolve("@webref/elements"));
  const css = CssData.assert(JSON.parse(readFileSync(join(cssDir, "css.json"), "utf8")));
  const cssPackage = PackageData.assert(
    JSON.parse(readFileSync(join(cssDir, "package.json"), "utf8")),
  );
  const elementsPackage = PackageData.assert(
    JSON.parse(readFileSync(join(elementsDir, "package.json"), "utf8")),
  );
  const elements = readdirSync(elementsDir)
    .filter((name) => name.endsWith(".json") && name !== "package.json")
    .sort()
    .flatMap((name) => {
      const data = ElementData.assert(JSON.parse(readFileSync(join(elementsDir, name), "utf8")));
      return data.elements;
    });
  const files = generateWebref({
    css,
    elements,
    cssVersion: cssPackage.version,
    elementsVersion: elementsPackage.version,
  });
  let valid = true;
  for (const [path, content] of Object.entries(files)) {
    const target = join(root, path);
    if (check) {
      if (readFileSync(target, "utf8") !== content) {
        console.error(`${path} is out of sync; run vp run sync:webref`);
        valid = false;
      }
    } else {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
  }
  return valid;
}

if (import.meta.main && !syncWebref(process.argv.includes("--check"))) process.exitCode = 1;
