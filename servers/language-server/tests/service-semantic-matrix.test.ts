import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { CSSDOC_TAGS } from "../../../packages/spec/src/index.ts";
import { CssDocLanguageService } from "../src/service.ts";

interface HeaderCase {
  tag: string;
  header: string;
  argument?: string;
  metadata?: { tag: string; value?: string };
  divider?: string;
}

interface HeaderMetadataCase extends HeaderCase {
  metadata: { tag: string; value?: string };
}

const HEADER_CASES: readonly HeaderCase[] = [
  { tag: "component", header: "@component card", argument: "card" },
  { tag: "name", header: "@name card", argument: "card" },
  { tag: "utility", header: "@utility helper", argument: "helper" },
  { tag: "declaration", header: "@declaration --color", argument: "--color" },
  { tag: "selector", header: "@selector [data-theme=night]", argument: "[data-theme=night]" },
  { tag: "stage", header: "@stage beta", argument: "beta" },
  { tag: "remarks", header: "@remarks a11y - Guidance.", argument: "a11y", divider: "-" },
  { tag: "deprecated", header: "@deprecated legacy", argument: "legacy" },
  {
    tag: "example",
    header: "@example docs, demo - Example.",
    argument: "docs, demo",
    divider: "-",
  },
  { tag: "since", header: "@since 1.1", argument: "1.1" },
  { tag: "group", header: "@group Form Controls", argument: "Form Controls" },
  {
    tag: "annotation",
    header: "@annotation keyboard - Keyboard guidance.",
    argument: "keyboard",
    divider: "-",
  },
  { tag: "ref", header: "@ref badge.icon-1 - Reference.", argument: "badge.icon-1", divider: "-" },
  { tag: "readonly", header: "@readonly" },
  { tag: "global", header: "@global" },
  { tag: "preventExtensions", header: "@preventExtensions" },
  { tag: "sealed", header: "@sealed" },
  { tag: "frozen", header: "@frozen" },
  {
    tag: "modifier",
    header: "@modifier .button--busy {@interaction} — Busy.",
    argument: ".button--busy",
    metadata: { tag: "interaction" },
    divider: "—",
  },
  {
    tag: "modifier",
    header: "@modifier body.-compact - Compact.",
    argument: "body.-compact",
    divider: "-",
  },
  {
    tag: "modifier",
    header: '@modifier body[data-size="extra large"] - Large.',
    argument: 'body[data-size="extra large"]',
    divider: "-",
  },
  {
    tag: "affects",
    header: "@affects modifier(.button--busy) -> button - Affects.",
    argument: "modifier(.button--busy) -> button",
    divider: "-",
  },
  {
    tag: "part",
    header: "@part .icon {@as glyph} - Icon.",
    argument: ".icon",
    metadata: { tag: "as", value: "glyph" },
    divider: "-",
  },
  { tag: "csspart", header: "@csspart header", argument: "header" },
  {
    tag: "property",
    header: '@property --color {@syntax "<color>"} — Color.',
    argument: "--color",
    metadata: { tag: "syntax", value: '"<color>"' },
    divider: "—",
  },
  { tag: "cssstate", header: "@cssstate :disabled", argument: ":disabled" },
  {
    tag: "cssstate",
    header: "@cssstate body:disabled - Disabled.",
    argument: "body:disabled",
    divider: "-",
  },
  {
    tag: "cssstate",
    header: '@cssstate body[aria-expanded="true"]',
    argument: 'body[aria-expanded="true"]',
  },
  { tag: "cssstate", header: "@cssstate body:state(active)", argument: "body:state(active)" },
  { tag: "pseudo", header: "@pseudo ::before", argument: "::before" },
  {
    tag: "pseudo",
    header: "@pseudo body::before {@as decoration} - Icon.",
    argument: "body::before",
    metadata: { tag: "as", value: "decoration" },
    divider: "-",
  },
  {
    tag: "pseudo",
    header: '@pseudo [data-slot="body"]::after',
    argument: '[data-slot="body"]::after',
  },
  { tag: "wrapper", header: "@wrapper .button-wrapper", argument: ".button-wrapper" },
  { tag: "slot", header: "@slot actions", argument: "actions" },
  { tag: "token", header: "@token --color, --space", argument: "--color, --space" },
  { tag: "function", header: "@function --theme", argument: "--theme" },
  { tag: "keyframes", header: "@keyframes fade", argument: "fade" },
  { tag: "layer", header: "@layer components, theme", argument: "components, theme" },
  { tag: "scope", header: "@scope (.card) to (.panel)", argument: "(.card) to (.panel)" },
  { tag: "container", header: "@container (width > 1px)", argument: "(width > 1px)" },
  { tag: "supports", header: "@supports (display: grid)", argument: "(display: grid)" },
  { tag: "media", header: "@media (width > 1px)", argument: "(width > 1px)" },
  { tag: "structure", header: "@structure" },
  {
    tag: "element",
    header: "@element button, input {@profile phrasing} - Elements.",
    argument: "button, input",
    metadata: { tag: "profile", value: "phrasing" },
    divider: "-",
  },
  { tag: "related", header: "@related other", argument: "other" },
  { tag: "extends", header: "@extends base", argument: "base" },
  {
    tag: "memberOf",
    header: "@memberOf parent {@restricted}",
    argument: "parent",
    metadata: { tag: "restricted" },
  },
  {
    tag: "member",
    header: "@member item, button {@restricted}",
    argument: "item, button",
    metadata: { tag: "restricted" },
  },
];

