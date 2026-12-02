/**
 * `@cssdoc/typedoc` — a TypeDoc plugin that makes CSS docs ride along with a TS API-docs build. On
 * `RendererEvent.END` it renders CSS reference pages (via `@cssdoc/markdown`) into the TypeDoc output
 * and merges them into `typedoc-sidebar.json`, so the CSS reference themes identically and sits in the
 * same nav — the cssdoc-specific half of a CSS-API generator, codified.
 *
 * Register it and point it at your cssdoc project in `typedoc.json`:
 *
 * @example
 * ```jsonc
 * // typedoc.json
 * {
 *   "plugin": ["typedoc-plugin-markdown", "typedoc-vitepress-theme", "@cssdoc/typedoc"],
 *   "cssdocConfig": "./cssdoc.json",
 *   "cssdocOut": "css",
 *   "cssdocLabel": "CSS",
 *   "cssdocBaseHref": "/api/css/"
 * }
 * ```
 * @module \@cssdoc/typedoc
 */
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { type Application, ParameterType, RendererEvent } from "typedoc";

import { emitCssApi } from "./emit.ts";

/** Adds cssdoc-specific options to TypeDoc's typed option map. */
declare module "typedoc" {
  interface TypeDocOptionMap {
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
    const baseHref = app.options.getValue("cssdocBaseHref");
    const configPath = app.options.getValue("cssdocConfig");
    const configFile = configPath
      ? CssDocConfigFile.loadFile(configPath)
      : CssDocConfigFile.loadForFolder(process.cwd());
    if (!configPath && configFile.fileNotFound) return;
    if (configFile.hasErrors || configFile.fileNotFound) {
      app.logger.error(
        configFile.getErrorSummary() || `Could not load cssdoc config: ${configPath}`,
      );
      return;
    }
    const project = loadCssdocProject(app, configFile);
    if (!project) return;
    emitCssApi({
      outputDirectory: event.outputDirectory,
      project,
      outSubdir: app.options.getValue("cssdocOut"),
      label: app.options.getValue("cssdocLabel"),
      baseHref: baseHref || undefined,
      configFile,
      globalPrecedence: app.options.getValue("cssdocGlobalPrecedence"),
    });
  });
}

/** Loads a project and reports errors before TypeDoc writes any output. */
function loadCssdocProject(
  app: Application,
  configFile: CssDocConfigFile,
): ReturnType<typeof loadProject> | undefined {
  const project = loadProject(configFile, {
    globalPrecedence: app.options.isSet("cssdocGlobalPrecedence")
      ? app.options.getValue("cssdocGlobalPrecedence")
      : undefined,
  });
  if (project.messages.length === 0) return project;
  for (const message of project.messages) app.logger.error(message);
  return undefined;
}

export {
  emitCssApi,
  mergeCssSidebar,
  TYPEDOC_SIDEBAR_FILE,
  type EmitCssApiOptions,
} from "./emit.ts";
