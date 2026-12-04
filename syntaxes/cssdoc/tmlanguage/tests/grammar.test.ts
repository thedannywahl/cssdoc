import { CSSDOC_TAG_NAMES } from "@cssdoc/spec";
import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import atRuleGrammar from "../cssdoc.atrules.injection.tmLanguage.json" with { type: "json" };
import grammar from "../cssdoc.injection.tmLanguage.json" with { type: "json" };
import cssdocGrammar, {
  buildAtRuleInjectionGrammar,
  buildInjectionGrammar,
  cssdocAtRules,
} from "../src/index.ts";

function addIncludeValue(
  key: string,
  value: unknown,
  references: Set<string>,
  pending: unknown[],
): void {
  if (key === "include" && typeof value === "string" && value.startsWith("#")) {
    references.add(value.slice(1));
  } else {
    pending.push(value);
  }
}

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function visitIncludeNode(node: unknown, references: Set<string>, pending: unknown[]): void {
  if (isUnknownArray(node)) {
    pending.push(...node);
    return;
  }
  if (typeof node !== "object" || node === null) return;
  for (const [key, value] of Object.entries(node)) {
    addIncludeValue(key, value, references, pending);
  }
}

function includeReferences(...roots: unknown[]): Set<string> {
  const references = new Set<string>();
  const pending = [...roots];
  while (pending.length > 0) {
    visitIncludeNode(pending.pop(), references, pending);
  }
  return references;
}

test.each([
  ["```", "````"],
  ["~~~~", "~~~~~"],
])("fenced code suppresses cssdoc tags until a matching %s fence closes", async (open, close) => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const code = [
      "/**",
      " * @example",
      ` * ${open}css`,
      " * @component hidden",
      " * {@link hidden}",
      ` * ${open.slice(0, -1)}`,
      " * @part hidden",
      ` * ${close}`,
      " * @remarks - visible",
      " */",
    ].join("\n");
    const lines = highlighter.codeToTokensBase(code, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const hasTag = (line: number) =>
      lines[line]?.some((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
        ),
      );
    expect(hasTag(1)).toBe(true);
    expect(hasTag(3)).toBe(false);
    expect(hasTag(4)).toBe(false);
    expect(hasTag(6)).toBe(false);
    expect(hasTag(8)).toBe(true);
  } finally {
    highlighter.dispose();
  }
});

test("indented code hides tags without hiding unindented comments", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(
      [
        "/**",
        " * @example",
        " *     @component hidden",
        " *     {@link hidden}",
        " * \t@part hidden",
        " * @remarks - visible",
        " *     code */",
        "/** @component visible */",
      ].join("\n"),
      { lang: "css", theme: "github-light", includeExplanation: "scopeName" },
    );
    const tagged = (line: number) =>
      lines[line]?.filter((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
        ),
      );
    expect(tagged(1)?.map((token) => token.content)).toEqual(["@example"]);
    expect(tagged(2)).toEqual([]);
    expect(tagged(3)).toEqual([]);
    expect(tagged(4)).toEqual([]);
    expect(tagged(5)?.map((token) => token.content)).toEqual(["@remarks"]);
    expect(tagged(7)?.map((token) => token.content)).toEqual(["@component"]);
  } finally {
    highlighter.dispose();
  }
});

test.each([
  ["@scope (.card) - Scope documentation.", "@scope"],
  ["@remarks - Documentation with {braces}.", "@remarks"],
])("structure highlighting ends before %s", async (following, tag) => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(
      [
        "/**",
        " * @structure",
        " * .card {",
        " * @scope (.card)",
        " * {",
        " *   @variant compact {",
        " *     @component button {}",
        ' *     .label[data-icon="{"] {}',
        " *   }",
        " * }",
        " * }",
        ` * ${following}`,
        " */",
      ].join("\n"),
      { lang: "css", theme: "github-light", includeExplanation: "scopeName" },
    );
    const scopes = (line: number, content: string) =>
      lines[line]
        ?.filter((token) => token.content === content)
        .flatMap((token) =>
          (token.explanation ?? []).flatMap((part) => part.scopes.map((scope) => scope.scopeName)),
        ) ?? [];
    expect(scopes(3, "@scope")).toContain("storage.type.class.cssdoc");
    expect(scopes(5, "@variant")).toContain("storage.type.class.cssdoc");
    expect(scopes(6, "@component")).toContain("storage.type.class.cssdoc");
    expect(scopes(7, ".label")).toContain("entity.other.attribute-name.part.cssdoc");
    expect(scopes(11, tag)).toContain("storage.type.class.cssdoc");
    expect(scopes(11, tag)).not.toContain("meta.structure.cssdoc");
  } finally {
    highlighter.dispose();
  }
});