const HEADER_METADATA_CASES: readonly HeaderMetadataCase[] = [
  {
    tag: "modifier",
    header: "@modifier .button--busy {@interaction}",
    argument: ".button--busy",
    metadata: { tag: "interaction" },
  },
  {
    tag: "modifier",
    header: "@modifier .button--global {@global}",
    argument: ".button--global",
    metadata: { tag: "global" },
  },
  {
    tag: "modifier",
    header: "@modifier .button--old {@deprecated}",
    argument: ".button--old",
    metadata: { tag: "deprecated" },
  },
  {
    tag: "modifier",
    header: "@modifier .button--old {@replacement .button--new}",
    argument: ".button--old",
    metadata: { tag: "replacement", value: ".button--new" },
  },
  {
    tag: "modifier",
    header: "@modifier .button--alias {@alias .button--new}",
    argument: ".button--alias",
    metadata: { tag: "alias", value: ".button--new" },
  },
  {
    tag: "part",
    header: "@part .icon {@as glyph}",
    argument: ".icon",
    metadata: { tag: "as", value: "glyph" },
  },
  {
    tag: "property",
    header: '@property --color {@syntax "<color>"}',
    argument: "--color",
    metadata: { tag: "syntax", value: '"<color>"' },
  },
  {
    tag: "property",
    header: "@property --color {@initial 1px}",
    argument: "--color",
    metadata: { tag: "initial", value: "1px" },
  },
  {
    tag: "property",
    header: "@property --color {@inherits false}",
    argument: "--color",
    metadata: { tag: "inherits", value: "false" },
  },
  {
    tag: "element",
    header: "@element button {@profile phrasing}",
    argument: "button",
    metadata: { tag: "profile", value: "phrasing" },
  },
  {
    tag: "remarks",
    header: "@remarks {@for modifier(.button--busy)} - Guidance.",
    metadata: { tag: "for", value: "modifier(.button--busy)" },
    divider: "-",
  },
  {
    tag: "remarks",
    header: "@remarks {@private} - Internal.",
    metadata: { tag: "private" },
    divider: "-",
  },
  {
    tag: "memberOf",
    header: "@memberOf parent {@restricted}",
    argument: "parent",
    metadata: { tag: "restricted" },
  },
];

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
