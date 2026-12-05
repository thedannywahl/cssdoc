import { dirname } from "node:path";

import type { CssDocConfigFile } from "@cssdoc/config";
import { ModifierMatcher } from "@cssdoc/core";
import { scanClassUsages } from "@cssdoc/embedded";
import { CssDocIndex } from "@cssdoc/index";
import { lintOptionsForFile } from "@cssdoc/lint-core";
import { checkClassUsage, resolveRuleSeverities, type RuleSeverities } from "@cssdoc/providers";
import { WHITESPACE_RUN } from "@cssdoc/regex";
import { RULE_DOCS_BASE_URL } from "@cssdoc/rules/docs";
import type { JSSyntaxElement } from "eslint";

import { loadDocConfig, loadProject, ruleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/** Reuses the shared whitespace pattern for splitting class tokens. */
const CLASS_WHITESPACE = WHITESPACE_RUN;

/** Builds a usage index from the configured project and its providers. */
function usageIndex(config: CssDocConfigFile): CssDocIndex {
  const project = loadProject(config);
  if (project.messages.length > 0) throw new Error(project.messages.join("\n"));
  const configuration = config.toConfiguration();
  const indexes = [
    ...project.workspace.sources.map((source) => source.index),
    ...[...project.providers.values()].flatMap((scope) =>
      scope.sources.map((source) => source.index),
    ),
  ];
  return new CssDocIndex(
    indexes.flatMap((index) => index.records),
    undefined,
    new ModifierMatcher(configuration.modifierConvention),
    new Map(indexes.flatMap((index) => [...index.customPropertyValues])),
    configuration.globalPrecedence,
    configuration.releaseStageNames,
  );
}

/** Stores a class-usage diagnostic and its source offsets. */
interface ClassUsageLocation {
  start: number;
  end: number;
  message: string;
}

/** Shared project index and per-file policy for usage diagnostics. */
interface UsageContext {
  index: CssDocIndex;
  severities: RuleSeverities;
}

/** Collects class-usage diagnostics from an embedded source document. */
function classUsageDiagnosticsForSource(source: string, usage: UsageContext): ClassUsageLocation[] {
  return scanClassUsages(source).flatMap((site) => classUsageDiagnosticsForSite(site, usage));
}

/** Checks all class tokens at one component usage site. */
function classUsageDiagnosticsForSite(
  site: ReturnType<typeof scanClassUsages>[number],
  usage: UsageContext,
): ClassUsageLocation[] {
  const { index } = usage;
  const baseToken = site.tokens.find((token) => index.componentForClass(token.token));
  if (!baseToken) return [];
  const tokens = site.tokens.map((token) => token.token);
  // The base usage checks `@element` constraints against the host tag.
  const locations = diagnosticsForToken(
    baseToken,
    baseToken.token,
    baseToken.token,
    tokens,
    site.elementName,
    usage,
  );
  for (const token of site.tokens) {
    if (index.matcher.usageKind(token.token, baseToken.token) === undefined) continue;
    locations.push(
      ...diagnosticsForToken(token, baseToken.token, token.token, tokens, site.elementName, usage),
    );
  }
  return locations;
}

/** Checks one class token and maps provider diagnostics to source offsets. */
function diagnosticsForToken(
  location: { start: number; end: number },
  base: string,
  token: string,
  tokens: string[],
  elementName: string | undefined,
  usage: UsageContext,
): ClassUsageLocation[] {
  return checkClassUsage([{ base, tokens, token, elementName }], usage.index, usage.severities).map(
    (diagnostic) => ({
      start: location.start,
      end: location.end,
      message: `[${diagnostic.rule}] ${diagnostic.message}`,
    }),
  );
}

/** Describes the JSX attribute fields read by class-usage analysis. */
interface JsxAttribute extends JSSyntaxElement {
  name?: { name?: string };
  value?: JSSyntaxElement & { value?: unknown };
}

/** Describes the JSX opening-element fields read by class-usage analysis. */
interface JsxOpeningElement extends JSSyntaxElement {
  name?: { name?: string };
  attributes?: JsxAttribute[];
}

/** Returns a normalized JSX element name when available. */
function jsxTagName(node: JsxOpeningElement): string | undefined {
  const raw = node.name?.name;
  return typeof raw === "string" ? raw.toLowerCase() : undefined;
}

/** The string literal value of a JSX attribute, if it is one. */
function jsxLiteral(attr: JsxAttribute): string | undefined {
  return attr.value?.type === "Literal" && typeof attr.value.value === "string"
    ? attr.value.value
    : undefined;
}

/** Pairs a JSX syntax node with a class-usage message. */
interface JsxUsageDiagnostic {
  node: JSSyntaxElement;
  message: string;
}

/** Extracts static class and className tokens from JSX attributes. */
function jsxClassTokens(attributes: JsxAttribute[]): string[] {
  return attributes
    .filter((attribute) => attribute.name?.name === "class" || attribute.name?.name === "className")
    .flatMap((attribute) => (jsxLiteral(attribute) ?? "").split(CLASS_WHITESPACE).filter(Boolean));
}

/** Checks the component base class against element constraints. */
function jsxBaseUsageDiagnostics(
  node: JSSyntaxElement,
  base: string,
  tokens: string[],
  elementName: string | undefined,
  usage: UsageContext,
): JsxUsageDiagnostic[] {
  return checkClassUsage(
    [{ base, tokens, token: base, elementName }],
    usage.index,
    usage.severities,
  ).map((diagnostic) => ({
    node,
    message: `[${diagnostic.rule}] ${diagnostic.message}`,
  }));
}

/** Checks modifier-like values in static non-class JSX attributes. */
function jsxAttributeUsageDiagnostics(
  attributes: JsxAttribute[],
  base: string,
  tokens: string[],
  elementName: string | undefined,
  usage: UsageContext,
): JsxUsageDiagnostic[] {
  const diagnostics: JsxUsageDiagnostic[] = [];
  for (const attribute of attributes) {
    const name = attribute.name?.name;
    const value = jsxLiteral(attribute);
    if (!name || name === "class" || name === "className" || value === undefined) continue;
    const token = `${name}="${value}"`;
    if (!usage.index.matcher.looksLikeUsage(token, base)) continue;
    diagnostics.push(
      ...checkClassUsage([{ base, tokens, token, elementName }], usage.index, usage.severities).map(
        (diagnostic) => ({
          node: attribute.value ?? attribute,
          message: `[${diagnostic.rule}] ${diagnostic.message}`,
        }),
      ),
    );
  }
  return diagnostics;
}

/** Collects component and attribute diagnostics for one JSX element. */
function jsxElementUsageDiagnostics(
  node: JsxOpeningElement,
  usage: UsageContext,
): JsxUsageDiagnostic[] {
  const attributes = node.attributes ?? [];
  const tokens = jsxClassTokens(attributes);
  const base = tokens.find((token) => usage.index.componentForClass(token));
  if (!base) return [];
  const elementName = jsxTagName(node);
  // The base usage checks `@element` constraints against the host tag.
  return [
    ...jsxBaseUsageDiagnostics(node, base, tokens, elementName, usage),
    ...jsxAttributeUsageDiagnostics(attributes, base, tokens, elementName, usage),
  ];
}

/** Validates consumer class usage in JSX, JavaScript, and HTML. */
export const validClassUsage: RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Check that applied CSS classes/modifiers match the documented surface.",
      url: RULE_DOCS_BASE_URL,
    },
    schema: [],
  },
  create(rawContext): Record<string, (node: JSSyntaxElement) => void> {
    const context = ruleContext(rawContext);
    const config = loadDocConfig(dirname(context.filename ?? context.cwd ?? process.cwd()));
    if (config.fileNotFound) return {};
    const index = usageIndex(config);
    const usage = {
      index,
      severities: resolveRuleSeverities(lintOptionsForFile(config, context.filename).rules),
    };
    const isAttribute = index.matcher.convention.structure === "attribute";

    // Attribute conventions (e.g. CUBE `data-variant="ghost"`): inspect JSX element attributes.
    if (isAttribute) {
      return {
        JSXOpeningElement(node: JsxOpeningElement): void {
          for (const diagnostic of jsxElementUsageDiagnostics(node, usage)) {
            context.report({ node: diagnostic.node, message: diagnostic.message });
          }
        },
      };
    }

    const reportSourceDiagnostics = (): void => {
      const sc = context.sourceCode;
      for (const d of classUsageDiagnosticsForSource(sc.text, usage)) {
        context.report({
          loc: { start: sc.getLocFromIndex(d.start), end: sc.getLocFromIndex(d.end) },
          message: d.message,
        });
      }
    };
    return {
      // JSX (class conventions): scan the whole source so both static `className="…"` and dynamic
      // bindings — `:class`, `class:name`, `className={\`…\`}`, arrays, quoted object keys — are read,
      // matching the language server (`scanClassUsages`). `Program` fires for JS/JSX, not HTML.
      Program: reportSourceDiagnostics,
      // HTML (@html-eslint): class usage scans run on the document source (static classes only), and
      // now include host tag context for `@element` checks.
      Document: reportSourceDiagnostics,
    };
  },
};
