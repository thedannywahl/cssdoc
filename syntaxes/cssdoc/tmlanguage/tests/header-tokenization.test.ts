import { CSSDOC_TAGS } from "@cssdoc/spec";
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
  {
    source: String.raw`/** @selector .foo\:bar - Escaped selector. */`,
    argument: String.raw`.foo\:bar`,
    divider: "-",
  },
  { source: "/** @selector .foo > .bar */", argument: ".foo > .bar", divider: "" },
  {
    source: "/** @modifier .button--busy {@interaction} — Busy. */",
    argument: ".button--busy",
    divider: "—",
  },
  {
    source: "/** @modifier body.-compact - Compact. */",
    argument: "body.-compact",
    divider: "-",
  },
  {
    source: '/** @modifier body[data-size="extra large"] - Large. */',
    argument: 'body[data-size="extra large"]',
    divider: "-",
  },
  { source: "/** @pseudo ::before - Pseudo. */", argument: "::before", divider: "-" },
  {
    source: "/** @pseudo body::before {@as decoration} - Icon. */",
    argument: "body::before",
    divider: "-",
  },
  {
    source: '/** @pseudo [data-slot="body"]::after */',
    argument: '[data-slot="body"]::after',
    divider: "",
  },
  { source: "/** @csspart header */", argument: "header", divider: "" },
  { source: "/** @slot actions */", argument: "actions", divider: "" },
  { source: "/** @wrapper :host-context(.page) */", argument: ":host-context(.page)", divider: "" },
  { source: "/** @selector */", argument: "", divider: "" },
  { source: "/** @part - Description only. */", argument: "", divider: "" },
] as const;

