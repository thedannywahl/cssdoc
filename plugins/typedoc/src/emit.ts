/**
 * The framework-agnostic core of the plugin: render CSS reference pages (via `@cssdoc/markdown`) into a
 * docs output directory and merge them into TypeDoc's sidebar. Kept free of the TypeDoc runtime so it
 * can be unit-tested directly; `index.ts` wires it to `RendererEvent.END`.
 *
 * @module
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import type { CssDocConfigFile } from "@cssdoc/config";
import type { CssDocConfiguration } from "@cssdoc/core";
import {
  type BuildCssApiResult,
  type BuildCssApiOptions,
  type SectionKey,
  type SidebarItem,
  DEFAULT_SECTION_ORDER,
  buildCssApi,
  buildSidebar,
  parseSidebar,
} from "@cssdoc/markdown";

/** The sidebar file `typedoc-plugin-markdown` / `typedoc-vitepress-theme` writes. */
export const TYPEDOC_SIDEBAR_FILE = "typedoc-sidebar.json";
/** Matches configured section keys for named remark kinds. */
const REMARK_SECTION_KEY = /^remarks:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;

/** Options for {@link emitCssApi}. */
export interface EmitCssApiOptions extends Omit<BuildCssApiOptions, "css" | "outDir"> {
  /** The TypeDoc output root (where `typedoc-sidebar.json` lives). */
  outputDirectory: string;
  /** CSS source file paths (resolved against `cwd`); omit when passing a project. */
  css?: string[];
  /** Subdirectory under the output root for the CSS pages (default `"css"`). */
  outSubdir?: string;
  /** The sidebar section label (default `"CSS"`). */
  label?: string;
  /** Link prefix for the emitted pages/sidebar (default `"<outSubdir>/"`). */
  baseHref?: string;
  /**
   * Explicit sidebar/index group order (from `render.groups` in a `configFile`, or passed here). Listed
   * labels come first; unlisted groups follow the default order. See `groupEntries` in `@cssdoc/markdown`.
   */
  groups?: readonly string[];
  /** The tag configuration to parse with. */
  configuration?: CssDocConfiguration;
  /**
   * A loaded `cssdoc.json` (from `@cssdoc/config`). When given, it supplies the parse `configuration`
   * (unless one is passed explicitly) and the render defaults
   * `sectionOrder`/`headingPrefix`/`baseHref`/`structureView`/`structureVariantView`/`groups` from its
   * `render` block. Any explicit option above still overrides the config file.
   */
  configFile?: CssDocConfigFile;
  /**
   * The precedence model when multiple records define the same modifier. Falls back to the `configFile`'s
   * `globalPrecedence` setting (default `"base"`).
   */
  globalPrecedence?: "base" | "global";
  /** Base directory the `css` paths are resolved against (default `process.cwd()`). */
  cwd?: string;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
}

/**
 * Merge a CSS section into an existing TypeDoc sidebar, replacing any prior section with the same label.
 *
 * @param existing - The parsed `typedoc-sidebar.json` array.
 * @param label - The CSS section's label.
 * @param cssItems - The CSS sidebar items (from {@link buildSidebar}).
 * @returns A new sidebar array with the CSS section appended.
 */
export function mergeCssSidebar(
  existing: SidebarItem[],
  label: string,
  cssItems: SidebarItem[],
): SidebarItem[] {
  const withoutPrior = existing.filter((item) => item.text !== label);
  return [...withoutPrior, { text: label, collapsed: false, items: cssItems }];
}

/**
 * Render CSS pages into `<outputDirectory>/<outSubdir>` and, when a `typedoc-sidebar.json` is present at
 * the output root, merge a CSS section into it.
 *
 * @param options - {@link EmitCssApiOptions}.
 * @returns The {@link BuildCssApiResult} and whether the sidebar was merged.
 */
