/**
 * Discover the stylesheets used to build workspace indexes.
 *
 * @module
 */
import { readdirSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";

import { HOVER_SECTION_KEYS, type HoverSectionOrder } from "@cssdoc/providers";

/** Narrows JSON-like settings values to non-null, non-array objects. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Settings received from an LSP client. */
export interface ClientSettings {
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
  /** Workspace-relative directory patterns excluded from automatic configuration discovery. */
  providerScanExclude?: string[];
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
  if ("providerScanExclude" in value) {
    settings.providerScanExclude = strings(value.providerScanExclude, "editor.providerScanExclude");
  }
  if ("circularReferenceMode" in value) {
    settings.circularReferenceMode = circularReferenceMode(value.circularReferenceMode);
  }
}

/**
 * Read the settings a client pushes in `workspace/didChangeConfiguration`.
 *
 * @param settings - The notification's `settings` payload, with cssdoc options under `cssdoc`.
 * @param warn - Receives a message when the payload or a setting has an invalid shape.
 * @returns Settings supplied by the client, or `undefined` when they're invalid.
 */
export function parsePushedSettings(
  settings: unknown,
  warn: (message: string) => void,
): ClientSettings | undefined {
  try {
    if (settings === null || settings === undefined) return {};
    if (!isRecord(settings)) throw new TypeError("Client settings must be an object");
    return parseClientSettings(settings.cssdoc);
  } catch (error) {
    warn(`Cannot load cssdoc client settings: ${String(error)}`);
    return undefined;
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
  for (const key of ["css", "include", "exclude"]) {
    if (key in config) throw new TypeError(`cssdoc.${key} was removed; use sources in cssdoc.json`);
  }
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

/** Reports removed initialization fields without discarding supported options. */
function removedInitializationFields(
  options: Record<string, unknown>,
  warn?: (message: string) => void,
): void {
  for (const key of ["css", "include", "exclude"]) {
    if (!(key in options)) continue;
    const message = `cssdoc.${key} was removed; use sources in cssdoc.json`;
    if (!warn) throw new TypeError(message);
    warn(message);
  }
}

/**
 * Validate initialization options.
 *
 * @param value - Initialization options supplied by the client.
 * @param warn - Reports removed options; without a reporter they are rejected.
 * @returns Validated server options.
 * @throws If a supplied option has an invalid shape.
 */
export function parseInitializationOptions(
  value: unknown,
  warn?: (message: string) => void,
): ClientSettings {
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) {
    throw new TypeError("cssdoc initialization options must be an object");
  }
  const options = value;
  removedInitializationFields(options, warn);
  if (
    "hoverPresentation" in options &&
    options.hoverPresentation !== "vscode" &&
    options.hoverPresentation !== "markdown"
  ) {
    throw new TypeError("cssdoc initialization hoverPresentation must be vscode or markdown");
  }
  const settings = parseClientSettings({
    hover: initializationFields(options, {
      hoverDetail: "detail",
      hoverSections: "sections",
      hoverSectionOrder: "sectionOrder",
    }),
    editor: initializationFields(options, {
      providerDiscovery: "providerDiscovery",
      providerScanDepth: "providerScanDepth",
      providerScanExclude: "providerScanExclude",
      providerGlobs: "providerGlobs",
      circularReferenceMode: "circularReferenceMode",
    }),
  });
  if (options.hoverPresentation === "vscode" || options.hoverPresentation === "markdown") {
    settings.hoverPresentation = options.hoverPresentation;
  }
  return settings;
}

/**
 * Find configuration directories up to a workspace-relative depth.
 *
 * @param root - The absolute workspace folder path.
 * @param settings - Discovery settings for this workspace.
 * @param onError - Reports an unreadable directory and continues with the remaining directories.
 * @returns Sorted, unique directories containing a cssdoc configuration.
 */
export function discoverConfigDirectories(
  root: string,
  settings: ClientSettings,
  onError?: (directory: string, error: unknown) => void,
): string[] {
  if (settings.providerDiscovery === false) return [];
  const { providerScanDepth: depth = 3, providerScanExclude: exclude = [] } = settings;
  const found = new Set<string>();
  const pending = [{ dir: root, level: 0 }];
  const excluded = new Set(["node_modules", "dist", "build", "coverage", "out", "target"]);
  const scanDirectory = (dir: string, level: number): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "cssdoc.json" || entry.name === "cssdoc.jsonc") found.add(dir);
      const path = join(dir, entry.name);
      const relativePath = relative(root, path).split(sep).join("/");
      if (
        level < depth &&
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        !excluded.has(entry.name) &&
        !exclude.some((pattern) =>
          posix.matchesGlob(relativePath, pattern.startsWith("./") ? pattern.slice(2) : pattern),
        )
      ) {
        pending.push({ dir: path, level: level + 1 });
      }
    }
  };
  while (pending.length > 0) {
    const { dir, level } = pending.pop()!;
    try {
      scanDirectory(dir, level);
    } catch (error) {
      if (!onError) throw error;
      onError(dir, error);
    }
  }
  return [...found].toSorted();
}
