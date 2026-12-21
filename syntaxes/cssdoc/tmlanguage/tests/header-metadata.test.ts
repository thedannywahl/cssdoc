import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import { HEADER_METADATA_CASES } from "../../../../packages/spec/tests/header-cases.ts";
import cssdocGrammar from "../src/index.ts";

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

function textInScopes(
  parts: ReadonlyArray<{ content: string; scopes: readonly string[] }>,
  scopes: readonly string[],
): string {
  return parts
    .filter((part) => scopes.every((scope) => part.scopes.includes(scope)))
    .map((part) => part.content)
    .join("");
}

const textInScope = (
  parts: ReadonlyArray<{ content: string; scopes: readonly string[] }>,
  scope: string,
): string =>
  parts
    .filter((part) => part.scopes.includes(scope))
    .map((part) => part.content)
    .join("");

test.each(
  HEADER_METADATA_CASES.map(({ header, metadata: { tag, value } }) => ({
    header,
    metadata: `{@${tag}${value === undefined ? "" : ` ${value}`}}`,
    value,
  })),
)("tokenizes header metadata in $header", async ({ header, metadata, value }) => {
  const highlighter = await createTestHighlighter();
  try {
    const parts = partsFor(highlighter, `/** ${header} */`);

    expect(textInScope(parts, "meta.header-metadata.cssdoc")).toBe(metadata);
    expect(textInScopes(parts, ["meta.header-metadata.cssdoc", "variable.parameter.cssdoc"])).toBe(
      value ?? "",
    );
    expect(textInScope(parts, "storage.type.class.cssdoc")).toContain(
      `@${metadata.slice(2).split(/[ }]/, 1)[0]}`,
    );
  } finally {
    highlighter.dispose();
  }
});
