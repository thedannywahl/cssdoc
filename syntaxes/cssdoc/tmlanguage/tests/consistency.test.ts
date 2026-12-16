import { CSSDOC_TAG_NAMES } from "@cssdoc/spec";
import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import cssdocGrammar from "../src/index.ts";

const TAG_SOURCES: Readonly<Record<string, string>> = {
  component: "/** @component sample */",
  name: "/** @name sample */",
  utility: "/** @utility sample */",
  declaration: "/** @declaration sample */",
  selector: "/** @selector .sample */",
  stage: "/** @stage stable */",
  remarks: "/** @remarks - Notes. */",
  deprecated: "/** @deprecated - Old. */",
  example: "/** @example demo - Example. */",
  since: "/** @since 1.1 */",
  group: "/** @group Form Controls */",
  annotation: "/** @annotation note - Note. */",
  ref: "/** @ref 1 */",
  readonly: "/** @readonly */",
  global: "/** @global */",
  preventExtensions: "/** @preventExtensions */",
  sealed: "/** @sealed */",
  frozen: "/** @frozen */",
  modifier: "/** @modifier -busy */",
  affects: "/** @affects -busy -> button */",
  part: "/** @part .icon {@as icon} */",
  csspart: "/** @csspart icon */",
  property: '/** @property --color {@syntax "<color>"} */',
  cssstate: "/** @cssstate :disabled */",
  pseudo: "/** @pseudo ::before */",
  wrapper: "/** @wrapper .wrapper */",
  slot: "/** @slot actions */",
  token: "/** @token --color */",
  function: "/** @function --theme */",
  keyframes: "/** @keyframes fade */",
  layer: "/** @layer components */",
  scope: "/** @scope (.sample) */",
  container: "/** @container (width > 1px) */",
  supports: "/** @supports (display: grid) */",
  media: "/** @media (width > 1px) */",
  structure: "/** @structure .sample { } */",
  element: "/** @element button */",
  related: "/** @related other */",
  extends: "/** @extends base */",
  memberOf: "/** @memberOf parent */",
  member: "/** @member child */",
  link: "/** @remarks - {@link button} */",
  private: "/** @component sample {@private} */",
  as: "/** @part .icon {@as icon} */",
  interaction: "/** @modifier -busy {@interaction} */",
  alias: "/** @modifier -old {@alias -new} */",
  replacement: "/** @modifier -old {@replacement -new} */",
  restricted: "/** @member child {@restricted} */",
  syntax: '/** @property --color {@syntax "<color>"} */',
  initial: "/** @property --color {@initial red} */",
  inherits: "/** @property --color {@inherits false} */",
  profile: "/** @element button {@profile phrasing} */",
  for: "/** @remarks interaction {@for -busy} */",
};

test("does not tokenize a block tag mentioned in prose", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });

  try {
    const tagTokens = (source: string) =>
      highlighter
        .codeToTokensBase(source, {
          lang: "css",
          theme: "github-light",
          includeExplanation: "scopeName",
        })
        .flat()
        .filter((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        )
        .map((token) => token.content);

    expect(tagTokens("/** @remarks - Mention @component inside prose. */")).toEqual(["@remarks"]);
    expect(
      tagTokens(
        [
          "/**",
          " * @remarks - Mention @component inside prose.",
          " * The prose continues with @part and @property.",
          " * @component actual",
          " */",
        ].join("\n"),
      ),
    ).toEqual(["@remarks", "@component"]);
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes every standard tag at a valid header position", async () => {
  expect(Object.keys(TAG_SOURCES).toSorted()).toEqual([...CSSDOC_TAG_NAMES].toSorted());

  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });

  try {
    for (const name of CSSDOC_TAG_NAMES) {
      const source = TAG_SOURCES[name];
      const tags = highlighter
        .codeToTokensBase(source, {
          lang: "css",
          theme: "github-light",
          includeExplanation: "scopeName",
        })
        .flat()
        .filter((token) =>
          token.explanation?.some((part) =>
            part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
          ),
        )
        .map((token) => token.content);

      expect(tags, `Expected @${name} to receive the cssdoc tag scope`).toContain(`@${name}`);
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes modifier deprecation metadata as an inline tag", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const source = "/** @modifier -old {@deprecated} — Text. */";
    const lines = highlighter.codeToTokensBase(source, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const deprecated = lines[0].filter((token) => token.content.includes("@deprecated"));

    expect(
      deprecated.some((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "meta.header-metadata.cssdoc"),
        ),
      ),
    ).toBe(true);
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes header-metadata values as arguments rather than links", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const source = "/** @element button {@profile phrasing} — Elements. {@link docs} */";
    const tokens = highlighter
      .codeToTokensBase(source, {
        lang: "css",
        theme: "github-light",
        includeExplanation: "scopeName",
      })
      .flat();
    const value = tokens.find((token) => token.content === "phrasing");
    const scopes = value?.explanation?.flatMap((part) =>
      part.scopes.map((scope) => scope.scopeName),
    );
    const link = tokens.find((token) => token.content.includes("docs"));
    const linkScopes = link?.explanation?.flatMap((part) =>
      part.scopes.map((scope) => scope.scopeName),
    );

    expect(scopes).toContain("variable.parameter.cssdoc");
    expect(scopes).not.toContain("markup.underline.link.cssdoc");
    expect(linkScopes).toContain("markup.underline.link.cssdoc");
  } finally {
    highlighter.dispose();
  }
});

