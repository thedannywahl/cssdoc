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

test("resumes structure after a multiline at-rule and leaves following undivided tags as prose", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(
      [
        "/**",
        " * @structure",
        " * @media (width > 20rem)",
        " * {",
        " *   .card {}",
        " * }",
        " * .footer {}",
        " * @scope (.card)",
        " * .not-a-structure-selector",
        " * @component actual",
        " */",
      ].join("\n"),
      { lang: "css", theme: "github-light", includeExplanation: "scopeName" },
    );
    const scopes = (line: number, text: string) =>
      lines[line]
        .filter((token) => token.content.includes(text))
        .flatMap((token) =>
          (token.explanation ?? []).flatMap((part) => part.scopes.map((scope) => scope.scopeName)),
        );

    expect(scopes(6, ".footer")).toContain("meta.structure.cssdoc");
    expect(scopes(7, "@scope")).toContain("storage.type.class.cssdoc");
    expect(scopes(7, "@scope")).not.toContain("meta.structure.cssdoc");
    expect(scopes(8, ".not-a-structure-selector")).not.toContain(
      "entity.other.attribute-name.part.cssdoc",
    );
    expect(scopes(9, "@component")).toContain("storage.type.class.cssdoc");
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

test("an undivided top-level CSS-named doc tag ends structure highlighting", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const lines = highlighter.codeToTokensBase(
      [
        "/**",
        " * @structure",
        " * .card {}",
        " * @media (min-width: 20rem)",
        " * Details.",
        " */",
      ].join("\n"),
      { lang: "css", theme: "github-light", includeExplanation: "scopeName" },
    );
    const scopes = lines[3]
      .filter((token) => token.content === "@media")
      .flatMap((token) =>
        (token.explanation ?? []).flatMap((part) => part.scopes.map((scope) => scope.scopeName)),
      );

    expect(scopes).toContain("storage.type.class.cssdoc");
    expect(scopes).not.toContain("meta.structure.cssdoc");
  } finally {
    highlighter.dispose();
  }
});

test.each([
  ["css", "@media (min-width: 20rem)", [" * @media (min-width: 20rem)", " * {"]],
  ["scss", "multiline @media", [" * @media (", " *   min-width: 20rem", " * )", " * {"]],
  ["css", "calculation in @media", [" * @media (width > calc(100vw - 1px))", " * {"]],
  ["css", "@supports with a quoted divider", [' * @supports selector([data-label=" - "])', " * {"]],
  ["less", "@scope", [" * @scope (.card)", " *", " * {"]],
] as const)(
  "highlights a top-level %s %s structure block with a later brace",
  async (lang, _label, header) => {
    const highlighter = await createHighlighter({
      langs: [cssdocGrammar, lang],
      themes: ["github-light"],
    });
    try {
      const source = [
        "/**",
        " * @structure",
        ...header,
        " *   .card { .label {} }",
        " * }",
        " * @remarks - Documentation.",
        " */",
      ];
      const lines = highlighter.codeToTokensBase(source.join("\n"), {
        lang,
        theme: "github-light",
        includeExplanation: "scopeName",
      });
      const body = lines[2 + header.length];
      const label = body.find((token) => token.content === ".label");
      const scopes = label?.explanation?.flatMap((part) =>
        part.scopes.map((scope) => scope.scopeName),
      );

      expect(scopes).toContain("meta.structure.cssdoc");
      expect(scopes).toContain("entity.other.attribute-name.part.cssdoc");

      const remarks = lines[4 + header.length].find((token) => token.content === "@remarks");
      const remarksScopes = remarks?.explanation?.flatMap((part) =>
        part.scopes.map((scope) => scope.scopeName),
      );

      expect(remarksScopes).toContain("storage.type.class.cssdoc");
      expect(remarksScopes).not.toContain("meta.structure.cssdoc");
    } finally {
      highlighter.dispose();
    }
  },
);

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

test("the committed JSON is in sync with the builder (run `vp run generate`)", () => {
  expect(grammar).toEqual(buildInjectionGrammar());
  expect(atRuleGrammar).toEqual(buildAtRuleInjectionGrammar());
});

test("legacy at-rule injection remains available without matching source CSS", () => {
  expect(atRuleGrammar.scopeName).toBe("source.css.cssdoc.atrules");
  expect(atRuleGrammar.injectionSelector).toContain("source.css");
  expect(atRuleGrammar.patterns).toEqual([]);
});

test.each(["css", "scss", "less"] as const)(
  "limits cssdoc tags to doc comments in real %s grammar",
  async (lang) => {
    const highlighter = await createHighlighter({
      langs: [cssdocGrammar, cssdocAtRules, lang],
      themes: ["github-light"],
    });
    try {
      const lines = highlighter.codeToTokensBase(
        [
          "@component card (--wide) {}",
          "@media screen {}",
          "@include theme;",
          "@mixin theme {}",
          "@plugin theme;",
          "@unknown-future-rule {}",
          "/* @component hidden */",
          "/** @component visible */",
        ].join("\n"),
        { lang, theme: "github-light", includeExplanation: "scopeName" },
      );
      const tagged = (line: number) =>
        lines[line].filter((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        );
      for (let line = 0; line < 7; line++) expect(tagged(line)).toEqual([]);

      expect(tagged(7).map((token) => token.content)).toEqual(["@component"]);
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
  const structurePatterns = g.repository["structure-content"]?.patterns ?? [];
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
  const pattern = buildInjectionGrammar().repository["structure-content"]?.patterns?.[0]?.match;

  expect(pattern).toBeDefined();

  const COMPONENT_REFERENCE = new RegExp(pattern!, "u");
  const match = COMPONENT_REFERENCE.exec(`@component button:${cardinality}`);

  expect(match?.[2]).toBe(`button:${cardinality}`);
});

test("@structure region highlights slot declarations", () => {
  const g = buildInjectionGrammar();
  const structurePatterns = g.repository["structure-content"]?.patterns ?? [];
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
  const structurePatterns = g.repository["structure-content"]?.patterns ?? [];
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

test("@ref has a dedicated context that scopes its prose divider", () => {
  const rule = buildInjectionGrammar().repository["ref-tag"];

  expect(rule?.begin).toContain("ref");
  expect(rule?.end).toContain("[-—]");
  expect(rule?.endCaptures?.["1"]?.name).toBe("punctuation.separator.cssdoc");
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

test("the removed record tag is not highlighted in doc comments", () => {
  const g = buildInjectionGrammar();
  for (const name of ["record-tag", "block-tag"]) {
    expect(new RegExp(g.repository[name]?.match ?? "").test("@layout shell")).toBe(false);
  }
});

/* oxlint-enable eslint/require-unicode-regexp */
