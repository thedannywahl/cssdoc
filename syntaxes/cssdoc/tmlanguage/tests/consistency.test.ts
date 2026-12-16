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
