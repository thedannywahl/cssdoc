import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Expression, Node, ObjectLiteralExpression, SourceFile } from "typescript/ast";
import {
  isIdentifier,
  isObjectLiteralExpression,
  isPropertyAssignment,
  isStringLiteral,
  isVariableStatement,
} from "typescript/ast/is";
import { API } from "typescript/sync";
import { createMarkdownRenderer } from "vitepress";

import {
  PATTERN_DEFINITIONS,
  type NamedRegExp,
  type UnifiedPatternDef,
} from "../../../packages/regex/src/index.ts";
import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";

/** One serializable pattern for the grammar reference. */
interface PatternReferenceRow {
  name: string;
  description: string;
  source: string;
  codeGroupHtml: string;
  flags: string;
  grammarRule?: string;
  grammarRelation?: "exact" | "fragment" | "related";
  fixtures: UnifiedPatternDef["fixtures"];
}

/** Patterns grouped by grammar association or registry tier. */
interface PatternReferenceGroup {
  id: string;
  name: string;
  description: string;
  patterns: PatternReferenceRow[];
}

/** Data supplied to the reference page by VitePress. */
export declare const data: PatternReferenceGroup[];

/** Directory containing the native regex definitions shown in the reference. */
const definitions = new URL("../../../packages/regex/src/definitions/", import.meta.url);
/** Matches rendered input and label tags in fenced code-group HTML. */
const CODE_GROUP_TAG = /<(?:input|label) [^>]+>/gu;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures tab-group attributes that need unique IDs in each rendered pattern card. */
const CODE_GROUP_ATTRIBUTE =
  /(?<attribute>name|id|for)="(?<identifier>(?:group|tab)-\d+)"/gu as NamedRegExp<
    LocalCaptureNames["data/pattern-reference.data.CODE_GROUP_ATTRIBUTE"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Provides display names and descriptions for regex tiers. */
const tierSections: Record<
  UnifiedPatternDef["tier"],
  Pick<PatternReferenceGroup, "name" | "description">
> = {
  0: {
    name: "Characters and character classes",
    description:
      "These are the building blocks for larger patterns. They cover literal punctuation, letter and digit ranges, whitespace, and boundaries between words.",
  },
  1: {
    name: "Web languages and common syntax",
    description:
      "These patterns recognize syntax around embedded CSS, including HTML tags and attributes, JavaScript tagged templates, and Markdown fences. They also cover shared syntax such as comment markers and file extensions.",
  },
  2: {
    name: "Doc-comment tags and selectors",
    description:
      "These patterns recognize doc-comment tag names and the references they can contain, including component classes, pseudo-selectors, and record kinds used in structure trees.",
  },
  3: {
    name: "Tokenizer patterns",
    description:
      "These patterns break doc comments into tokens such as tag names, selectors, custom properties, and reference numbers. They also identify media profiles on structure references.",
  },
  4: {
    name: "Composite patterns",
    description: "These patterns combine multiple rules to recognize larger constructs.",
  },
};

/** Collects top-level variable initializers from an authored TypeScript file. */
function authoredDeclarations(file: SourceFile): Map<string, Expression> {
  const declarations = new Map<string, Expression>();
  for (const statement of file.statements) {
    if (!isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (isIdentifier(declaration.name) && declaration.initializer) {
        declarations.set(declaration.name.text, declaration.initializer);
      }
    }
  }
  return declarations;
}

/** Records the authored source text for one regex definition object. */
function recordAuthoredPattern(
  node: ObjectLiteralExpression,
  file: SourceFile,
  declarations: Map<string, Expression>,
  authored: Map<string, string>,
): void {
  const properties = node.properties.filter(isPropertyAssignment);
  const name = properties.find((property) => property.name.getText(file) === "name")?.initializer;
  const sourceProperty = properties.find((property) => {
    const key = property.name.getText(file);
    return key === "regex" || key === "source";
  });
  if (!name || !isStringLiteral(name) || !sourceProperty) return;
  const start = sourceProperty.getStart(file);
  const { line } = file.getLineAndCharacterOfPosition(start);
  const indent = file.text.slice(file.getLineStarts()[line], start);
  const { initializer } = sourceProperty;
  const declaration = isIdentifier(initializer) ? declarations.get(initializer.text) : initializer;
  if (!declaration) {
    throw new Error(`Missing authored declaration for ${name.text} in ${file.fileName}`);
  }
  authored.set(name.text, declaration.getText(file).replaceAll(`\n${indent}`, "\n"));
}

/** Reads native regex declarations and maps pattern names to their authored source. */
function readAuthoredPatterns(): Map<string, string> {
  const authored = new Map<string, string>();
  const api = new API({ cwd: process.cwd() });
  try {
    for (const filename of readdirSync(definitions)) {
      if (!filename.startsWith("tier-") || !filename.endsWith(".ts")) continue;
      const sourceFile = fileURLToPath(new URL(filename, definitions));
      const lease = api.createSourceFile(sourceFile, readFileSync(sourceFile, "utf8"));
      try {
        const file = lease.sourceFile;
        const declarations = authoredDeclarations(file);
        const visit = (node: Node): void => {
          if (isObjectLiteralExpression(node)) {
            recordAuthoredPattern(node, file, declarations, authored);
          }
          node.forEachChild(visit);
        };
        visit(file);
      } finally {
        lease.dispose();
      }
    }
    return authored;
  } finally {
    api.close();
  }
}

/** Renders code with a fence longer than any tilde run in its contents. */
function codeFence(language: string, title: string, source: string): string {
  // A fence longer than any run of tildes keeps the code literal.
  const fenceLength = Math.max(
    3,
    ...Array.from(source.matchAll(/~+/gu), ([run]) => run.length + 1),
  );
  const fence = "~".repeat(fenceLength);
  return `${fence}${language} [${title}]\n${source}\n${fence}`;
}

/** Renders actual and resolved regex source in an isolated VitePress code group. */
async function renderPatternCodeGroup(
  markdown: Awaited<ReturnType<typeof createMarkdownRenderer>>,
  pattern: UnifiedPatternDef,
  actual: string,
): Promise<string> {
  const codeGroup = await markdown.renderAsync(
    [
      "::: code-group",
      codeFence("ts", "Actual", actual),
      codeFence("regex", "Resolved", pattern.source),
      ":::",
    ].join("\n\n"),
  );
  // VitePress numbers tabs within each render. Scope the radio IDs and names to each card.
  return codeGroup.replaceAll(CODE_GROUP_TAG, (tag) =>
    tag.replaceAll(CODE_GROUP_ATTRIBUTE, `$<attribute>="regex-${pattern.name}-$<identifier>"`),
  );
}

/** Selects the documentation group associated with a registry pattern. */
function patternGroup(
  pattern: UnifiedPatternDef,
  cssdoc: PatternReferenceGroup,
  css: PatternReferenceGroup,
  tiers: Map<number, PatternReferenceGroup>,
): PatternReferenceGroup {
  if (pattern.grammarSource === "cssdoc") return cssdoc;
  if (pattern.grammarSource === "css") return css;
  let group = tiers.get(pattern.tier);
  if (!group) {
    group = { id: `tier-${pattern.tier}`, ...tierSections[pattern.tier], patterns: [] };
    tiers.set(pattern.tier, group);
  }
  return group;
}

/** Creates the serializable row consumed by the pattern reference page. */
function patternReferenceRow(
  pattern: UnifiedPatternDef,
  codeGroupHtml: string,
): PatternReferenceRow {
  return {
    name: pattern.name,
    description: pattern.description,
    source: pattern.source,
    codeGroupHtml,
    flags: pattern.flags ?? "",
    grammarRule: pattern.grammarRule,
    grammarRelation: pattern.grammarRelation,
    fixtures: pattern.fixtures,
  };
}

/** Load the registry at build time for the pattern reference. */
const loader: { watch: string; load: () => Promise<PatternReferenceGroup[]> } = {
  watch: "../../../packages/regex/src/**/*.ts",
  async load(): Promise<PatternReferenceGroup[]> {
    const markdown = await createMarkdownRenderer(process.cwd());
    const authored = readAuthoredPatterns();
    const cssdoc: PatternReferenceGroup = {
      id: "cssdoc-grammar",
      name: "cssdoc grammar",
      description:
        "Each pattern here links to a production in the formal grammar. The patterns recognize pieces of a doc comment, from comment delimiters and tag names through selectors and structure references.",
      patterns: [],
    };
    const css: PatternReferenceGroup = {
      id: "css-grammar",
      name: "CSS grammar",
      description:
        "These patterns correspond to productions in CSS specifications. Use this section to look up patterns for identifiers, numbers, dimensions, hashes, and other CSS tokens.",
      patterns: [],
    };
    const tiers = new Map<number, PatternReferenceGroup>();
    for (const pattern of Object.values(PATTERN_DEFINITIONS)) {
      const actual = authored.get(pattern.name);
      if (actual === undefined) throw new Error(`Missing authored regex pattern: ${pattern.name}`);
      const codeGroupHtml = await renderPatternCodeGroup(markdown, pattern, actual);
      patternGroup(pattern, cssdoc, css, tiers).patterns.push(
        patternReferenceRow(pattern, codeGroupHtml),
      );
    }
    const groups = [cssdoc, css, ...[...tiers].sort(([a], [b]) => b - a).map(([, group]) => group)];
    for (const group of groups) group.patterns.sort((a, b) => a.name.localeCompare(b.name, "en"));
    return groups;
  },
};

export default loader;
