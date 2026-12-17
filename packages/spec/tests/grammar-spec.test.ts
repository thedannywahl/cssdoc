import { fileURLToPath } from "node:url";

import { Grammar, Nonterminal, Production, TerminalLiteral } from "grammarkdown";
import type { Node } from "grammarkdown";
import { expect, test } from "vite-plus/test";

import { PATTERN_DEFINITIONS } from "../../regex/src/definitions.ts";
import { CSSDOC_TAGS } from "../src/index.ts";

// The grammar spec is the source of truth for the doc-comment shape (grammar/CssDoc.grammarkdown); the
// runtime parser in grammar.ts conforms to it. This test keeps the spec honest: it must be valid
// grammarkdown with no error-level diagnostics. (grammarkdown message templates aren't substituted in
// getDiagnosticInfos, so surface the line + raw template on failure — enough to locate the problem.)
const SPEC = fileURLToPath(new URL("../grammar/CssDoc.grammarkdown", import.meta.url));
type PatternDefinition = (typeof PATTERN_DEFINITIONS)[keyof typeof PATTERN_DEFINITIONS];

function patternAssociationErrors(
  name: string,
  pattern: PatternDefinition,
  productions: ReadonlySet<string | undefined>,
): string[] {
  const errors: string[] = [];
  if (!pattern.grammarRule) {
    if (pattern.grammarSource || pattern.grammarRelation) errors.push(`${name}: missing rule`);
    return errors;
  }
  if (!pattern.grammarSource || !pattern.grammarRelation) errors.push(`${name}: incomplete link`);
  if (pattern.grammarSource === "cssdoc" && !productions.has(pattern.grammarRule)) {
    errors.push(`${name}: unknown production ${pattern.grammarRule}`);
  }
  return errors;
}

test("CssDoc.grammarkdown is a valid grammarkdown spec", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.check();
  const errors = grammar.diagnostics
    .getDiagnosticInfos()
    .filter((info) => !info.warning)
    .map((info) => `line ${(info.range?.start?.line ?? -1) + 1}: ${info.message}`);

  expect(errors).toEqual([]);
});

test("the grammar includes every standard tag in its reachable block or inline productions", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const productions = new Map(
    grammar.rootFiles[0].elements
      .filter((element): element is Production => element instanceof Production)
      .map((production) => [production.name.text, production]),
  );
  const collectTerminals = (root: Production): Set<string> => {
    const reachable = new Set<string>();
    const terminals = new Set<string>();
    const visit = (node: Node): void => {
      if (node instanceof TerminalLiteral && node.text) terminals.add(node.text);
      if (node instanceof Nonterminal && node.name.text && !reachable.has(node.name.text)) {
        reachable.add(node.name.text);
        const target = productions.get(node.name.text);
        if (target) visit(target);
      }
      for (const child of node.children()) visit(child);
    };
    visit(root);
    return terminals;
  };
  const block = productions.get("BlockTag");
  const inline = productions.get("InlineTag");
  const headerMetadata = productions.get("HeaderMetadata");

  expect(block).toBeDefined();
  expect(inline).toBeDefined();
  expect(headerMetadata).toBeDefined();

  if (!block || !inline || !headerMetadata) throw new Error("Missing tag productions");
  const terminals = new Set([
    ...collectTerminals(block),
    ...collectTerminals(inline),
    ...collectTerminals(headerMetadata),
  ]);
  const proseInlineTerminals = collectTerminals(inline);
  const metadataTerminals = collectTerminals(headerMetadata);

  const missing = CSSDOC_TAGS.filter((tag) =>
    tag.kind === "inline" ? !terminals.has(tag.name) : !terminals.has(`@${tag.name}`),
  ).map((tag) => tag.name);

  expect(missing).toEqual([]);
  expect(
    CSSDOC_TAGS.filter((tag) => tag.headerOnly).every(({ name }) => metadataTerminals.has(name)),
  ).toBe(true);
  expect(
    CSSDOC_TAGS.filter((tag) => tag.headerOnly).some(({ name }) => proseInlineTerminals.has(name)),
  ).toBe(false);
});

test("the grammar includes each supported description separator", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const separator = grammar.rootFiles[0].elements.find(
    (element): element is Production =>
      element instanceof Production && element.name.text === "Separator",
  );

  expect(separator).toBeDefined();

  if (!separator) throw new Error("Missing Separator production");
  const terminals: string[] = [];
  const visit = (node: Node): void => {
    if (node instanceof TerminalLiteral && node.text) terminals.push(node.text);
    for (const child of node.children()) visit(child);
  };
  visit(separator);

  expect(terminals).toEqual(["—", "-"]);
});

test("pattern associations identify an existing cssdoc production and their relationship", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const productions = new Set(
    grammar.rootFiles[0].elements
      .filter((element): element is Production => element instanceof Production)
      .map((production) => production.name.text),
  );
  const errors = Object.entries(PATTERN_DEFINITIONS).flatMap(([name, pattern]) =>
    patternAssociationErrors(name, pattern, productions),
  );

  expect(errors).toEqual([]);
});