const ATTRIBUTE_STATE_CASES = [
  { source: "/** @cssstate :disabled */", state: ":disabled", divider: "" },
  {
    source: "/** @cssstate body:disabled - Disabled. */",
    state: "body:disabled",
    divider: "-",
  },
  {
    source: '/** @cssstate body[aria-expanded="true"] */',
    state: 'body[aria-expanded="true"]',
    divider: "",
  },
  {
    source: "/** @cssstate body:state(active) */",
    state: "body:state(active)",
    divider: "",
  },
  {
    source: "/** @cssstate :state(open) - Expanded. */",
    state: ":state(open)",
    divider: "-",
  },
  {
    source: '/** @cssstate [aria-sort="ascending"] */',
    state: '[aria-sort="ascending"]',
    divider: "",
  },
  {
    source: '/** @cssstate [aria-label="foo - bar"] - Accessible state. */',
    state: '[aria-label="foo - bar"]',
    divider: "-",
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
  { source: "/** @scope - Scope only. */", argument: "", divider: "-" },
] as const;

const EMPTY_SUBJECT_HEADER_CASES = [
  { source: "/** @remarks - Notes only. */", subjectScope: "variable.parameter.cssdoc" },
  { source: "/** @deprecated - Removed. */", subjectScope: "variable.parameter.cssdoc" },
  { source: "/** @example - Example content. */", subjectScope: "variable.parameter.cssdoc" },
  { source: "/** @scope - Scope only. */", subjectScope: "variable.parameter.cssdoc" },
  {
    source: "/** @token - Consumed tokens. */",
    subjectScope: "support.type.custom-property.cssdoc",
  },
  {
    source: "/** @slot - Slot description. */",
    subjectScope: "entity.other.attribute-name.part.cssdoc",
  },
  {
    source: "/** @remarks {@private} - Private notes. */",
    subjectScope: "variable.parameter.cssdoc",
  },
  {
    source: "/** @example {@private} - Private example. */",
    subjectScope: "variable.parameter.cssdoc",
  },
] as const;

const INVALID_EMPTY_SUBJECT_HEADER_CASES = [
  {
    source: "/** @annotation - Missing annotation id. */",
    scopes: ["variable.parameter.cssdoc", "punctuation.separator.cssdoc"],
  },
  {
    source: "/** @selector - Missing selector. */",
    scopes: ["entity.other.attribute-name.part.cssdoc", "punctuation.separator.cssdoc"],
  },
  {
    source: "/** @property - Missing custom property. */",
    scopes: ["support.type.custom-property.cssdoc", "punctuation.separator.cssdoc"],
  },
  {
    source: "/** @cssstate - Missing state. */",
    scopes: ["support.type.custom-property.cssdoc", "punctuation.separator.cssdoc"],
  },
  {
    source: "/** @member - Missing member. */",
    scopes: ["entity.name.type.cssdoc", "punctuation.separator.cssdoc"],
  },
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

const REFERENCE_HEADER_CASES = [
  {
    source: "/** @ref 3 - Numeric reference. */",
    number: "3",
    identifier: "",
    divider: "-",
  },
  {
    source: "/** @ref 3. — Numeric reference. */",
    number: "3.",
    identifier: "",
    divider: "—",
  },
  {
    source: "/** @ref badge.icon-1 - badge.icon-1 is prose too. */",
    number: "",
    identifier: "badge.icon-1",
    divider: "-",
  },
] as const;

const RECORD_HEADER_CASES = [
  { source: "/** @component sample {@private} - Component. */", argument: "sample", divider: "-" },
  { source: "/** @name sample - Name. */", argument: "sample", divider: "-" },
  { source: "/** @utility sample - Utility. */", argument: "sample", divider: "-" },
  { source: "/** @declaration sample - Declaration. */", argument: "sample", divider: "-" },
  {
    source: "/** @memberOf parent {@restricted} — Parent. */",
    argument: "parent",
    divider: "—",
  },
] as const;

const GENERIC_HEADER_CASES = [
  { source: "/** @stage beta */", argument: "beta", metadata: "", divider: "" },
  { source: "/** @group Form Controls */", argument: "Form Controls", metadata: "", divider: "" },
  { source: "/** @remarks a11y - Guidance. */", argument: "a11y", metadata: "", divider: "-" },
  {
    source: "/** @annotation keyboard - Keyboard guidance. */",
    argument: "keyboard",
    metadata: "",
    divider: "-",
  },
  { source: "/** @extends base */", argument: "base", metadata: "", divider: "" },
  { source: "/** @deprecated legacy */", argument: "legacy", metadata: "", divider: "" },
  { source: "/** @since 1.1 */", argument: "1.1", metadata: "", divider: "" },
  { source: "/** @related other */", argument: "other", metadata: "", divider: "" },
  {
    source: "/** @example docs, demo - Example. */",
    argument: "docs, demo",
    metadata: "",
    divider: "-",
  },
  {
    source: "/** @element button, input {@profile phrasing} - Elements. */",
    argument: "button, input",
    metadata: "{@profile phrasing}",
    divider: "-",
  },
  {
    source: "/** @affects modifier(.button--busy) -> button - Affects the button. */",
    argument: "modifier(.button--busy) -> button",
    metadata: "",
    divider: "-",
  },
  { source: "/** @function --theme */", argument: "--theme", metadata: "", divider: "" },
  { source: "/** @keyframes fade */", argument: "fade", metadata: "", divider: "" },
  {
    source: "/** @layer components, theme */",
    argument: "components, theme",
    metadata: "",
    divider: "",
  },
] as const;

const NO_ARGUMENT_HEADER_CASES = [
  "readonly",
  "global",
  "preventExtensions",
  "sealed",
  "frozen",
  "structure",
];

const PROPERTY_HEADER = '/** @property --color {@syntax "<color>"} — Color. */';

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
    .flatMap((line, index) => [
      ...(index === 0 ? [] : [{ content: "\n", scopes: [] }]),
      ...line
        .flatMap((token) => token.explanation ?? [])
        .map((part) => ({
          content: part.content,
          scopes: part.scopes.map((scope) => scope.scopeName),
        })),
    ]);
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

function rangesInScope(
  parts: ReadonlyArray<{ content: string; scopes: readonly string[] }>,
  scope: string,
): Array<{ from: number; to: number }> {
  let offset = 0;
  const ranges: Array<{ from: number; to: number }> = [];
  for (const part of parts) {
    const from = offset;
    offset += part.content.length;
    if (!part.scopes.includes(scope) || part.scopes.includes("meta.header-metadata.cssdoc")) {
      continue;
    }
    const previous = ranges.at(-1);
    if (previous?.to === from) previous.to = offset;
    else ranges.push({ from, to: offset });
  }
  return ranges;
}

test("covers every standard non-inline tag in the TextMate header role matrix", () => {
  const sources = [
    ...SELECTOR_HEADER_CASES,
    ...ATTRIBUTE_STATE_CASES,
    ...QUERY_HEADER_CASES,
    ...MULTI_VALUE_HEADER_CASES,
    ...REFERENCE_HEADER_CASES,
    ...RECORD_HEADER_CASES,
    ...GENERIC_HEADER_CASES,
  ].map(({ source }) => source);
  sources.push(PROPERTY_HEADER);
  const tags = sources.map((source) => source.split(" ")[1].slice(1));
  const expected = CSSDOC_TAGS.filter(({ kind }) => kind !== "inline").map(({ name }) => name);

  expect([...new Set([...tags, ...NO_ARGUMENT_HEADER_CASES])].toSorted()).toEqual(
    expected.toSorted(),
  );
});

test("keeps all header matrix subjects and dividers at their exact source ranges", async () => {
  const highlighter = await createTestHighlighter();
  const cases = [
    ...SELECTOR_HEADER_CASES.map((item) => ({
      ...item,
      scope: "entity.other.attribute-name.part.cssdoc",
    })),
    ...ATTRIBUTE_STATE_CASES.map(({ state, ...item }) => ({
      ...item,
      argument: state,
      scope: "support.type.custom-property.cssdoc",
    })),
    ...QUERY_HEADER_CASES.map((item) => ({ ...item, scope: "variable.parameter.cssdoc" })),
    ...RECORD_HEADER_CASES.map((item) => ({ ...item, scope: "entity.name.type.cssdoc" })),
    ...GENERIC_HEADER_CASES.map((item) => ({ ...item, scope: "variable.parameter.cssdoc" })),
    ...MULTI_VALUE_HEADER_CASES,
    ...REFERENCE_HEADER_CASES.map(({ number, identifier, ...item }) => ({
      ...item,
      argument: number || identifier,
      scope: number ? "constant.numeric.cssdoc" : "variable.parameter.cssdoc",
    })),
    {
      source: PROPERTY_HEADER,
      argument: "--color",
      divider: "—",
      scope: "support.type.custom-property.cssdoc",
    },
  ];
  try {
    for (const { source, argument, divider, scope } of cases) {
      const parts = partsFor(highlighter, source);
      const start = argument ? source.indexOf(argument) : -1;
      const dividerStart = divider
        ? source.indexOf(` ${divider} `, start + argument.length) + 1
        : -1;

      expect({ source, ranges: rangesInScope(parts, scope) }).toEqual({
        source,
        ranges: argument ? [{ from: start, to: start + argument.length }] : [],
      });
      expect({ source, ranges: rangesInScope(parts, "punctuation.separator.cssdoc") }).toEqual({
        source,
        ranges: divider ? [{ from: dividerStart, to: dividerStart + divider.length }] : [],
      });
    }
  } finally {
    highlighter.dispose();
  }
});

test("does not invent subjects for empty built-in headers", async () => {
  const highlighter = await createTestHighlighter();
  const subjectScopes = [
    "entity.name.type.cssdoc",
    "entity.other.attribute-name.part.cssdoc",
    "support.type.custom-property.cssdoc",
    "variable.parameter.cssdoc",
    "constant.numeric.cssdoc",
    "punctuation.separator.cssdoc",
  ];
  try {
    for (const { name } of CSSDOC_TAGS.filter(({ kind }) => kind !== "inline")) {
      const source = `/** @${name} */`;
      const parts = partsFor(highlighter, source);

      expect(textInScope(parts, "storage.type.class.cssdoc")).toBe(`@${name}`);
      expect(subjectScopes.map((scope) => textInScope(parts, scope))).toEqual(
        subjectScopes.map(() => ""),
      );
    }
  } finally {
    highlighter.dispose();
  }
});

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

test("keeps repeated subject text in prose outside exact header scopes", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, scope, subject } of [
      {
        source: "/** @pseudo body::before - body::before 😀 */",
        scope: "entity.other.attribute-name.part.cssdoc",
        subject: "body::before",
      },
      {
        source: "/** @member item, button - item, button 😀 */",
        scope: "entity.name.type.cssdoc",
        subject: "item, button",
      },
      {
        source: "/** @remarks a11y - a11y 😀 */",
        scope: "variable.parameter.cssdoc",
        subject: "a11y",
      },
    ]) {
      const parts = partsFor(highlighter, source);
      let offset = 0;
      const spans: Array<{ from: number; to: number }> = [];
      for (const part of parts) {
        const from = offset;
        offset += part.content.length;
        if (!part.scopes.includes(scope)) continue;
        const previous = spans.at(-1);
        if (previous?.to === from) previous.to = offset;
        else spans.push({ from, to: offset });
      }

      expect(offset).toBe(source.length);
      expect(spans).toEqual([
        { from: source.indexOf(subject), to: source.indexOf(subject) + subject.length },
      ]);
    }
  } finally {
    highlighter.dispose();
  }
});