test.each([" * ```", " * ``` */"])(
  "an unclosed fence stops at the comment boundary: %s",
  async (fence) => {
    const highlighter = await createHighlighter({
      langs: [cssdocGrammar, "css"],
      themes: ["github-light"],
    });
    try {
      const code = [
        "/**",
        " * @example",
        fence,
        ...(fence.endsWith("*/") ? [] : [" * @component hidden", " */"]),
        "/** @component visible */",
      ].join("\n");
      const lines = highlighter.codeToTokensBase(code, {
        lang: "css",
        theme: "github-light",
        includeExplanation: "scopeName",
      });
      const scopes = (line: number) =>
        lines[line]?.flatMap((token) =>
          (token.explanation ?? []).flatMap((part) => part.scopes.map((scope) => scope.scopeName)),
        );
      expect(scopes(fence.endsWith("*/") ? 2 : 3)).not.toContain("storage.type.class.cssdoc");
      expect(scopes(lines.length - 1)).toContain("storage.type.class.cssdoc");
    } finally {
      highlighter.dispose();
    }
  },
);

test("inline code hides tags inside its span until a matching delimiter or comment boundary", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const code = [
      "/**",
      " * `{@link hidden}` and {@link visible}",
      " * `` ` {@link hidden} ` `` and {@link visible}",
      " * ` unmatched",
      " * @component visible",
      " */",
    ].join("\n");
    const lines = highlighter.codeToTokensBase(code, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const tagText = (line: number) =>
      lines[line]
        ?.filter((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        )
        .map((token) => token.content)
        .join("");
    expect(tagText(1)).toBe("@link");
    expect(tagText(2)).toBe("@link");
    expect(tagText(4)).toBe("");
  } finally {
    highlighter.dispose();
  }
});

test("inline code hides tags inside matched multiline backtick spans", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const code = [
      "/**",
      " * `start",
      " * {@link hidden}",
      " * end` and {@link visible}",
      " */",
    ].join("\n");
    const lines = highlighter.codeToTokensBase(code, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const hasLinkTag = (line: number) =>
      lines[line]?.some(
        (token) =>
          token.content === "@link" &&
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
      );
    expect(hasLinkTag(2)).toBe(false);
    expect(hasLinkTag(3)).toBe(true);
  } finally {
    highlighter.dispose();
  }
});

test("escaped inline-code openers do not hide tags, but even backslashes allow code", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const code = [
      "/**",
      " * \\`{@link visible}`",
      " * \\\\`{@link hidden}` and {@link visible}",
      " * \\\\\\`{@link visible}`",
      " */",
    ].join("\n");
    const lines = highlighter.codeToTokensBase(code, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const tagCount = (line: number) =>
      lines[line]?.filter((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
        ),
      ).length;
    expect(tagCount(1)).toBe(1);
    expect(tagCount(2)).toBe(1);
    expect(tagCount(3)).toBe(1);
  } finally {
    highlighter.dispose();
  }
});

test.each([
  "/* cssdoc-disable undocumented-surface(@modifier, part) - reason @component */",
  "/* cssdoc-disable undocumented-surface(@modifier, part)\n- reason @component */",
  "/*\ncssdoc-disable undocumented-surface(@modifier, part) - reason @component */",
])("directives highlight scoped tags separately from reasons", async (code) => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(code, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const tagged = lines
      .flat()
      .filter((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
        ),
      )
      .map((token) => token.content);
    expect(tagged).toEqual(["@modifier", "part"]);
  } finally {
    highlighter.dispose();
  }
});

