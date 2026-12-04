/**
 * `@cssdoc/vscode-custom-data` — generate VS Code custom data from the cssdoc model, so the built-in
 * CSS and HTML language services offer completions and hover for the documented surface with no
 * extension. `html.customData` lists the component classes and modifiers as `class`-attribute values;
 * `css.customData` lists the declared custom properties.
 *
 * @module \@cssdoc/vscode-custom-data
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  linkedMarkdownDescription,
  projectPublicInput,
  type CssDocIndex,
  type ResolvedProject,
} from "@cssdoc/index";

/** Removes a leading selector dot for HTML class-value completions. */
const stripDot = (name: string): string => (name.startsWith(".") ? name.slice(1) : name);

/** A CSS custom-data property entry. */
export interface CssDataProperty {
  /** Custom-property name, including `--`. */
  name: string;
  /** Syntax and authored description, when present. */
  description?: string;
}

/** The `css.customData` document shape. */
export interface CssCustomData {
  /** VS Code custom-data format version. */
  version: 1.1;
  /** Declared custom properties. */
  properties: CssDataProperty[];
}

/** An HTML custom-data attribute value. */
export interface HtmlAttributeValue {
  /** Class value suggested by the HTML language service. */
  name: string;
  /** Summary or modifier description, including a deprecation marker when applicable. */
  description?: string;
}

/** The `html.customData` document shape (only the `class` global attribute is populated). */
export interface HtmlCustomData {
  /** VS Code custom-data format version. */
  version: 1.1;
  /** Global attributes offered by this data set. */
  globalAttributes: Array<{
    /** Attribute name. */
    name: string;
    /** Attribute description, when supplied. */
    description?: string;
    /** Suggested attribute values. */
    values: HtmlAttributeValue[];
  }>;
}

/** Workspace documentation destinations for custom-data descriptions. */
export interface CustomDataOptions {
  /** Prefix for workspace documentation pages; defaults to `./`. */
  baseHref?: string;
  /** Portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
}

/** Build the `css.customData` document: the declared custom properties. */
export function cssCustomData(
  index: CssDocIndex | ResolvedProject,
  options: CustomDataOptions = {},
): CssCustomData {
  const references = {
    baseHref: options.baseHref ?? "./",
    extension: ".md",
    destinations: options.destinations,
    providers: "workspace" in index ? index.providers : undefined,
  };
  const properties = projectPublicInput(index).flatMap((entry) =>
    entry.cssPropertiesDeclared.map((property) => ({
      name: property.name,
      description:
        [
          property.syntax && `syntax: \`${property.syntax}\``,
          linkedMarkdownDescription(entry, property.description, references),
        ]
          .filter(Boolean)
          .join(" — ") || undefined,
    })),
  );
  return { version: 1.1, properties };
}

/** Build the `html.customData` document: component classes and modifiers as `class` values. */
export function htmlCustomData(
  index: CssDocIndex | ResolvedProject,
  options: CustomDataOptions = {},
): HtmlCustomData {
  const references = {
    baseHref: options.baseHref ?? "./",
    extension: ".md",
    destinations: options.destinations,
    providers: "workspace" in index ? index.providers : undefined,
  };
  const values: HtmlAttributeValue[] = [];
  const seen = new Set<string>();
  const add = (name: string, description?: string): void => {
    if (seen.has(name)) return;
    seen.add(name);
    values.push({ name, description });
  };
  for (const entry of projectPublicInput(index)) {
    add(stripDot(entry.className), linkedMarkdownDescription(entry, entry.summary, references));
    for (const m of entry.modifiers) {
      add(
        m.name,
        [
          linkedMarkdownDescription(entry, m.description, references),
          m.deprecated && "(deprecated)",
        ]
          .filter(Boolean)
          .join(" ") || undefined,
      );
    }
  }
  return {
    version: 1.1,
    globalAttributes: [
      { name: "class", description: "Documented CSS classes and modifiers.", values },
    ],
  };
}

/** Write `css-custom-data.json` and `html-custom-data.json` into `outDir`. */
export function writeVscodeCustomData(
  options: CustomDataOptions & {
    index: CssDocIndex | ResolvedProject;
    outDir: string;
  },
): {
  /** Path of the CSS custom-data file. */
  cssPath: string;
  /** Path of the HTML custom-data file. */
  htmlPath: string;
} {
  const css = cssCustomData(options.index, options);
  const html = htmlCustomData(options.index, options);
  mkdirSync(options.outDir, { recursive: true });
  const cssPath = join(options.outDir, "css-custom-data.json");
  const htmlPath = join(options.outDir, "html-custom-data.json");
  writeFileSync(cssPath, `${JSON.stringify(css, null, 2)}\n`);
  writeFileSync(htmlPath, `${JSON.stringify(html, null, 2)}\n`);
  return { cssPath, htmlPath };
}
