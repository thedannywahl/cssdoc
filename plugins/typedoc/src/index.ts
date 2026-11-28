/**
 * `@cssdoc/typedoc` — a TypeDoc plugin that makes CSS docs ride along with a TS API-docs build. On
 * `RendererEvent.END` it renders CSS reference pages (via `@cssdoc/markdown`) into the TypeDoc output
 * and merges them into `typedoc-sidebar.json`, so the CSS reference themes identically and sits in the
 * same nav — the cssdoc-specific half of a CSS-API generator, codified.
 *
 * Register it and point it at your CSS in `typedoc.json`:
 *
 * @example
 * ```jsonc
 * // typedoc.json
 * {
 *   "plugin": ["typedoc-plugin-markdown", "typedoc-vitepress-theme", "@cssdoc/typedoc"],
 *   "cssdocCss": ["../packages/ui/dist/components.css"],
 *   "cssdocOut": "css",
 *   "cssdocLabel": "CSS",
 *   "cssdocBaseHref": "/api/css/"
 * }
 * ```
 *
 * (The generic `@demo` block-tag rewriter is a separate TypeDoc plugin, unrelated to CSS.)
 *
 * @module \@cssdoc/typedoc
 */
import { CssDocConfigFile } from "@cssdoc/config";
import { type Application, ParameterType, RendererEvent } from "typedoc";

import { emitCssApi } from "./emit.ts";

/** Adds cssdoc-specific options to TypeDoc's typed option map. */
declare module "typedoc" {
  interface TypeDocOptionMap {
    /** CSS source paths for the reference. */
    cssdocCss: string[];
    /** Reference output subdirectory. */
    cssdocOut: string;
    /** Reference sidebar label. */
    cssdocLabel: string;
    /** Reference link prefix. */
    cssdocBaseHref: string;
    /** cssdoc configuration path. */
    cssdocConfig: string;
    /** Allowed modifier precedence modes. */
    cssdocGlobalPrecedence: { base: "base"; global: "global" };
  }
}

/**
 * TypeDoc entry point. Declares the `cssdoc*` options and, after rendering, emits the CSS reference and
 * merges its sidebar.
 *
 * @param app - The TypeDoc application.
 */
export function load(app: Application): void {
  registerCssdocOptions(app);
  registerCssdocRenderer(app);
}

/** Registers the options that configure CSS page generation. */
function registerCssdocOptions(app: Application): void {
  app.options.addDeclaration({
    name: "cssdocCss",
    help: "CSS source file paths whose doc comments become the CSS reference.",
    type: ParameterType.Array,
    defaultValue: [],
  });
  app.options.addDeclaration({
    name: "cssdocOut",
    help: "Subdirectory under the docs output for the CSS reference pages.",
    type: ParameterType.String,
    defaultValue: "css",
  });
  app.options.addDeclaration({
    name: "cssdocLabel",
    help: "The sidebar section label for the CSS reference.",
    type: ParameterType.String,
    defaultValue: "CSS",
  });
  app.options.addDeclaration({
    name: "cssdocBaseHref",
    help: "Link prefix for the CSS pages/sidebar (defaults to '<cssdocOut>/').",
    type: ParameterType.String,
    defaultValue: "",
  });
  app.options.addDeclaration({
    name: "cssdocConfig",
    help: "Path to a cssdoc config file for the CSS reference.",
    type: ParameterType.Path,
    defaultValue: "",
  });
  app.options.addDeclaration({
    name: "cssdocGlobalPrecedence",
    help: 'Precedence model for overlapping global and base modifiers ("base" or "global").',
    type: ParameterType.Map,
    map: { base: "base", global: "global" },
    defaultValue: "base",
  });
}

/** Connects TypeDoc's final render event to CSS page generation. */
function registerCssdocRenderer(app: Application): void {
  app.renderer.on(RendererEvent.END, (event: RendererEvent) => {
    const css = app.options.getValue("cssdocCss");
    if (css.length === 0) return;
    const baseHref = app.options.getValue("cssdocBaseHref");
    const configPath = app.options.getValue("cssdocConfig");
    const configFile = configPath ? CssDocConfigFile.loadFile(configPath) : undefined;
    if (configFile?.hasErrors || configFile?.fileNotFound) {
      app.logger.error(
        configFile.getErrorSummary() || `Could not load cssdoc config: ${configPath}`,
      );
      return;
    }
    emitCssApi({
      outputDirectory: event.outputDirectory,
      css,
      outSubdir: app.options.getValue("cssdocOut"),
      label: app.options.getValue("cssdocLabel"),
      baseHref: baseHref || undefined,
      configFile,
      globalPrecedence: app.options.getValue("cssdocGlobalPrecedence"),
    });
  });
}

export {
  emitCssApi,
  mergeCssSidebar,
  TYPEDOC_SIDEBAR_FILE,
  type EmitCssApiOptions,
} from "./emit.ts";
