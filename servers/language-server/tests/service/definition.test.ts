import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import {
  authoringDefinition,
  classDefinition,
  propertyDefinition,
} from "../../src/service/definition.ts";

test("definition lookup skips source indexes without the requested symbol", () => {
  const first = createIndex("/** @component other */ .other {}", { file: "other.css" });
  const second = createIndex(
    '/** @component card */ .card {}\n.card--large {}\n@property --card-color { syntax: "*"; inherits: true; initial-value: red; }',
    { file: "card.css" },
  );
  const scope = {
    dir: "",
    index: first,
    definitionIndexes: () => [first, second],
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };

  expect(classDefinition({ token: "card--large", base: "card" }, scope)?.uri).toBe("card.css");
  expect(propertyDefinition("--card-color", [scope])?.uri).toBe("card.css");
  expect(classDefinition({ token: "missing" }, scope)).toBeUndefined();
  expect(propertyDefinition("--missing", [scope])).toBeUndefined();
});

test("authoring definitions return no location when the parser rejects the document", () => {
  const index = createIndex("");
  const scope = { dir: "", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} };

  expect(
    authoringDefinition(
      ".card {}",
      2,
      "card.css",
      () => {
        throw new Error("Cannot parse");
      },
      () => scope,
    ),
  ).toBeUndefined();
});

test("authoring definition resolves a custom property used in CSS", () => {
  const text = `/** @component card */
.card { color: var(--tone); }
@property --tone { syntax: "*"; inherits: true; initial-value: red; }`;
  const scope = {
    dir: "",
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  const location = authoringDefinition(
    text,
    text.lastIndexOf("--tone") + 3,
    "card.css",
    undefined,
    () => scope,
  );

  expect(location).toMatchObject({
    uri: "card.css",
    range: { start: { line: 2 } },
  });
});