test.each(["css", "scss", "less"] as const)(
  "only doc comments highlight cssdoc tags in %s",
  async (lang) => {
    const highlighter = await createHighlighter({
      langs: [cssdocGrammar, lang],
      themes: ["github-light"],
    });
    try {
      const code = [
        "/* @component hidden; /** @component nested; see @media print */",
        "/** @component visible */",
        "/* cssdoc-disable missing-summary */",
      ].join("\n");
      const lines = highlighter.codeToTokensBase(code, {
        lang,
        theme: "github-light",
        includeExplanation: "scopeName",
      });
      const hasTag = (line: number) =>
        lines[line].some((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        );
      expect(hasTag(0)).toBe(false);
      expect(hasTag(1)).toBe(true);
      expect(
        lines[2].some(
          (token) =>
            token.content.includes("cssdoc-disable") &&
            token.explanation?.some((part) =>
              part.scopes.some((scope) => scope.scopeName === "keyword.control.directive.cssdoc"),
            ),
        ),
      ).toBe(true);
    } finally {
      highlighter.dispose();
    }
  },
);

test("is a well-formed injection grammar", () => {
  expect(grammar.scopeName).toBe("text.cssdoc");
  expect(grammar.injectionSelector).toContain("source.css");
  expect(Array.isArray(grammar.patterns)).toBe(true);
  expect(grammar.patterns.length).toBeGreaterThan(0);
});

test("the committed JSON is in sync with the builder (run `vp run build && vp run generate`)", () => {
  expect(grammar).toEqual(buildInjectionGrammar());
  expect(atRuleGrammar).toEqual(buildAtRuleInjectionGrammar());
});

test("at-rule grammar is a well-formed injection grammar", () => {
  expect(atRuleGrammar.scopeName).toBe("source.css.cssdoc.atrules");
  expect(atRuleGrammar.injectionSelector).toContain("source.css");
  expect(Array.isArray(atRuleGrammar.patterns)).toBe(true);
  expect(atRuleGrammar.patterns.length).toBeGreaterThan(0);
});

test.each(["css", "scss", "less"] as const)(
  "injects custom record at-rules into real %s grammar without touching native at-rules or comments",
  async (lang) => {
    const highlighter = await createHighlighter({
      langs: [cssdocAtRules, lang],
      themes: ["github-light"],
    });
    try {
      const lines = highlighter.codeToTokensBase(
        "@component card (--wide) {}\n@media screen {}\n/* @component hidden */\n",
        { lang, theme: "github-light", includeExplanation: "scopeName" },
      );
      const tagged = (line: number) =>
        lines[line].filter((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        );
      expect(tagged(0).map((token) => token.content)).toEqual(["@component"]);
      expect(tagged(1)).toEqual([]);
      expect(tagged(2)).toEqual([]);
      const profile = lines[0].find((token) => token.content.includes("--wide"));
      expect(
        profile?.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "support.type.custom-property.cssdoc"),
        ),
      ).toBe(true);
    } finally {
      highlighter.dispose();
    }
  },
);

test("highlights a standalone custom property in a doc comment, not an identifier suffix", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase("/** Use --theme and foo--suffix. */", {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const highlighted = lines[0]
      .filter((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "support.type.custom-property.cssdoc"),
        ),
      )
      .map((token) => token.content);
    expect(highlighted).toEqual(["--theme"]);
  } finally {
    highlighter.dispose();
  }
});

test("every standard tag from @cssdoc/spec appears in a grammar rule", () => {
  const rules = JSON.stringify(grammar.repository);
  for (const name of CSSDOC_TAG_NAMES) {
    expect(rules, `missing @${name}`).toContain(name);
  }
});

test("legacy @summary is not highlighted as a CSSDoc tag", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(
      "/**\n * @component button - Button.\n * @summary Legacy summary.\n */",
      { lang: "css", theme: "github-light", includeExplanation: "scopeName" },
    );
    const tags = (line: number) =>
      lines[line]?.filter((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
        ),
      );
    expect(tags(1)?.map((token) => token.content)).toContain("@component");
    expect(tags(2)).toHaveLength(0);
  } finally {
    highlighter.dispose();
  }
});

test("every #include resolves to a repository rule", () => {
  const repo: Record<string, unknown> = grammar.repository ?? {};
  const refs = includeReferences(grammar.patterns, repo);
  const missing = [...refs].filter((ref) => !(ref in repo));
  expect(missing).toEqual([]);
});

test("member names get semantic scopes: record name, modifier like part, cssstate like property", () => {
  const g = buildInjectionGrammar();
  expect(g.repository["record-tag"]?.captures?.["2"]?.name).toBe("entity.name.type.cssdoc");
  // A modifier's value uses the same scope as a part.
  expect(g.repository["modifier-tag"]?.captures?.["2"]?.name).toBe(
    g.repository["part-tag"]?.captures?.["2"]?.name,
  );
  // A cssstate's value uses the same scope as a custom property.
  expect(g.repository["state-tag"]?.captures?.["2"]?.name).toBe(
    g.repository["property-tag"]?.captures?.["2"]?.name,
  );
  // @component / @cssstate no longer fall through to the value-less keyword rule.
  expect(g.repository["block-tag"]?.match).not.toContain("component");
  expect(g.repository["block-tag"]?.match).not.toContain("cssstate");
});

