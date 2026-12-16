import { expect, test } from "vite-plus/test";

import { collectDocCommentBlocks } from "../src/blocks.ts";
import { CssDocConfiguration, CssDocTagDefinition } from "../src/configuration.ts";
import { parseCustomBlock } from "../src/custom-block-occurrence.ts";
import { projectPublicEntry } from "../src/examples.ts";
import { parsePlainDocComment } from "../src/grammar.ts";
import { toJson } from "../src/lite.ts";
import { parseCssDocs } from "../src/parse.ts";
import { ArkErrors, validateCssDocModel } from "../src/schema.ts";

function parse(source: string, placement: "header" | "body" | "either" = "either") {
  const configuration = new CssDocConfiguration();
  const definition = new CssDocTagDefinition({
    tagName: "priority",
    syntaxKind: "block",
    customBlock: {
      identity: "example/priority",
      revision: 1,
      placement,
      value: { kind: "enum", values: ["low", "high", "high - urgent"] },
      inlineTags: ["private"],
    },
  });
  configuration.addTagDefinition(definition);
  const block = collectDocCommentBlocks(source, configuration)[0];
  return parseCustomBlock(block, "priority", definition, configuration);
}

test("decodes header and body values with source ranges and separate prose", () => {
  const body = "/** @priority - high */";
  const bodyResult = parse(body);

  expect(bodyResult.value).toBe("high");
  expect(bodyResult.placement).toBe("body");
  expect(body.slice(bodyResult.valueRange.start, bodyResult.valueRange.end)).toBe("high");
  expect(bodyResult.issues).toEqual([]);

  const header = '/** @priority "high - urgent" - Primary action.\n * Continuation.\n */';
  const headerResult = parse(header);

  expect(headerResult.value).toBe("high - urgent");
  expect(headerResult.prose).toBe("Primary action.\nContinuation.");
  expect(header.slice(headerResult.valueRange.start, headerResult.valueRange.end)).toBe(
    '"high - urgent"',
  );
  expect(headerResult.issues).toEqual([]);
});

test("rejects misplaced and invalid values at their source range", () => {
  const source = "/** @priority - urgent */";
  const result = parse(source, "header");

  expect(result.value).toBeUndefined();
  expect(result.issues.map((issue) => issue.reason)).toEqual(["placement", "enum"]);
  expect(source.slice(result.valueRange.start, result.valueRange.end)).toBe("urgent");
  expect(parse("/** @priority */").issues[0].reason).toBe("missing");
  expect(parse("/** @priority\thigh */").value).toBe("high");
});

test.each([
  ["header", "placement", "high", "high"],
  ["body", "high", "placement", "placement"],
  ["either", "high", "high", "high"],
] as const)(
  "applies %s placement consistently with and without a divider",
  (placement, bodyExpected, headerExpected, bareExpected) => {
    const cases = [
      ["/** @priority - high */", bodyExpected],
      ["/** @priority high - Primary action. */", headerExpected],
      ["/** @priority high */", bareExpected],
    ] as const;
    for (const [source, expected] of cases) {
      const result = parse(source, placement);

      expect(result.value).toBe(expected === "placement" ? undefined : expected);
      expect(result.issues.map((issue) => issue.reason)).toEqual(
        expected === "placement" ? ["placement"] : [],
      );
    }

    expect(parse("/** @priority */", placement).issues.map((issue) => issue.reason)).toEqual([
      "missing",
    ]);
  },
);

test("keeps quoted dividers in the value and multiline continuation in prose", () => {
  for (const placement of ["header", "body", "either"] as const) {
    const body = parse('/** @priority - "high - urgent"\n * Extra context.\n */', placement);
    const header = parse(
      '/** @priority "high - urgent" - Primary action.\n * Extra context.\n */',
      placement,
    );

    expect(body.value).toBe(placement === "header" ? undefined : "high - urgent");
    expect(body.prose).toBe("Extra context.");
    expect(body.issues.map((issue) => issue.reason)).toEqual(
      placement === "header" ? ["placement"] : [],
    );
    expect(header.value).toBe(placement === "body" ? undefined : "high - urgent");
    expect(header.prose).toBe("Primary action.\nExtra context.");
    expect(header.issues.map((issue) => issue.reason)).toEqual(
      placement === "body" ? ["placement"] : [],
    );
  }
});

test("distinguishes an optional missing argument from an empty quoted string", () => {
  const configuration = new CssDocConfiguration();
  const definition = new CssDocTagDefinition({
    tagName: "label",
    syntaxKind: "block",
    customBlock: {
      identity: "example/label",
      revision: 1,
      placement: "either",
      value: { kind: "string" },
      optional: true,
    },
  });
  configuration.addTagDefinition(definition);
  const read = (source: string) =>
    parseCustomBlock(
      collectDocCommentBlocks(source, configuration)[0],
      "label",
      definition,
      configuration,
    );

  const missing = read("/** @label */");

  expect(missing.issues).toEqual([]);
  expect(missing.value).toBeUndefined();
  expect(read('/** @label - "" */')).toMatchObject({ value: "", issues: [] });
  expect(read('/** @label "{@}" */')).toMatchObject({ value: "{@}", private: false, issues: [] });
  expect(read('/** @label "" - Empty label. */')).toMatchObject({
    value: "",
    prose: "Empty label.",
    issues: [],
  });
});

