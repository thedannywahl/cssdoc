import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import cssdocGrammar from "../src/index.ts";

const SELECTOR_HEADER_CASES = [
  {
    source: '/** @selector [aria-label="Save item"] */',
    argument: '[aria-label="Save item"]',
    divider: "",
  },
  {
    source: '/** @part [data-slot="action item"] {@as action} — Action. */',
    argument: '[data-slot="action item"]',
    divider: "—",
  },
  {
    source: '/** @selector [data-label="foo - bar"] - Selector. */',
    argument: '[data-label="foo - bar"]',
    divider: "-",
  },
  { source: "/** @selector .foo > .bar */", argument: ".foo > .bar", divider: "" },
  { source: "/** @pseudo ::before - Pseudo. */", argument: "::before", divider: "-" },
  { source: "/** @wrapper :host-context(.page) */", argument: ":host-context(.page)", divider: "" },
  { source: "/** @selector */", argument: "", divider: "" },
  { source: "/** @part - Description only. */", argument: "", divider: "" },
] as const;

const ATTRIBUTE_STATE_CASES = [
  { source: "/** @cssstate :disabled */", state: ":disabled" },
  { source: "/** @cssstate :state(open) - Expanded. */", state: ":state(open)" },
  {
    source: '/** @cssstate [aria-sort="ascending"] */',
    state: '[aria-sort="ascending"]',
  },
  {
    source: '/** @cssstate [aria-label="foo - bar"] - Accessible state. */',
    state: '[aria-label="foo - bar"]',
  },
] as const;

const QUERY_HEADER_CASES = [
  {
    source: "/** @media screen and (min-width: 20rem) - Medium screens. */",
    argument: "screen and (min-width: 20rem)",
    divider: "-",
  },
  {
    source: '/** @supports selector([data-label=" - "]) */',
    argument: 'selector([data-label=" - "])',
    divider: "",
  },
  {
    source: "/** @container card (width > calc(100vw - 1px)) */",
    argument: "card (width > calc(100vw - 1px))",
    divider: "",
  },
  { source: "/** @scope (.card) to (.panel) */", argument: "(.card) to (.panel)", divider: "" },
  { source: "/** @scope - Scope only. */", argument: "", divider: "" },
] as const;

const MULTI_VALUE_HEADER_CASES = [
  {
    source: "/** @token --color, --size - Consumed tokens. */",
    argument: "--color, --size",
    scope: "support.type.custom-property.cssdoc",
    divider: "-",
  },
  {
    source: "/** @member item, button {@restricted} — Members. */",
    argument: "item, button",
    scope: "entity.name.type.cssdoc",
    divider: "—",
  },
] as const;

async function createTestHighlighter() {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  return highlighter;
}

function partsFor(highlighter: Awaited<ReturnType<typeof createTestHighlighter>>, source: string) {
  return highlighter
    .codeToTokensBase(source, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    })
    .flat()
    .flatMap((token) => token.explanation ?? [])
    .map((part) => ({
      content: part.content,
      scopes: part.scopes.map((scope) => scope.scopeName),
    }));
}

function textInScope(
  parts: ReadonlyArray<{ content: string; scopes: readonly string[] }>,
  scope: string,
): string {
  return parts
    .filter((part) => part.scopes.includes(scope))
    .map((part) => part.content)
    .join("");
}

test("tokenizes selector-shaped header values without swallowing metadata or prose", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, argument, divider } of SELECTOR_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        argument: textInScope(parts, "entity.other.attribute-name.part.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, divider });
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes complete named, pseudo, and attribute-reflected state values", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, state } of ATTRIBUTE_STATE_CASES) {
      expect(
        textInScope(partsFor(highlighter, source), "support.type.custom-property.cssdoc"),
      ).toBe(state);
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes complete query-prelude header values", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, argument, divider } of QUERY_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        argument: textInScope(parts, "variable.parameter.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, divider });
    }

    for (const source of [
      ["/**", " * @media (width > 20rem", " * @component sample", " */"].join("\n"),
      ["/**", ' * @supports selector([data-label=" - ', " * @component sample", " */"].join("\n"),
    ]) {
      expect(textInScope(partsFor(highlighter, source), "storage.type.class.cssdoc")).toContain(
        "@component",
      );
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes complete comma-separated token and member headers", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, argument, scope, divider } of MULTI_VALUE_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        argument: textInScope(parts, scope),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, divider });
    }

    expect(
      textInScope(
        partsFor(highlighter, "/** @token - Description only. */"),
        "support.type.custom-property.cssdoc",
      ),
    ).toBe("");
    expect(
      textInScope(
        partsFor(highlighter, "/** @member - Description only. */"),
        "entity.name.type.cssdoc",
      ),
    ).toBe("");
  } finally {
    highlighter.dispose();
  }
});