test("@scope is highlighted as a tag rather than falling through to a plain block tag", () => {
  const g = buildInjectionGrammar();
  expect(g.repository["scope-tag"]?.match).toContain("scope");
  expect(g.repository["scope-tag"]?.captures?.["1"]?.name).toBe("storage.type.class.cssdoc");
  expect(g.repository["block-tag"]?.match).not.toContain("scope");
});

/* oxlint-disable eslint/require-unicode-regexp -- TextMate patterns use Oniguruma syntax. */

test("@selector and @pseudo have value highlighting, but @class is not a tag", () => {
  const g = buildInjectionGrammar();
  const partTagMatch = g.repository["part-tag"]?.match ?? "";
  expect(partTagMatch).toContain("selector");
  expect(partTagMatch).toContain("pseudo");
  expect(new RegExp(partTagMatch).test("@class .example")).toBe(false);
  // These should NOT be in block-tag since they have values.
  expect(g.repository["block-tag"]?.match).not.toContain("selector");
  expect(g.repository["block-tag"]?.match).not.toContain("pseudo");
  expect(new RegExp(g.repository["block-tag"]?.match ?? "").test("@class")).toBe(false);
});

/* oxlint-enable eslint/require-unicode-regexp */

test("@structure region highlights nested @scope and @variant with names", () => {
  const g = buildInjectionGrammar();
  const structurePatterns = g.repository["structure-tag"]?.patterns ?? [];
  const patternsStr = JSON.stringify(structurePatterns);
  expect(patternsStr).toContain("scope");
  expect(patternsStr).toContain("variant");
  const scopePattern = structurePatterns.find(
    (p: unknown) =>
      typeof p === "object" &&
      p !== null &&
      "match" in p &&
      typeof p.match === "string" &&
      p.match.includes("scope"),
  );
  expect(scopePattern).toBeDefined();
  if (!scopePattern || typeof scopePattern.match !== "string") {
    throw new TypeError("Expected a scope pattern");
  }
  const SCOPE = new RegExp(scopePattern.match, "u");
  const scopeMatch = SCOPE.exec("@scope (.menu) {");
  expect(scopeMatch?.[0]).toBe("@scope");
  expect(SCOPE.exec("@scope-menu (.menu) {")).toBeNull();

  const structureTagPattern = structurePatterns.find(
    (p: unknown) =>
      typeof p === "object" &&
      p !== null &&
      "match" in p &&
      typeof p.match === "string" &&
      p.match.includes("variant"),
  );
  expect(structureTagPattern).toBeDefined();
  const nestedVariant = "  .menu {\n    @variant compact {";
  if (!structureTagPattern || typeof structureTagPattern.match !== "string") {
    throw new TypeError("Expected a variant pattern");
  }
  const VARIANT = new RegExp(structureTagPattern.match, "u");
  const variantMatch = VARIANT.exec(nestedVariant);
  expect(variantMatch?.[1]).toBe("@variant");
  expect(variantMatch?.[2]).toBe("compact");
  expect(structureTagPattern.captures).toBeDefined();
  const memberMatch = VARIANT.exec("@member menu");
  expect(memberMatch?.[1]).toBe("@member");
  expect(memberMatch?.[2]).toBe("menu");
});

test.each([
  "optional",
  "opt",
  "many",
  "one-or-more",
  "more",
  "max-5",
  "one-or-more:max-3",
  "more:max-4",
])("@structure component references include the full :%s cardinality", (cardinality) => {
  const pattern = buildInjectionGrammar().repository["structure-tag"]?.patterns?.[0]?.match;
  expect(pattern).toBeDefined();
  const COMPONENT_REFERENCE = new RegExp(pattern!, "u");
  const match = COMPONENT_REFERENCE.exec(`@component button:${cardinality}`);
  expect(match?.[2]).toBe(`button:${cardinality}`);
});

test("@structure region highlights slot declarations", () => {
  const g = buildInjectionGrammar();
  const structurePatterns = g.repository["structure-tag"]?.patterns ?? [];
  const patternsStr = JSON.stringify(structurePatterns);
  expect(patternsStr).toContain("slot");
  // Should handle slot with optional attributes: slot[name="x"]
  const slotPattern = structurePatterns.find(
    (p: unknown) =>
      typeof p === "object" &&
      p !== null &&
      "match" in p &&
      (p as Record<string, unknown>).match?.toString().includes("slot"),
  );
  expect(slotPattern).toBeDefined();
});

