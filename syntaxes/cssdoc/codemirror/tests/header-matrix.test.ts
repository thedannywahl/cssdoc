import { CSSDOC_TAGS } from "@cssdoc/spec";
import { expect, test } from "vite-plus/test";

import {
  HEADER_CASES,
  HEADER_METADATA_CASES,
} from "../../../../packages/spec/tests/header-cases.ts";
import { tokenizeComment } from "../src/index.ts";

const ARGUMENT_TYPES: Record<string, string> = {
  component: "record",
  name: "record",
  utility: "record",
  declaration: "record",
  memberOf: "record",
  member: "record",
  modifier: "modifier",
  selector: "part",
  pseudo: "part",
  part: "part",
  csspart: "part",
  wrapper: "part",
  slot: "part",
  property: "property",
  token: "property",
  ref: "ref",
};

function expectedTokenRanges(text: string, tokens: ReadonlyArray<{ text: string; type: string }>) {
  let end = 0;
  return tokens.map(({ text: value, type }) => {
    const from = text.indexOf(value, end);
    end = from + value.length;
    return { type, from, to: end };
  });
}

test("covers every standard non-inline tag in the header role matrix", () => {
  const expected = CSSDOC_TAGS.filter(({ kind }) => kind !== "inline").map(({ name }) => name);

  expect([...new Set(HEADER_CASES.map(({ tag }) => tag))].toSorted()).toEqual(expected.toSorted());
});

test.each(CSSDOC_TAGS.filter(({ kind }) => kind !== "inline"))(
  "does not invent a subject for empty @$name",
  ({ name }) => {
    const text = `/** @${name} */`;

    expect(
      tokenizeComment(text).map(({ type, from, to }) => ({ type, text: text.slice(from, to) })),
    ).toEqual([{ type: "tag", text: `@${name}` }]);
  },
);

test("handles following tags after incomplete built-in headers", () => {
  for (const { name } of CSSDOC_TAGS.filter((tag) => tag.kind !== "inline")) {
    const header = name === "structure" ? "@structure\n * .card { [data-open" : `@${name} {@`;
    const text = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
    const next = text.indexOf("@component sample");

    expect({
      name,
      recovered: tokenizeComment(text).some(
        ({ type, from, to }) =>
          type === "tag" && from === next && text.slice(from, to) === "@component",
      ),
    }).toEqual({ name, recovered: name !== "structure" });
  }
});

test.each(HEADER_CASES)(
  "classifies the complete built-in @$tag header",
  ({ tag, header, argument, metadata, divider }) => {
    const text = `/** ${header} */`;
    const tokens = tokenizeComment(text);
    const actual = tokens.map(({ type, from, to }) => ({ type, from, to }));
    const expected = [
      { type: "tag", text: `@${tag}` },
      ...(argument === undefined
        ? []
        : [{ type: ARGUMENT_TYPES[tag] ?? "keyword", text: argument }]),
      ...(metadata === undefined
        ? []
        : [
            { type: "punct", text: "{" },
            { type: "tag", text: `@${metadata.tag}` },
            ...(metadata.value === undefined ? [] : [{ type: "keyword", text: metadata.value }]),
            { type: "punct", text: "}" },
          ]),
      ...(divider === undefined ? [] : [{ type: "punct", text: divider }]),
    ];

    expect(actual).toEqual(expectedTokenRanges(text, expected));
  },
);

test.each(HEADER_METADATA_CASES)(
  "classifies @$tag metadata with exact token spans",
  ({ tag, header, argument, metadata, divider }) => {
    const text = `/** ${header} */`;
    const tokens = tokenizeComment(text);
    const actual = tokens.map(({ type, from, to }) => ({ type, from, to }));
    const expected = [
      { type: "tag", text: `@${tag}` },
      ...(argument === undefined
        ? []
        : [{ type: ARGUMENT_TYPES[tag] ?? "keyword", text: argument }]),
      { type: "punct", text: "{" },
      { type: "tag", text: `@${metadata.tag}` },
      ...(metadata.value === undefined ? [] : [{ type: "keyword", text: metadata.value }]),
      { type: "punct", text: "}" },
      ...(divider === undefined ? [] : [{ type: "punct", text: divider }]),
    ];

    expect(actual).toEqual(expectedTokenRanges(text, expected));
  },
);
