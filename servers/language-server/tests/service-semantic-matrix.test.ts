import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { CSSDOC_TAGS } from "../../../packages/spec/src/index.ts";
import { HEADER_CASES, HEADER_METADATA_CASES } from "../../../packages/spec/tests/header-cases.ts";
import { CssDocLanguageService } from "../src/service.ts";

function expectedTokenRanges(text: string, tokens: ReadonlyArray<{ text: string; type: number }>) {
  let end = 0;
  return tokens.map(({ text: value, type }) => {
    const startCharacter = text.indexOf(value, end);
    end = startCharacter + value.length;
    return { line: 0, startCharacter, length: value.length, type };
  });
}

test("covers every standard non-inline tag in the semantic role matrix", () => {
  const expected = CSSDOC_TAGS.filter(({ kind }) => kind !== "inline").map(({ name }) => name);

  expect([...new Set(HEADER_CASES.map(({ tag }) => tag))].toSorted()).toEqual(expected.toSorted());
});

test.each(CSSDOC_TAGS.filter(({ kind }) => kind !== "inline"))(
  "does not invent a semantic subject for empty @$name",
  ({ name }) => {
    const text = `/** @${name} */`;
    const service = new CssDocLanguageService(createIndex(""));

    expect(
      service.semanticTokens(text).map((token) => ({
        text: text.slice(token.startCharacter, token.startCharacter + token.length),
        type: token.tokenType,
      })),
    ).toEqual([{ text: `@${name}`, type: 4 }]);
  },
);

test("handles following semantic tags after incomplete built-in headers", () => {
  const service = new CssDocLanguageService(createIndex(""));
  for (const { name } of CSSDOC_TAGS.filter((tag) => tag.kind !== "inline")) {
    const header = name === "structure" ? "@structure\n * .card { [data-open" : `@${name} {@`;
    const text = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
    const expectedLine = name === "structure" ? 3 : 2;

    expect({
      name,
      recovered: service
        .semanticTokens(text)
        .some(
          ({ line, startCharacter, length, tokenType }) =>
            line === expectedLine && startCharacter === 3 && length === 10 && tokenType === 4,
        ),
    }).toEqual({ name, recovered: name !== "structure" });
  }
});

test.each(HEADER_CASES)(
  "maps the complete @$tag header to exact semantic-token spans",
  ({ tag, header, argument, metadata, divider }) => {
    const text = `/** ${header} */`;
    const service = new CssDocLanguageService(createIndex(""));
    const actual = service
      .semanticTokens(text)
      .toSorted((left, right) => left.startCharacter - right.startCharacter)
      .map((token) => ({
        line: token.line,
        startCharacter: token.startCharacter,
        length: token.length,
        type: token.tokenType,
      }));
    const expected = [
      { text: `@${tag}`, type: 4 },
      ...(argument === undefined ? [] : [{ text: argument, type: 1 }]),
      ...(metadata === undefined
        ? []
        : [
            { text: "{", type: 0 },
            { text: `@${metadata.tag}`, type: 4 },
            ...(metadata.value === undefined ? [] : [{ text: metadata.value, type: 1 }]),
            { text: "}", type: 0 },
          ]),
      ...(divider === undefined ? [] : [{ text: divider, type: 0 }]),
    ];

    expect(actual).toEqual(expectedTokenRanges(text, expected));
  },
);

test.each(HEADER_METADATA_CASES)(
  "maps @$tag header metadata to exact semantic-token spans",
  ({ tag, header, argument, metadata, divider }) => {
    const text = `/** ${header} */`;
    const service = new CssDocLanguageService(createIndex(""));
    const actual = service
      .semanticTokens(text)
      .toSorted((left, right) => left.startCharacter - right.startCharacter)
      .map((token) => ({
        line: token.line,
        startCharacter: token.startCharacter,
        length: token.length,
        type: token.tokenType,
      }));
    const expected = [
      { text: `@${tag}`, type: 4 },
      ...(argument === undefined ? [] : [{ text: argument, type: 1 }]),
      { text: "{", type: 0 },
      { text: `@${metadata.tag}`, type: 4 },
      ...(metadata.value === undefined ? [] : [{ text: metadata.value, type: 1 }]),
      { text: "}", type: 0 },
      ...(divider === undefined ? [] : [{ text: divider, type: 0 }]),
    ];

    expect(actual).toEqual(expectedTokenRanges(text, expected));
  },
);