test("@structure region highlights cardinality modifiers", () => {
  const g = buildInjectionGrammar();
  const structurePatterns = g.repository["structure-tag"]?.patterns ?? [];
  const patternsStr = JSON.stringify(structurePatterns);
  // Should have pattern for :optional, :max-N, etc.
  expect(patternsStr).toContain(":[a-z]");
  const cardinalityPattern = structurePatterns.find(
    (p: unknown) =>
      typeof p === "object" &&
      p !== null &&
      "match" in p &&
      (p as Record<string, unknown>).match?.toString().includes(":"),
  );
  expect(cardinalityPattern).toBeDefined();
});

/* oxlint-disable eslint/require-unicode-regexp -- TextMate patterns use Oniguruma syntax. */

test("record-tag highlights a dotted qualified name in full, not just the segment before the dot", () => {
  const g = buildInjectionGrammar();
  const re = new RegExp(g.repository["record-tag"]?.match ?? "");
  const m = "@component menu.item".match(re);
  expect(m?.[2]).toBe("menu.item");
});

test("@ref has a dedicated numeric capture", () => {
  const g = buildInjectionGrammar();
  expect(g.repository["ref-tag"]?.match).toContain("ref");
  expect(g.repository["ref-tag"]?.captures?.["2"]?.name).toBe("constant.numeric.cssdoc");
});

test.each(["memberOf", "member"])("@%s highlights its name without positional private", (tag) => {
  const rule = buildInjectionGrammar().repository["member-tag"];
  const pattern = new RegExp(rule?.match ?? "");
  const match = `@${tag} side-nav-bar private`.match(pattern);
  expect(match?.[0]).toBe(`@${tag} side-nav-bar`);
  expect(match?.slice(1)).toEqual([`@${tag}`, "side-nav-bar"]);
  expect(`@${tag} panel`.match(pattern)?.slice(1)).toEqual([`@${tag}`, "panel"]);
  expect("@members tab, panel".match(pattern)).toBeNull();
  expect("private".match(pattern)).toBeNull();
  expect(rule?.captures?.["1"]?.name).toBe("storage.type.class.cssdoc");
  expect(rule?.captures?.["2"]?.name).toBe("entity.name.type.cssdoc");
});

/* oxlint-enable eslint/require-unicode-regexp */

test("@annotation is highlighted as a block tag", () => {
  const g = buildInjectionGrammar();
  expect(g.repository["block-tag"]?.match).not.toContain("annotations");
  expect(g.repository["block-tag"]?.match).toContain("annotation");
});

/* oxlint-disable eslint/require-unicode-regexp -- TextMate patterns use Oniguruma syntax. */

test("at-rule grammar highlights typed record refs and profile suffixes", () => {
  const g = buildAtRuleInjectionGrammar();
  const recordCaptures = g.repository["record-ref-atrule"]?.captures;
  const untypedCaptures = g.repository["untyped-ref-atrule"]?.captures;
  expect(g.repository["record-ref-atrule"]?.match).toContain("component");
  expect(new RegExp(g.repository["record-ref-atrule"]?.match ?? "").test("@layout shell")).toBe(
    false,
  );
  expect(g.repository["record-ref-atrule"]?.match).toContain("utility");
  expect(g.repository["record-ref-atrule"]?.match).toContain("declaration");
  expect(recordCaptures?.["1"]?.name).toBe("storage.type.class.cssdoc");
  expect(recordCaptures?.["2"]?.name).toBe("entity.name.type.cssdoc");
  expect(recordCaptures?.["3"]?.name).toBe("support.type.custom-property.cssdoc");
  expect(g.repository["untyped-ref-atrule"]?.match).toContain("@(?!(?:");
  expect(g.repository["untyped-ref-atrule"]?.match).toContain("media");
  expect(untypedCaptures?.["1"]?.name).toBe("storage.type.class.cssdoc");
  expect(untypedCaptures?.["2"]?.name).toBe("support.type.custom-property.cssdoc");
});

test("the removed record tag is not highlighted in doc comments", () => {
  const g = buildInjectionGrammar();
  for (const name of ["record-tag", "block-tag"]) {
    expect(new RegExp(g.repository[name]?.match ?? "").test("@layout shell")).toBe(false);
  }
});

/* oxlint-enable eslint/require-unicode-regexp */