test("the separator pattern matches the grammar's terminal alternatives", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const production = grammar.rootFiles[0].elements.find(
    (element): element is Production =>
      element instanceof Production && element.name.text === "Separator",
  );
  if (!production) throw new Error("Missing Separator production");
  const terminals: string[] = [];
  const visit = (node: Node): void => {
    if (node instanceof TerminalLiteral && node.text) terminals.push(node.text);
    for (const child of node.children()) visit(child);
  };
  visit(production);
  const { source, flags } = PATTERN_DEFINITIONS.CSSDOC_DESCRIPTION_SEPARATOR;
  const pattern = new RegExp(`^(?:${source})$`, flags);

  expect(terminals.filter((terminal) => !pattern.test(terminal))).toEqual([]);
  expect(["", "–", "--", "---"].filter((invalid) => pattern.test(invalid))).toEqual([]);
});

test("tag descriptions include the whitespace used by the parser around separators", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const source = grammar.rootFiles[0];
  const production = source.elements.find(
    (element): element is Production =>
      element instanceof Production && element.name.text === "PartTag",
  );
  if (!production?.body) throw new Error("Missing PartTag body");

  expect(production.body.getText(source)).toContain(
    "PartSelector WhiteSpace Separator WhiteSpace Description",
  );
});

test("the grammar describes scoped surface metadata and block effects", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const source = grammar.rootFiles[0];
  const body = (name: string): string => {
    const production = source.elements.find(
      (element): element is Production =>
        element instanceof Production && element.name.text === name,
    );
    if (!production?.body) throw new Error(`Missing ${name} body`);
    return production.body.getText(source);
  };

  expect(body("ModifierTag")).toContain("ModifierMetadataList WhiteSpace Separator");

  for (const metadata of [
    "AsMetadata",
    "InteractionMetadata",
    "GlobalMetadata",
    "DeprecatedMetadata",
    "ReplacementMetadata",
    "AliasMetadata",
  ]) {
    expect(body("ModifierMetadata")).toContain(metadata);
  }

  expect(body("PartTag")).toContain("PartSelector WhiteSpace AsMetadata");
  expect(body("ModifierName")).toContain("BareModifierName");
  expect(body("PartSelector")).toContain("trailing wildcard");
  expect(body("WrapperTag")).toContain("PartSelector WhiteSpace AsMetadata");
  expect(body("ElementTag")).toContain("ElementBody WhiteSpace ProfileMetadata");
  expect(body("AffectsTag")).toContain("EffectSource WhiteSpace? `->` WhiteSpace? EffectTargets");
  expect(body("EffectTargets")).toContain("`,`");
  expect(body("BlockTag")).toContain("AffectsTag");
});

test("prose-only blocks require dividers and structured headers retain subjects", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const source = grammar.rootFiles[0];
  const body = (name: string): string => {
    const production = source.elements.find(
      (element): element is Production =>
        element instanceof Production && element.name.text === name,
    );
    if (!production?.body) throw new Error(`Missing ${name} body`);
    return production.body.getText(source);
  };

  expect(body("StageTag")).toContain("ReleaseStage WhiteSpace Separator");
  expect(body("SinceTag")).toContain("RecordName WhiteSpace Separator");
  expect(body("GroupTag")).toContain("GroupName WhiteSpace Separator WhiteSpace Description");
  expect(body("DeprecatedTag")).toContain("RecordReference WhiteSpace Separator");
  expect(body("LinePrefix")).toContain("FramingSpace?");
  expect(body("FramingSpace")).toContain("exactly one ASCII space");
  expect(body("TextRun")).toContain("no unescaped inline tag outside a code span or code fence");
  expect(body("PseudoTag")).toContain("PseudoElementSubject");
  expect(body("PseudoTag")).toContain("PartPseudoElementSubject WhiteSpace AsMetadata");
  expect(body("PartPseudoElementSubject")).toContain("PartSelector `::` Identifier");

  for (const name of ["ContainerTag", "SupportsTag", "MediaTag"]) {
    expect(body(name)).toContain("ConditionPrelude WhiteSpace Separator");
  }
});

test("the structure grammar retains nodes, scope boundaries, variants, and references", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const source = grammar.rootFiles[0];
  const production = source.elements.find(
    (element): element is Production =>
      element instanceof Production && element.name.text === "StructureNode",
  );
  if (!production?.body) throw new Error("Missing StructureNode body");
  const body = production.body.getText(source);

  expect(body).toContain("Selector `{` StructureNodeList?");
  expect(body).toContain("`@scope`");
  expect(body).toContain("`@variant`");
  expect(body).toContain("StructureReference");
});

test("the state grammar includes functional custom-state selectors", async () => {
  const grammar = new Grammar([SPEC]);
  await grammar.parse();
  const source = grammar.rootFiles[0];
  const production = source.elements.find(
    (element): element is Production =>
      element instanceof Production && element.name.text === "StateName",
  );
  if (!production?.body) throw new Error("Missing StateName body");

  expect(production.body.getText(source)).toContain(
    "`:state` `(` WhiteSpace? StateArgument WhiteSpace? `)`",
  );
});