test("keeps following tags active after an incomplete selector attribute", async () => {
  const highlighter = await createTestHighlighter();
  try {
    const source = [
      "/**",
      ' * @selector [data-label="unclosed',
      " * @component sample",
      " */",
    ].join("\n");
    const parts = partsFor(highlighter, source);

    expect(textInScope(parts, "storage.type.class.cssdoc")).toContain("@component");
  } finally {
    highlighter.dispose();
  }
});

test("keeps following tags active after incomplete header metadata", async () => {
  const highlighter = await createTestHighlighter();
  try {
    const source = [
      "/**",
      " * @modifier .button--busy {@interaction",
      " * @component sample",
      " */",
    ].join("\n");
    const parts = partsFor(highlighter, source);

    expect(textInScope(parts, "storage.type.class.cssdoc")).toContain("@component");
  } finally {
    highlighter.dispose();
  }
});

test("recovers the next tag after incomplete built-in headers", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { name } of CSSDOC_TAGS.filter((tag) => tag.kind !== "inline")) {
      const header = name === "structure" ? "@structure\n * .card { [data-open" : `@${name} {@`;
      const source = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
      const next = source.indexOf("@component sample");

      expect({
        name,
        recovered: rangesInScope(partsFor(highlighter, source), "storage.type.class.cssdoc").some(
          ({ from, to }) => from === next && to === next + "@component".length,
        ),
      }).toEqual({ name, recovered: true });
    }
  } finally {
    highlighter.dispose();
  }
});