test("marks private metadata per occurrence and fails closed on malformed metadata", () => {
  expect(parse("/** @priority {@private} - low */")).toMatchObject({
    value: "low",
    private: true,
    issues: [],
  });

  for (const source of [
    "/** @priority {@private bad} - low */",
    "/** @priority {@unknown} - low */",
    "/** @priority {@private} extra - low */",
    "/** @priority {@} - low */",
    "/** @priority {@ - low */",
  ]) {
    const result = parse(source);

    expect(result.private).toBe(true);
    expect(result.issues.map((issue) => issue.reason)).toContain("metadata");
    expect(result.value).toBeUndefined();
  }
});

test("resolves chained inline aliases before determining metadata privacy", () => {
  const configuration = new CssDocConfiguration();
  const definition = new CssDocTagDefinition({
    tagName: "priority",
    syntaxKind: "block",
    customBlock: {
      identity: "example/priority",
      revision: 1,
      placement: "body",
      value: { kind: "string" },
      inlineTags: ["hidden"],
    },
  });
  configuration.addTagDefinitions([
    definition,
    new CssDocTagDefinition({ tagName: "hidden", syntaxKind: "inline", aliasFor: "concealed" }),
    new CssDocTagDefinition({ tagName: "concealed", syntaxKind: "inline", aliasFor: "private" }),
  ]);
  const source = "/** @priority {@hidden} - Secret. */";
  const block = collectDocCommentBlocks(source, configuration)[0];

  expect(parseCustomBlock(block, "priority", definition, configuration)).toMatchObject({
    private: true,
    value: "Secret.",
    issues: [],
  });

  const [entry] = parseCssDocs(
    "/** @component button - Button.\n * @priority {@hidden} - Secret.\n */ .button {}",
    { configuration },
  );

  expect(entry.customBlockData?.declarations[0].inlineTags).toEqual(["private"]);
  expect(JSON.stringify(projectPublicEntry(entry))).not.toContain("Secret.");
});

test("collects typed occurrences through the grammar without changing legacy raw blocks", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "either",
        value: { kind: "enum", values: ["low", "high"] },
      },
    }),
    new CssDocTagDefinition({
      tagName: "rank",
      syntaxKind: "block",
      aliasFor: "priority",
    }),
    new CssDocTagDefinition({
      tagName: "importance",
      syntaxKind: "block",
      aliasFor: "rank",
    }),
  ]);
  const doc = parsePlainDocComment(
    "/** @component button - Button.\n * @rank high - Main.\n" +
      " * @importance low - Secondary.\n * @priority - urgent\n */",
    configuration,
  );

  expect(doc.customBlocks.get("rank")).toEqual(["high - Main."]);
  expect(doc.typedCustomBlocks).toMatchObject([
    {
      tagName: "rank",
      canonicalName: "priority",
      rawText: "high - Main.",
      value: "high",
      prose: "Main.",
      issues: [],
    },
    {
      tagName: "importance",
      canonicalName: "priority",
      rawText: "low - Secondary.",
      value: "low",
      prose: "Secondary.",
      issues: [],
    },
    {
      tagName: "priority",
      canonicalName: "priority",
      rawText: "- urgent",
      issues: [{ reason: "enum" }],
    },
  ]);
});

test("derives legacy blocks from ordered typed and untyped occurrences", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "body",
        value: { kind: "boolean" },
        inlineTags: ["private"],
      },
    }),
    new CssDocTagDefinition({ tagName: "boilerplate", syntaxKind: "block" }),
  ]);
  const source =
    "/** @component button - Button.\n" +
    " * @boilerplate - Public untyped.\n" +
    " * @priority - true\n" +
    " * @priority {@private} - false\n" +
    " * @boilerplate {@private} - Private untyped.\n" +
    " * @boilerplate hidden {@private}\n" +
    " * @priority - invalid\n */";
  const doc = parsePlainDocComment(source, configuration);

  expect(doc.customBlockOccurrences).toMatchObject([
    { kind: "untyped", tagName: "boilerplate", rawText: "- Public untyped.", private: false },
    { kind: "typed", tagName: "priority", value: true, private: false },
    { kind: "typed", tagName: "priority", value: false, private: true },
    {
      kind: "untyped",
      tagName: "boilerplate",
      rawText: "{@private} - Private untyped.",
      private: true,
    },
    { kind: "untyped", tagName: "boilerplate", rawText: "hidden {@private}", private: true },
    { kind: "typed", tagName: "priority", issues: [{ reason: "type" }] },
  ]);
  expect(doc.customBlocks).toEqual(
    new Map([
      ["boilerplate", ["- Public untyped."]],
      ["priority", ["- true", "- invalid"]],
    ]),
  );
  expect(
    doc.customBlockOccurrences.map(({ range }) => source.slice(range.start, range.end)),
  ).toEqual([
    "@boilerplate - Public untyped.",
    "@priority - true",
    "@priority {@private} - false",
    "@boilerplate {@private} - Private untyped.",
    "@boilerplate hidden {@private}",
    "@priority - invalid",
  ]);
});

