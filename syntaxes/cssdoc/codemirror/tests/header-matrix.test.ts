import { CSSDOC_TAGS } from "@cssdoc/spec";
import { expect, test } from "vite-plus/test";

import { tokenizeComment } from "../src/index.ts";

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
