import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import cssdocGrammar from "../src/index.ts";

test.fails("does not tokenize a block tag mentioned in prose", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });

  try {
    const source = "/** @remarks - Mention @component inside prose. */";
    const lines = highlighter.codeToTokensBase(source, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const tags = lines[0].filter((token) =>
      token.explanation?.some((part) =>
        part.scopes.some((scope) => scope.scopeName === "storage.type.class.cssdoc"),
      ),
    );

    expect(tags.map((token) => token.content)).toEqual(["@remarks"]);
  } finally {
    highlighter.dispose();
  }
});

test.fails("tokenizes modifier deprecation metadata as an inline tag", async () => {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  try {
    const source = "/** @modifier .button--old {@deprecated} — Text. */";
    const lines = highlighter.codeToTokensBase(source, {
      lang: "css",
      theme: "github-light",
      includeExplanation: "scopeName",
    });
    const deprecated = lines[0].filter((token) => token.content.includes("@deprecated"));

    expect(
      deprecated.some((token) =>
        token.explanation?.some((part) =>
          part.scopes.some((scope) => scope.scopeName === "meta.inline-tag.cssdoc"),
        ),
      ),
    ).toBe(true);
  } finally {
    highlighter.dispose();
  }
});