test("attaches typed and untyped occurrences to their record and projects private data", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high", "low"] },
        inlineTags: ["private"],
      },
    }),
    new CssDocTagDefinition({ tagName: "boilerplate", syntaxKind: "block" }),
  ]);
  const [entry] = parseCssDocs(
    "/** @component button\n" +
      " * @boilerplate - Public.\n" +
      " * @priority high - Important.\n" +
      " * @priority wrong - Invalid.\n" +
      " * @priority low {@private} - Secret.\n */\n.button {}",
    { configuration },
  );

  expect(entry.customBlockData?.declarations).toHaveLength(1);
  expect(entry.customBlockData?.occurrences).toMatchObject([
    { state: "untyped", syntaxKind: "block", tagName: "boilerplate" },
    { state: "valid", value: "high", prose: "Important." },
    { state: "invalid", issues: [{ reason: "enum" }] },
    { state: "valid", value: "low", private: true },
  ]);
  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);

  const publicEntry = projectPublicEntry(entry);

  expect(publicEntry.customBlockData?.occurrences).toHaveLength(3);
  expect(JSON.stringify(publicEntry)).not.toContain("Secret.");
  expect(JSON.stringify(publicEntry)).not.toContain("low {@private}");
  expect(validateCssDocModel([publicEntry])).not.toBeInstanceOf(ArkErrors);
});

test("removes private-only declarations and rebuilds the public legacy view", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/secret-priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const [entry] = parseCssDocs(
    "/** @component button\n * @priority hidden {@private} - Secret.\n */\n.button {}",
    { configuration },
  );
  entry.customBlocks = { priority: ["hidden {@private} - Secret."] };

  const projected = projectPublicEntry(entry);
  const json = JSON.stringify(projected);

  expect(projected.customBlockData).toBeUndefined();
  expect(projected.customBlocks).toBeUndefined();
  expect(json).not.toContain("example/secret-priority");
  expect(json).not.toContain("hidden");
  expect(json).not.toContain("Secret.");
});

test("directs typed snapshots to the validated JSON emitter without changing untyped snapshots", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinitions([
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
    new CssDocTagDefinition({ tagName: "boilerplate", syntaxKind: "block" }),
  ]);
  const [typed, untyped] = parseCssDocs(
    `/** @component button
 * @priority true - Public.
 */ .button {}
/** @component note
 * @boilerplate - Reusable wording.
 */ .note {}`,
    { configuration },
  );

  expect(() => toJson([typed])).toThrow("Use @cssdoc/json");
  expect(() => toJson([typed], { includePrivate: true })).toThrow("Use @cssdoc/json");
  expect(toJson([untyped])).toContain("Reusable wording.");
});

test("keeps typed-block prose private when header metadata is invalid", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "either",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const doc = parsePlainDocComment(
    "/** @component button - Button.\n" +
      " * @priority {@private bad} - Secret.\n" +
      " * @priority - Public.\n */",
    configuration,
  );

  expect(doc.typedCustomBlocks).toMatchObject([
    { private: true, issues: [{ reason: "metadata" }] },
    { private: false, value: "Public.", issues: [] },
  ]);
  expect(doc.prose.find((body) => body.text === "Secret.")?.private).toBe(true);
  expect(doc.prose.find((body) => body.text === "Public.")?.private).not.toBe(true);
  expect(doc.customBlocks.get("priority")).toEqual(["- Public."]);

  const [entry] = parseCssDocs(
    "/** @component button - Button.\n" +
      " * @priority hidden-value {@private} - Hidden prose.\n" +
      " * @priority exposed-value {@private bad} - Secret.\n" +
      " * @priority malformed-value {@} - Malformed secret.\n" +
      " * @priority - Public.\n */\n.button {}",
    { configuration },
  );
  const publicJson = JSON.stringify(projectPublicEntry(entry));

  expect(publicJson).not.toContain("hidden-value");
  expect(publicJson).not.toContain("Hidden prose.");
  expect(publicJson).not.toContain("exposed-value");
  expect(publicJson).not.toContain("Secret.");
  expect(publicJson).not.toContain("malformed-value");
  expect(publicJson).not.toContain("Malformed secret.");
  expect(publicJson).toContain("Public.");
});