export function emitCssApi(options: EmitCssApiOptions): BuildCssApiResult & {
  /** Whether an existing TypeDoc sidebar was updated. */
  sidebarMerged: boolean;
} {
  const { buildOptions, groups, baseHref, label } = cssBuildOptions(options);
  const result = buildCssApi(buildOptions);
  const sidebarPath = join(options.outputDirectory, TYPEDOC_SIDEBAR_FILE);
  let sidebarMerged = false;
  if (existsSync(sidebarPath)) {
    const existing = parseSidebar(JSON.parse(readFileSync(sidebarPath, "utf8")));
    const merged = mergeCssSidebar(
      existing,
      label,
      buildSidebar(
        result.entries,
        baseHref,
        groups,
        options.destinations ?? options.configFile?.render.destinations,
      ),
    );
    writeFileSync(sidebarPath, `${JSON.stringify(merged, null, 2)}\n`);
    sidebarMerged = true;
  }
  return { ...result, sidebarMerged };
}

/** Resolves TypeDoc options and config-file defaults into Markdown builder options. */
function cssBuildOptions(options: EmitCssApiOptions) {
  if (options.project && options.css !== undefined) {
    throw new TypeError("Pass either a project or CSS source paths, not both.");
  }
  const outSubdir = options.outSubdir ?? "css";
  const label = options.label ?? "CSS";
  const { baseHref, configuration, sectionOrder, headingPrefix, includeInternal } = pageOptions(
    options,
    outSubdir,
  );
  const { structureView, structureVariantView, groups, exampleFilter } = renderDefaults(options);
  const cwd = options.cwd ?? process.cwd();
  const css = options.css?.map((file) => readFileSync(resolve(cwd, file), "utf8"));
  const buildOptions = {
    ...options,
    css,
    outDir: join(options.outputDirectory, outSubdir),
    baseHref,
    configuration: options.project ? options.configuration : configuration,
    exampleFilter,
    sectionOrder,
    headingPrefix,
    includeInternal,
    structureView,
    structureVariantView,
    groups,
    destinations: options.destinations ?? options.configFile?.render.destinations,
  };
  return { buildOptions, groups, baseHref, label };
}

/** Resolves page-level options with explicit values taking precedence over config defaults. */
function pageOptions(options: EmitCssApiOptions, outSubdir: string) {
  // Explicit options override the config file, which supplies the shared render defaults.
  const render = options.configFile?.render;
  const baseHref = options.baseHref ?? render?.baseHref ?? `${outSubdir}/`;
  const configuration = options.configuration ?? options.configFile?.toConfiguration();
  const sectionOrder = resolveSectionOrder(options, render?.sectionOrder);
  const headingPrefix = options.headingPrefix ?? render?.headingPrefix;
  const includeInternal =
    "includeInternal" in options ? options.includeInternal : render?.includeInternal;
  return { baseHref, configuration, sectionOrder, headingPrefix, includeInternal };
}

/** Resolves the requested section order and rejects unknown configured section names. */
function resolveSectionOrder(
  options: EmitCssApiOptions,
  configuredOrder: readonly string[] | undefined,
) {
  if (options.sectionOrder) return options.sectionOrder;
  return configuredOrder?.map((name) => {
    const key = DEFAULT_SECTION_ORDER.find((section) => section === name);
    if (key !== undefined) return key;
    if (isRemarkSection(name)) return name;
    throw new TypeError(`Unknown Markdown section: ${name}`);
  });
}

/** Narrows a configured key for a named remark-kind section. */
function isRemarkSection(name: string): name is SectionKey {
  return REMARK_SECTION_KEY.test(name);
}

/** Resolves structure and grouping defaults from explicit options and config. */
function renderDefaults(options: EmitCssApiOptions) {
  const render = options.configFile?.render;
  const configuredExampleFilter =
    options.exampleFilter === undefined ? render?.exampleFilters?.markdown : options.exampleFilter;
  return {
    structureView: options.structureView ?? render?.structureView,
    structureVariantView: options.structureVariantView ?? render?.structureVariantView,
    groups: options.groups ?? render?.groups,
    exampleFilter: configuredExampleFilter === "all" ? null : configuredExampleFilter,
  };
}
