/**
 * Discover the stylesheets used to build workspace indexes.
 *
 * @module
 */
import { globSync, readdirSync, statSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";

import { HOVER_SECTION_KEYS, type HoverSectionOrder } from "@cssdoc/providers";

/** Narrows JSON-like settings values to non-null, non-array objects. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Options for discovering documented stylesheets. */
interface WorkspaceDiscoveryOptions {
  /** Explicit paths override discovery, including when the list is empty. */
  css?: readonly string[];
  /** Workspace-relative glob patterns to include. */
  include?: readonly string[];
  /** Workspace-relative glob patterns to exclude. */
  exclude?: readonly string[];
}

/** Settings received from an LSP client. */
export interface ClientSettings extends WorkspaceDiscoveryOptions {
  /** Component hover detail level. */
  hoverDetail?: "compact" | "full" | "custom";
  /** Per-section hover visibility. */
  hoverSections?: Record<string, "on" | "off" | "auto">;
  /** Order of hover sections. */
  hoverSectionOrder?: HoverSectionOrder;
  /** Whether to discover nested configuration files with providers. */
  providerDiscovery?: boolean;
  /** Maximum directory depth for configuration discovery. */
  providerScanDepth?: number;
  /** Whether to expand provider path globs. */
  providerGlobs?: boolean;
  /** How to handle repeated provider paths. */
  circularReferenceMode?: "first" | "last" | "ignore" | "warn" | "error";
  /** Client-specific hover presentation, supplied at initialization. */
  hoverPresentation?: "vscode" | "markdown";
}

/** Validates and returns a string-array client setting. */
function strings(input: unknown, name: string): string[] {
  if (!Array.isArray(input) || !input.every((item) => typeof item === "string")) {
    throw new TypeError(`cssdoc.${name} must be an array of strings`);
  }
  return input;
}

/** Validates per-section hover visibility modes. */
function hoverSections(value: unknown): NonNullable<ClientSettings["hoverSections"]> {
  if (!isRecord(value)) throw new TypeError("cssdoc.hover.sections must be an object");
  const sections: NonNullable<ClientSettings["hoverSections"]> = {};
  for (const [key, mode] of Object.entries(value)) {
    if (mode !== "on" && mode !== "off" && mode !== "auto") {
      throw new TypeError(`cssdoc.hover.sections.${key} must be on, off, or auto`);
    }
    sections[key] = mode;
  }
  return sections;
}

/** Validates hover settings and copies supported values into client settings. */
function hoverSettings(value: unknown, settings: ClientSettings): void {
  if (!isRecord(value)) throw new TypeError("cssdoc.hover must be an object");
  if ("detail" in value) {
    if (value.detail !== "compact" && value.detail !== "full" && value.detail !== "custom") {
      throw new TypeError("cssdoc.hover.detail must be compact, full, or custom");
    }
    settings.hoverDetail = value.detail;
  }
  if ("sectionOrder" in value) {
    settings.hoverSectionOrder = strings(value.sectionOrder, "hover.sectionOrder").map((name) => {
      const key = HOVER_SECTION_KEYS.find((section) => section === name);
      if (key === undefined) {
        throw new TypeError(`cssdoc.hover.sectionOrder has unknown section: ${name}`);
      }
      return key;
    });
  }
  if ("sections" in value) settings.hoverSections = hoverSections(value.sections);
}

/** Validates the configured policy for repeated provider paths. */
function circularReferenceMode(
  value: unknown,
): NonNullable<ClientSettings["circularReferenceMode"]> {
  if (
    value !== "first" &&
    value !== "last" &&
    value !== "ignore" &&
    value !== "warn" &&
    value !== "error"
  ) {
    throw new TypeError("cssdoc.editor.circularReferenceMode is invalid");
  }
  return value;
}

/** Copies validated boolean provider-discovery settings into client settings. */
function editorBooleanSettings(value: Record<string, unknown>, settings: ClientSettings): void {
  for (const key of ["providerDiscovery", "providerGlobs"] as const) {
    if (!(key in value)) continue;
    if (typeof value[key] !== "boolean") {
      throw new TypeError(`cssdoc.editor.${key} must be a boolean`);
    }
    settings[key] = value[key];
  }
}

/** Validates an optional non-negative provider directory scan depth. */
function editorScanDepth(value: Record<string, unknown>): number | undefined {
  if (!("providerScanDepth" in value)) return undefined;
  const depth = value.providerScanDepth;
  if (typeof depth !== "number" || !Number.isInteger(depth) || depth < 0) {
    throw new TypeError("cssdoc.editor.providerScanDepth must be a non-negative integer");
  }
  return depth;
}

/** Validates editor-specific options and stores supported values. */
function editorSettings(value: unknown, settings: ClientSettings): void {
  if (!isRecord(value)) throw new TypeError("cssdoc.editor must be an object");
  editorBooleanSettings(value, settings);
  const depth = editorScanDepth(value);
  if (depth !== undefined) settings.providerScanDepth = depth;
  if ("circularReferenceMode" in value) {
    settings.circularReferenceMode = circularReferenceMode(value.circularReferenceMode);
  }
}

/**
 * Translate a client's `cssdoc` configuration section into server options.
 *
 * @param value - The configuration section returned by the client.
 * @returns Settings supplied by the client.
 * @throws If a supplied setting has an invalid shape.
 */
export function parseClientSettings(value: unknown): ClientSettings {
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) {
    throw new TypeError("cssdoc settings must be an object");
  }
  const config = value;
  const settings: ClientSettings = {};
  if ("css" in config) {
    const paths = strings(config.css, "css");
    settings.css = paths.length > 0 ? paths : undefined;
  }
  if ("include" in config) settings.include = strings(config.include, "include");
  if ("exclude" in config) settings.exclude = strings(config.exclude, "exclude");
  if ("hover" in config) hoverSettings(config.hover, settings);
  if ("editor" in config) editorSettings(config.editor, settings);
  return settings;
}