test("recovers later tags after incomplete part surface headers", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const header of [
      '@part [data-slot="body',
      "@pseudo body::",
      "@cssstate body:state(",
      '@cssstate body[aria-expanded="',
      '@modifier body[data-size="',
    ]) {
      const source = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
      const tags = textInScope(partsFor(highlighter, source), "storage.type.class.cssdoc");

      expect(tags).toContain("@component");
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes complete state values and their dividers", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, state, divider } of ATTRIBUTE_STATE_CASES) {
      const parts = partsFor(highlighter, source);

      expect(textInScope(parts, "support.type.custom-property.cssdoc")).toBe(state);
      expect(textInScope(parts, "punctuation.separator.cssdoc")).toBe(divider);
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

test("tokenizes valid description-only headers without inventing subjects", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, subjectScope } of EMPTY_SUBJECT_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        subject: textInScope(parts, subjectScope),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, subject: "", divider: "-" });
    }
  } finally {
    highlighter.dispose();
  }
});

test("does not invent description-only forms for tags that require subjects", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, scopes } of INVALID_EMPTY_SUBJECT_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      for (const scope of scopes) {
        expect({ source, scope, text: textInScope(parts, scope) }).toEqual({
          source,
          scope,
          text: "",
        });
      }
    }
  } finally {
    highlighter.dispose();
  }
});

test("does not invent arguments for no-argument block tags", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const tag of NO_ARGUMENT_HEADER_CASES) {
      const source = `/** @${tag} */`;
      const parts = partsFor(highlighter, source);

      expect({
        source,
        tag: textInScope(parts, "storage.type.class.cssdoc"),
        argument: textInScope(parts, "variable.parameter.cssdoc"),
      }).toEqual({ source, tag: `@${tag}`, argument: "" });
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes record and memberOf subjects with their metadata and dividers", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, argument, divider } of RECORD_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        argument: textInScope(parts, "entity.name.type.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, divider });
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes generic, list-valued, and metadata-bearing header arguments", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, argument, metadata, divider } of GENERIC_HEADER_CASES) {
      const parts = partsFor(highlighter, source);
      const subject = parts
        .filter(
          (part) =>
            part.scopes.includes("variable.parameter.cssdoc") &&
            !part.scopes.includes("meta.header-metadata.cssdoc"),
        )
        .map((part) => part.content)
        .join("");

      expect({
        source,
        argument: subject,
        metadata: textInScope(parts, "meta.header-metadata.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, argument, metadata, divider });
    }
  } finally {
    highlighter.dispose();
  }
});

test("tokenizes property values and prose dividers around header metadata", async () => {
  const highlighter = await createTestHighlighter();
  try {
    const parts = partsFor(highlighter, PROPERTY_HEADER);

    expect(textInScope(parts, "support.type.custom-property.cssdoc")).toBe("--color");
    expect(textInScope(parts, "variable.parameter.cssdoc")).toContain("<color>");
    expect(textInScope(parts, "punctuation.separator.cssdoc")).toBe("—");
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

test("tokenizes numeric and named reference subjects without including prose", async () => {
  const highlighter = await createTestHighlighter();
  try {
    for (const { source, number, identifier, divider } of REFERENCE_HEADER_CASES) {
      const parts = partsFor(highlighter, source);

      expect({
        source,
        number: textInScope(parts, "constant.numeric.cssdoc"),
        identifier: textInScope(parts, "variable.parameter.cssdoc"),
        divider: textInScope(parts, "punctuation.separator.cssdoc"),
      }).toEqual({ source, number, identifier, divider });
    }

    for (const source of ["/** @ref */", "/** @ref - Missing target. */"]) {
      const parts = partsFor(highlighter, source);

      expect(textInScope(parts, "constant.numeric.cssdoc")).toBe("");
      expect(textInScope(parts, "variable.parameter.cssdoc")).toBe("");
    }
  } finally {
    highlighter.dispose();
  }
});
