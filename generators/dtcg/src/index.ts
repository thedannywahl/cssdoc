/**
 * `@cssdoc/dtcg` — export the declared custom properties as W3C Design Tokens (DTCG). Each `@property`
 * becomes a token with `$value` (its `initial-value`), `$type` (mapped from its `syntax`), and
 * `$description`, grouped by the record that declares it — so properties that double as design tokens
 * interchange with the token ecosystem.
 *
 * @module \@cssdoc/dtcg
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import {
  linkedProseBody,
  mapProseReferences,
  projectPublicInput,
  resolveProseLinks,
  type CssDocIndex,
  type ResolvedProject,
} from "@cssdoc/index";

/** Map a CSS `@property` syntax descriptor to a DTCG `$type`, when there's a clear correspondence. */
const SYNTAX_TO_TYPE: Record<string, string> = {
  "<color>": "color",
  "<length>": "dimension",
  "<length-percentage>": "dimension",
  "<percentage>": "number",
  "<number>": "number",
  "<integer>": "number",
  "<time>": "duration",
  "<angle>": "number",
};

/** Returns the DTCG type mapped from a supported CSS property syntax. */
function dtcgType(syntax: string | undefined): string | undefined {
  return syntax ? SYNTAX_TO_TYPE[syntax.trim()] : undefined;
}

/** A single DTCG token. */
export interface DtcgToken {
  /** The custom property's registration initial value, or an empty string when absent. */
  $value: string;
  /** DTCG type mapped from a recognized CSS syntax, when available. */
  $type?: string;
  /** Authored property description, when present. */
  $description?: string;
}

/** A DTCG token document: a group per record, each holding its custom-property tokens. */
export type DtcgDocument = Record<string, Record<string, DtcgToken>>;

/** Selects the declared custom-property model used by the DTCG adapter. */
type DeclaredProperty = CssDocIndex["entries"][number]["cssPropertiesDeclared"][number];
/** Entry that owns a declared property. */
type Entry = CssDocIndex["entries"][number];

/** Converts one declared custom property into a DTCG token. */
function dtcgToken(
  property: DeclaredProperty,
  entry: Entry,
  configuration: ResolvedProject["configuration"],
): DtcgToken {
  const token: DtcgToken = { $value: property.initialValue ?? "" };
  const type = dtcgType(property.syntax);
  if (type) token.$type = type;
  if (property.description) {
    const body = linkedProseBody(entry, property.description);
    const links =
      body?.links ??
      resolveProseLinks(
        property.description,
        "markdown",
        { workspace: { complete: false, sources: [] } },
        configuration,
      ).links;
    token.$description = mapProseReferences(
      property.description,
      links,
      (text) => text,
      (link) => link.label,
    );
  }
  return token;
}

/** Converts a record's declared properties into a token-name map. */
function recordTokens(
  entry: Entry,
  configuration: ResolvedProject["configuration"],
): Record<string, DtcgToken> {
  const group: Record<string, DtcgToken> = {};
  for (const property of entry.cssPropertiesDeclared) {
    const name = property.name.startsWith("--") ? property.name.slice(2) : property.name;
    group[name] = dtcgToken(property, entry, configuration);
  }
  return group;
}

/**
 * Build a DTCG token document from declared custom properties, grouped by record name. Leading `--`
 * is removed from token names. Missing initial values become empty strings; recognized syntax descriptors
 * supply a `$type`, while unrecognized descriptors leave it out.
 *
 * @param index - Index or project containing records and their declared custom properties.
 * @returns A token document; records without declared properties are omitted.
 * @throws If record names collide or contain a DTCG group path separator.
 */
export function toDtcg(index: CssDocIndex | ResolvedProject): DtcgDocument {
  const root: DtcgDocument = {};
  const configuration = "workspace" in index ? index.configuration : undefined;
  for (const entry of projectPublicInput(index)) {
    if (entry.cssPropertiesDeclared.length === 0) continue;
    if (entry.name.includes(".")) {
      throw new Error(`Invalid DTCG group name "${entry.name}": group names cannot contain ".".`);
    }
    if (Object.hasOwn(root, entry.name)) {
      throw new Error(`Cannot emit DTCG tokens for duplicate record name "${entry.name}".`);
    }
    root[entry.name] = recordTokens(entry, configuration);
  }
  return root;
}

/**
 * Write a pretty-printed token document, creating parent directories as needed.
 *
 * @param options - The source index and optional output path, which defaults to `tokens.json`.
 * @returns The output path.
 * @throws If a filesystem operation fails.
 */
export function writeDtcg(options: { index: CssDocIndex | ResolvedProject; outFile?: string }): {
  /** Path where the token document was written. */
  outFile: string;
} {
  const outFile = options.outFile ?? "tokens.json";
  const tokens = toDtcg(options.index);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, `${JSON.stringify(tokens, null, 2)}\n`);
  return { outFile };
}