/** Copies present initialization options while translating their field names. */
function initializationFields(
  options: Record<string, unknown>,
  names: Readonly<Record<string, string>>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [source, target] of Object.entries(names)) {
    if (source in options) result[target] = options[source];
  }
  return result;
}

/**
 * Validate initialization options, retaining the explicit empty CSS list.
 *
 * @param value - Initialization options supplied by the client.
 * @returns Validated server options.
 * @throws If a supplied option has an invalid shape.
 */
export function parseInitializationOptions(value: unknown): ClientSettings {
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) {
    throw new TypeError("cssdoc initialization options must be an object");
  }
  const options = value;
  if (
    "hoverPresentation" in options &&
    options.hoverPresentation !== "vscode" &&
    options.hoverPresentation !== "markdown"
  ) {
    throw new TypeError("cssdoc initialization hoverPresentation must be vscode or markdown");
  }
  const settings = parseClientSettings({
    ...initializationFields(options, { css: "css", include: "include", exclude: "exclude" }),
    hover: initializationFields(options, {
      hoverDetail: "detail",
      hoverSections: "sections",
      hoverSectionOrder: "sectionOrder",
    }),
    editor: initializationFields(options, {
      providerDiscovery: "providerDiscovery",
      providerScanDepth: "providerScanDepth",
      providerGlobs: "providerGlobs",
      circularReferenceMode: "circularReferenceMode",
    }),
  });
  if ("css" in options && settings.css === undefined) settings.css = [];
  if (options.hoverPresentation === "vscode" || options.hoverPresentation === "markdown") {
    settings.hoverPresentation = options.hoverPresentation;
  }
  return settings;
}

/**
 * Find configuration directories up to a workspace-relative depth.
 *
 * @param root - The absolute workspace folder path.
 * @param depth - Maximum directory depth below the root.
 * @returns Sorted, unique directories containing a cssdoc configuration.
 */
export function discoverConfigDirectories(root: string, depth: number): string[] {
  const found = new Set<string>();
  const pending = [{ dir: root, level: 0 }];
  const excluded = new Set(["node_modules", "dist", "build"]);
  const scanDirectory = (dir: string, level: number): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "cssdoc.json" || entry.name === "cssdoc.jsonc") found.add(dir);
      if (
        level < depth &&
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        !excluded.has(entry.name)
      ) {
        pending.push({ dir: join(dir, entry.name), level: level + 1 });
      }
    }
  };
  while (pending.length > 0) {
    const { dir, level } = pending.pop()!;
    scanDirectory(dir, level);
  }
  return [...found].toSorted();
}

/** Resolves explicit stylesheet paths against every workspace root. */
function explicitStylesheets(bases: readonly string[], paths: readonly string[]): string[] {
  return [...new Set(bases.flatMap((root) => paths.map((path) => resolve(root, path))))].toSorted();
}

/** Finds matching stylesheet files across roots using include and exclude globs. */
function globbedStylesheets(
  roots: readonly string[],
  include: readonly string[],
  exclude: readonly string[],
): string[] {
  const files = new Set<string>();
  for (const root of roots) {
    for (const path of globSync([...include], { cwd: root, exclude: [...exclude] })) {
      const file = isAbsolute(path) ? path : resolve(root, path);
      if (statSync(file).isFile()) files.add(file);
    }
  }
  return [...files].toSorted();
}

/**
 * Find stylesheet paths in workspace folders. Relative explicit paths resolve against each root.
 *
 * @param roots - Absolute workspace folder paths.
 * @param options - Explicit paths or discovery globs.
 * @returns Sorted, unique absolute file paths.
 */
export function discoverStylesheets(
  roots: readonly string[],
  options: WorkspaceDiscoveryOptions = {},
): string[] {
  const bases = roots.length > 0 ? roots : [process.cwd()];
  const explicit = options.css;
  if (explicit !== undefined) {
    return explicitStylesheets(bases, explicit);
  }
  const include = options.include ?? ["**/*.css"];
  const exclude = options.exclude ?? ["**/node_modules/**"];
  return globbedStylesheets(roots, include, exclude);
}
