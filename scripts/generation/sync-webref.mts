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

import { PROPERTY_SYNTAX_COMPONENT_NAMES } from "../../packages/spec/src/index.ts";

/** Webref CSS feature metadata. */
const Feature = type({ name: "string", href: "string", "syntax?": "string", "for?": "string[]" });
/** Webref CSS types and functions. */
const CssData = type({ types: Feature.array(), functions: Feature.array() });
/** Webref element metadata. */
const Element = type({ name: "string", "obsolete?": "boolean" });
/** Webref element list. */
const ElementData = type({ elements: Element.array() });
/** Package metadata needed for provenance. */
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

/** Resolver for installed webref packages. */
const require = createRequire(import.meta.url);
/** Repository root for generated output. */
const root = fileURLToPath(new URL("../..", import.meta.url));
/** Types css-tree already matches at the token level, which webref's grammar can't express. */
const NATIVE_TYPES = new Set(["url"]);
/**
 * Channel keywords each color function accepts in relative color syntax, alpha included. Webref
 * leaves them out of the channel slots, so `oklch(from red l c h)` would otherwise fail.
 */
const RELATIVE_CHANNELS: Record<string, string> = {
  rgb: "r | g | b | alpha",
  rgba: "r | g | b | alpha",
  hsl: "h | s | l | alpha",
  hsla: "h | s | l | alpha",
  hwb: "h | w | b | alpha",
  lab: "l | a | b | alpha",
  oklab: "l | a | b | alpha",
  lch: "l | c | h | alpha",
  oklch: "l | c | h | alpha",
  ictcp: "i | ct | cp | alpha",
  jzazbz: "jz | az | bz | alpha",
  jzczhz: "jz | cz | hz | alpha",
  alpha: "alpha",
};
/**
 * Relative `color()` forms, one per kind of color space, since the channel keywords depend on it.
 * Custom spaces name their channels in `@color-profile`, so any identifier is accepted there.
 */
const COLOR_RELATIVE_FORMS = [
  ["<predefined-rgb>", "r | g | b | alpha", "{3}"],
  ["<xyz-space>", "x | y | z | alpha", "{3}"],
  ["<dashed-ident>", "<ident>", "+"],
].map(
  ([space, channels, count]) =>
    `color( from <color> ${space} [ <number> | <percentage> | none | ${channels} ]${count} [ / [ <alpha-value> | none | ${channels} ] ]? )`,
);
/** The origin color in relative color syntax, which webref marks optional in most functions. */
const FROM = /\[\s*from <color>\s*\]\?|from <color>/u;
/** The function a grammar defines, such as `oklch` in `oklch( ... )`. */
const FUNCTION_NAME = /^\s*(?<name>[a-z][a-z0-9-]*)\(/u;
/** Spec placeholder keywords such as `tbd-fg`, which no real value uses. */
const PLACEHOLDER = /(?<![\w-])tbd-/u;

/**
 * Adds a relative color form to a color function grammar. The added form requires `from` and
 * accepts the function's own channel keywords wherever `none` is allowed.
 */
function withRelativeColor(syntax: string): string {
  if (!FROM.test(syntax)) return syntax;
  const name = FUNCTION_NAME.exec(syntax)?.groups?.name ?? "";
  if (name === "color") return `[ ${[syntax, ...COLOR_RELATIVE_FORMS].join(" | ")} ]`;
  const channels = RELATIVE_CHANNELS[name];
  if (!channels) {
    throw new Error(`Add relative color channel keywords for ${name || syntax} in sync-webref.mts`);
  }
  const relative = syntax
    .replace(FROM, "from <color>")
    .replaceAll(/(?<![\w-])none(?![\w-])/gu, `none | ${channels}`);
  return relative === syntax ? syntax : `[ ${syntax} | ${relative} ]`;
}

/** Orders generated object keys deterministically. */
const ordered = <T,>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The grammar, spec links, and placeholder functions reachable from the property syntax names. */
interface Closure {
  syntax: Record<string, string>;
  links: Record<string, string>;
  unverified: Set<string>;
}

/** Selects an unscoped definition, or one belonging to a reachable grammar type. */
function reachableFeature(
  name: string,
  features: WebrefInput["css"]["types"],
  names: ReadonlySet<string>,
): WebrefInput["css"]["types"][number] | undefined {
  const matches = features.filter((feature) => feature.name === name);
  return (
    matches.find((item) => !item.for?.length) ??
    matches.find((item) =>
      item.for?.some((scope) =>
        names.has(scope.startsWith("<") && scope.endsWith(">") ? scope.slice(1, -1) : scope),
      ),
    )
  );
}

/** Collects one feature's grammar and queues its referenced types. */
function collectFeatureSyntax(
  name: string,
  syntax: string | undefined,
  expandNative: boolean,
  state: Closure & { names: Set<string>; queue: string[] },
): void {
  if (!syntax || (!expandNative && NATIVE_TYPES.has(name))) return;
  if (PLACEHOLDER.test(syntax) && name.endsWith("()")) state.unverified.add(name.slice(0, -2));
  const definition = withRelativeColor(syntax);
  state.syntax[name] = definition;
  definitionSyntax.walk(definitionSyntax.parse(definition), (node) => {
    const reference = node.type === "Type" ? node.name : undefined;
    if (!reference || state.names.has(reference)) return;
    state.names.add(reference);
    state.queue.push(reference);
  });
}

/**
 * Walks the grammar from the registered-property component names. With `expandNative`, it also
 * walks into types css-tree matches itself, such as `url`, so their parts still get spec links.
 */
function closure(input: WebrefInput, expandNative: boolean): Closure {
  const unverified = new Set<string>();
  const features = [...input.css.types, ...input.css.functions];
  const names = new Set(PROPERTY_SYNTAX_COMPONENT_NAMES);
  const syntax: Record<string, string> = {};
  const links: Record<string, string> = {};
  const queue = [...names];
  const state = { syntax, links, unverified, names, queue };
  const processed = new Set<string>();
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const name of queue) {
      if (processed.has(name)) continue;
      const feature = reachableFeature(name, features, names);
      if (!feature) continue;
      progressed = true;
      processed.add(name);
      links[name] = feature.href;
      collectFeatureSyntax(name, feature.syntax, expandNative, state);
    }
  }
  return { syntax, links, unverified };
}

/** Computes the grammar closure rooted at the registered-property component names. */
export function generateWebref(input: WebrefInput): Record<string, string> {
  const { syntax, unverified } = closure(input, false);
  const { links } = closure(input, true);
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
    "packages/spec/src/generated/html-elements.ts": `${header}/** Standard HTML element names from the pinned Webref snapshot, for element constraints and completions. */\nexport const KNOWN_ELEMENTS: readonly string[] = ${JSON.stringify([...known].sort(), null, 2)};\n/** Obsolete HTML element names from the same snapshot; accepted for recognition but diagnosed separately. */\nexport const OBSOLETE_ELEMENTS: readonly string[] = ${JSON.stringify([...obsolete].sort(), null, 2)};\n`,
  };
}

/** Reads the pinned packages and generates or verifies the checked-in files. */
export function syncWebref(check: boolean, outputRoot: string = root): boolean {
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
    const target = join(outputRoot, path);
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