const SIMPLE_HEADER_CASES: ReadonlyArray<{
  source: string;
  argument: string;
  divider?: string;
}> = [
  { source: "/** @stage beta — Stable. */", argument: "beta", divider: "—" },
  { source: "/** @stage beta */", argument: "beta" },
  { source: "/** @group Form Controls - Group. */", argument: "Form Controls", divider: "-" },
  { source: "/** @group Form Controls */", argument: "Form Controls" },
  { source: "/** @example docs, demo - Examples. */", argument: "docs, demo", divider: "-" },
  { source: "/** @example docs, demo */", argument: "docs, demo" },
  { source: "/** @remarks a11y - Guidance. */", argument: "a11y", divider: "-" },
  { source: "/** @since 1.1 - Since. */", argument: "1.1", divider: "-" },
  { source: "/** @since 1.1 */", argument: "1.1" },
  { source: "/** @deprecated old-record - Deprecated. */", argument: "old-record", divider: "-" },
  { source: "/** @deprecated old-record */", argument: "old-record" },
  { source: "/** @annotation note - Notes. */", argument: "note", divider: "-" },
  { source: "/** @annotation note {@private} - Notes. */", argument: "note", divider: "-" },
  { source: "/** @function --theme - Theme. */", argument: "--theme", divider: "-" },
  { source: "/** @function --theme */", argument: "--theme" },
  { source: "/** @keyframes fade - Animation. */", argument: "fade", divider: "-" },
  { source: "/** @keyframes fade */", argument: "fade" },
  {
    source: "/** @layer components, theme - Layers. */",
    argument: "components, theme",
    divider: "-",
  },
  { source: "/** @layer components, theme */", argument: "components, theme" },
  { source: "/** @element button, input — Elements. */", argument: "button, input", divider: "—" },
  { source: "/** @element button, input */", argument: "button, input" },
  { source: "/** @related other - Related. */", argument: "other", divider: "-" },
  { source: "/** @related other */", argument: "other" },
  { source: "/** @extends base */", argument: "base" },
  { source: "/** @extends base - Not an extends divider. */", argument: "base" },
];

const INVALID_HEADER_ARGUMENTS = [
  "/** @remarks a11y */",
  "/** @annotation note */",
  "/** @example - Example without labels. */",
  "/** @stage */",
] as const;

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

function textInScope(
  parts: ReadonlyArray<{ content: string; scopes: readonly string[] }>,
  scope: string,
): string {
  return parts
    .filter((part) => part.scopes.includes(scope))
    .map((part) => part.content)
    .join("");
}

test("tokenizes simple header arguments and prose dividers with exact TextMate scopes", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const partsFor = (source: string) =>
      highlighter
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

    for (const { source, argument, divider } of SIMPLE_HEADER_CASES) {
      const parts = partsFor(source);

      expect({
        source,
        argument: textInScope(parts, "variable.parameter.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, divider: divider ?? "" });
    }
    for (const source of INVALID_HEADER_ARGUMENTS) {
      expect(textInScope(partsFor(source), "variable.parameter.cssdoc")).toBe("");
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes selector-shaped header values without swallowing metadata or prose", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const partsFor = (source: string) =>
      highlighter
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

    for (const { source, argument, divider } of SELECTOR_HEADER_CASES) {
      const parts = partsFor(source);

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

test("tokenizes complete attribute-reflected state values", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const partsFor = (source: string) =>
      highlighter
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

    for (const { source, state } of ATTRIBUTE_STATE_CASES) {
      expect(textInScope(partsFor(source), "support.type.custom-property.cssdoc")).toBe(state);
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes complete query-prelude header values", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const partsFor = (source: string) =>
      highlighter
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

    for (const { source, argument, divider } of QUERY_HEADER_CASES) {
      const parts = partsFor(source);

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
      expect(textInScope(partsFor(source), "storage.type.class.cssdoc")).toContain("@component");
    }
  } finally {
    highlighter.dispose();
  }
});
