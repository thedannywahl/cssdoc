/**
 * `@cssdoc/cem` — generate a Custom Elements Manifest from the cssdoc model. cssdoc's vocabulary is
 * CEM-aligned (`@property`, `@csspart`, `@cssstate`), so each documented record maps to a declaration
 * carrying `cssProperties`, `cssParts`, and `cssStates` — making the model interoperable with the CEM
 * tooling ecosystem.
 *
 * @module \@cssdoc/cem
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import {
  linkedMarkdownDescription,
  projectPublicInput,
  type CssDocIndex,
  type ResolvedProject,
} from "@cssdoc/index";

/** Removes a leading selector dot to produce a CEM tag name. */
const stripDot = (name: string): string => (name.startsWith(".") ? name.slice(1) : name);

/** Stores a declared CSS custom property in CEM format. */
interface CemCssProperty {
  name: string;
  syntax?: string;
  default?: string;
  description?: string;
}
/** Stores a named CEM member with optional prose. */
interface CemNamed {
  name: string;
  description?: string;
}
/** Stores a cssdoc record as a CEM class declaration. */
interface CemDeclaration {
  kind: "class";
  customElement: true;
  name: string;
  tagName: string;
  description?: string;
  deprecated?: string;
  cssProperties: CemCssProperty[];
  cssParts: CemNamed[];
  cssStates: CemNamed[];
}
/** Stores one generated JavaScript module and its declarations. */
interface CemModule {
  kind: "javascript-module";
  path: string;
  declarations: CemDeclaration[];
}

/** A Custom Elements Manifest. */
export interface CustomElementsManifest {
  /** Custom Elements Manifest schema version. */
  schemaVersion: string;
  /** Modules containing the generated declarations. */
  modules: CemModule[];
}

/**
 * Build a Custom Elements Manifest with one declaration per indexed record. Only shadow parts and
 * custom states map to CEM parts and states; class-based parts and native pseudo-classes do not.
 *
 * @param index - Index or project containing records and their documented CSS members.
 * @param options - Optional module path; defaults to the index filename, then `styles.css`.
 * @returns A manifest with one JavaScript module containing the record declarations.
 */
export function toCem(
  index: CssDocIndex | ResolvedProject,
  options: { path?: string } = {},
): CustomElementsManifest {
  const path = options.path ?? ("workspace" in index ? undefined : index.file) ?? "styles.css";
  const references = {
    baseHref: "./",
    extension: ".md",
    providers: "workspace" in index ? index.providers : undefined,
  };
  const declarations: CemDeclaration[] = projectPublicInput(index).map((entry) => ({
    kind: "class",
    customElement: true,
    name: entry.name,
    tagName: stripDot(entry.className),
    description: linkedMarkdownDescription(entry, entry.summary, references),
    deprecated: linkedMarkdownDescription(entry, entry.deprecated, references),
    cssProperties: entry.cssPropertiesDeclared.map((p) => ({
      name: p.name,
      syntax: p.syntax,
      default: p.initialValue ?? p.defaultValue,
      description: linkedMarkdownDescription(entry, p.description, references),
    })),
    // CEM `cssParts` are shadow-DOM `::part()` parts; class-based `parts` have no CEM slot.
    cssParts: entry.shadowParts.map((p) => ({
      name: p.name,
      description: linkedMarkdownDescription(entry, p.description, references),
    })),
    // CEM `cssStates` are custom `:state()` states only — not native pseudo-classes or state classes.
    cssStates: entry.states
      .filter((s) => s.kind === "custom")
      .map((s) => ({
        name: s.name,
        description: linkedMarkdownDescription(entry, s.description, references),
      })),
  }));
  return { schemaVersion: "2.1.0", modules: [{ kind: "javascript-module", path, declarations }] };
}

/**
 * Write a pretty-printed manifest, creating parent directories as needed.
 *
 * @param options - The source index, optional module path, and output path; the output defaults to
 * `custom-elements.json`.
 * @returns The output path.
 * @throws If a filesystem operation fails.
 */
export function writeCem(options: {
  index: CssDocIndex | ResolvedProject;
  outFile?: string;
  path?: string;
}): {
  /** Path where the manifest was written. */
  outFile: string;
} {
  const outFile = options.outFile ?? "custom-elements.json";
  const manifest = toCem(options.index, { path: options.path });
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, `${JSON.stringify(manifest, null, 2)}\n`);
  return { outFile };
}
