import type { CssDocEntry, toMermaid } from "@cssdoc/core-020";
import type { cssValueSites } from "@cssdoc/index-020";
import type {
  Diagnostic,
  mdnUrlForType,
  resolveNaming,
  resolveRuleSeverities,
} from "@cssdoc/providers-020";

/** Rule severities from the selected release. */
type Severities = ReturnType<typeof resolveRuleSeverities>;
/** Naming rules from the selected release. */
type Naming = ReturnType<typeof resolveNaming>;
/** Custom property assignments exposed to the UI. */
type Assignments = ReturnType<typeof cssValueSites>["assignments"];
/** Class usage supplied to the selected release. */
type Usage = { base?: string; tokens: string[]; token: string };
/** The index operations needed for class usage. */
type IndexView = {
  componentForClass: (name: string) => object | undefined;
  matcher: { usageKind: (token: string, base: string) => unknown };
};
/** Parsed configuration used by the selected release. */
type Config = {
  convention: never;
  severities: Severities;
  naming: Naming;
  structureIgnore: string[];
};

/** Fields rendered by the historical playground. */
export type HistoricalEntry = Pick<
  CssDocEntry,
  | "name"
  | "className"
  | "kind"
  | "since"
  | "summary"
  | "deprecated"
  | "structure"
  | "structureDescription"
  | "accessibility"
  | "modifiers"
  | "parts"
  | "states"
  | "slots"
  | "cssPropertiesDeclared"
  | "cssPropertiesConsumed"
> & {
  releaseStage?: string;
  /** Historical releases use strings; the workspace model carries example text and prose metadata. */
  examples: Array<string | { text: string }>;
};

/** Release-specific functions used by the historical playground. */
export interface HistoricalRuntime {
  toMermaid: typeof toMermaid;
  mdnUrlForType: typeof mdnUrlForType;
  resolveRuleSeverities: typeof resolveRuleSeverities;
  resolveNaming: typeof resolveNaming;
  assignments: (css: string) => Assignments;
  model: (css: string, config: Config) => { entries: HistoricalEntry[]; diagnostics: Diagnostic[] };
  usage: (
    css: string,
    html: string,
    config: Config,
  ) => { bases: string[]; diagnostics: Diagnostic[] };
}

/** Functions supplied together by one release. */
interface HistoricalServices<I extends IndexView> {
  parse: (css: string, options: { modifierConvention: never }) => HistoricalEntry[];
  createIndex: (css: string, options: { modifierConvention: never }) => I;
  cssValueSites: (css: string) => { assignments: Assignments };
  scanClassUsages: (html: string) => Array<{ tokens: Array<{ token: string }> }>;
  lintModel: (index: I, severities: Severities, naming: Naming, ignore: string[]) => Diagnostic[];
  checkPropertyAssignments: (
    assignments: Assignments,
    index: I,
    severities: Severities,
  ) => Diagnostic[];
  checkClassUsage: (usages: Usage[], index: I, severities: Severities) => Diagnostic[];
  toMermaid: typeof toMermaid;
  mdnUrlForType: typeof mdnUrlForType;
  resolveRuleSeverities: typeof resolveRuleSeverities;
  resolveNaming: typeof resolveNaming;
}

/** Keeps each index paired with the parser and providers from its own release. */
export function createHistoricalRuntime<I extends IndexView>(
  services: HistoricalServices<I>,
): HistoricalRuntime {
  return {
    toMermaid: services.toMermaid,
    mdnUrlForType: services.mdnUrlForType,
    resolveRuleSeverities: services.resolveRuleSeverities,
    resolveNaming: services.resolveNaming,
    assignments: (css) => services.cssValueSites(css).assignments,
    model: (css, config) => {
      const options = { modifierConvention: config.convention };
      const entries = services.parse(css, options);
      const index = services.createIndex(css, options);
      return {
        entries,
        diagnostics: [
          ...services.lintModel(index, config.severities, config.naming, config.structureIgnore),
          ...services.checkPropertyAssignments(
            services.cssValueSites(css).assignments,
            index,
            config.severities,
          ),
        ],
      };
    },
    usage: (css, html, config) => {
      const index = services.createIndex(css, { modifierConvention: config.convention });
      const bases = new Set<string>();
      const usages: Usage[] = [];
      for (const site of services.scanClassUsages(html)) {
        const tokens = site.tokens.map((token) => token.token);
        const base = tokens.find((token) => index.componentForClass(token));
        if (!base) continue;
        bases.add(base);
        for (const token of site.tokens) {
          if (index.matcher.usageKind(token.token, base) !== undefined) {
            usages.push({ base, tokens, token: token.token });
          }
        }
      }
      return {
        bases: [...bases],
        diagnostics: services.checkClassUsage(usages, index, config.severities),
      };
    },
  };
}
