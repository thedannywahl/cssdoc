import { createHighlighter } from "shiki";
import { expect, test } from "vite-plus/test";

import cssdocGrammar from "../src/index.ts";

interface HeaderMetadataCase {
  header: string;
  metadata: string;
  value?: string;
}

const HEADER_METADATA_CASES: readonly HeaderMetadataCase[] = [
  { header: "@modifier .button--busy {@interaction}", metadata: "{@interaction}" },
  { header: "@modifier .button--global {@global}", metadata: "{@global}" },
  { header: "@modifier .button--old {@deprecated}", metadata: "{@deprecated}" },
  {
    header: "@modifier .button--old {@replacement .button--new}",
    metadata: "{@replacement .button--new}",
    value: ".button--new",
  },
  {
    header: "@modifier .button--alias {@alias .button--new}",
    metadata: "{@alias .button--new}",
    value: ".button--new",
  },
  { header: "@part .icon {@as glyph}", metadata: "{@as glyph}", value: "glyph" },
  {
    header: '@property --color {@syntax "<color>"}',
    metadata: '{@syntax "<color>"}',
    value: '"<color>"',
  },
  { header: "@property --color {@initial 1px}", metadata: "{@initial 1px}", value: "1px" },
  { header: "@property --color {@inherits false}", metadata: "{@inherits false}", value: "false" },
  {
    header: "@element button {@profile phrasing}",
    metadata: "{@profile phrasing}",
    value: "phrasing",
  },
  {
    header: "@remarks {@for modifier(.button--busy)} - Guidance.",
    metadata: "{@for modifier(.button--busy)}",
    value: "modifier(.button--busy)",
  },
  { header: "@remarks {@private} - Internal.", metadata: "{@private}" },
  {
    header: "@memberOf parent {@restricted}",
    metadata: "{@restricted}",
  },
];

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

test.each(HEADER_METADATA_CASES)(
  "tokenizes header metadata in $header",
  async ({ header, metadata, value }) => {
    const highlighter = await createTestHighlighter();
    try {
      const parts = partsFor(highlighter, `/** ${header} */`);

      expect(textInScope(parts, "meta.header-metadata.cssdoc")).toBe(metadata);
      expect(
        textInScopes(parts, ["meta.header-metadata.cssdoc", "variable.parameter.cssdoc"]),
      ).toBe(value ?? "");
      expect(textInScope(parts, "storage.type.class.cssdoc")).toContain(
        `@${metadata.slice(2).split(/[ }]/, 1)[0]}`,
      );
    } finally {
      highlighter.dispose();
    }
  },
);
