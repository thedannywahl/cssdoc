import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import { authoringRecordAt } from "../../src/service/authoring-record.ts";
import {
  authoringDefinition,
  classDefinition,
  propertyDefinition,
} from "../../src/service/definition.ts";

test("authoring record lookup skips records without a source comment span", () => {
  const text = "/** @component first */ .first {}\n/** @component second */ .second {}";
  const index = createIndex(text);
  delete index.records[0].docCommentSpan;

  expect(authoringRecordAt(text, text.indexOf("first"), index)).toBeUndefined();
  expect(authoringRecordAt(text, text.indexOf("second"), index)?.info.entry.name).toBe("second");
});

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

  expect(() =>
    authoringDefinition(
      ".card {}",
      2,
      "card.css",
      () => {
        throw new Error("Cannot parse");
      },
      () => scope,
    ),
  ).toThrow("Cannot parse");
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

test("qualified pseudo subjects navigate to the matching part's rule", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before - Decoration.
 * @pseudo body::after - Missing.
 * @pseudo .card__body::after - Also missing.
 */
.card {}
.card__body::before { content: ""; }`;
  const scope = {
    dir: "",
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  const lookup = (needle: string) =>
    authoringDefinition(text, text.indexOf(needle) + 2, "card.css", undefined, () => scope);

  expect(lookup("body::before")).toMatchObject({
    uri: "card.css",
    range: { start: { line: 7 } },
  });
  expect(lookup("body::after")).toBeUndefined();
  expect(lookup(".card__body::after")).toBeUndefined();
  expect(lookup("Decoration")).toBeUndefined();
});

test("qualified state subjects navigate only to their own CSS-backed rule", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Disabled.
 * @cssstate body:checked - Missing.
 */
.card:disabled {}
.card__body:disabled {}`;
  const scope = {
    dir: "",
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  const lookup = (needle: string) =>
    authoringDefinition(text, text.indexOf(needle) + 2, "card.css", undefined, () => scope);

  expect(lookup("body:disabled")).toMatchObject({
    uri: "card.css",
    range: { start: { line: 6 } },
  });
  expect(lookup("body:checked")).toBeUndefined();
  expect(lookup("Disabled")).toBeUndefined();
});

test("qualified modifier subjects navigate to their own CSS-backed rule", () => {
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--compact - Compact.
 * @modifier body.card__body--missing - Missing.
 */
.card {}
.card__body {}
.card__body--compact {}`;
  const scope = {
    dir: "",
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  const lookup = (needle: string) =>
    authoringDefinition(text, text.indexOf(needle) + 2, "card.css", undefined, () => scope);

  expect(lookup("body.card__body--compact")).toMatchObject({
    uri: "card.css",
    range: { start: { line: 7 } },
  });
  expect(lookup("body.card__body--missing")).toBeUndefined();
});

test("qualified pseudo navigation does not choose an ambiguous owner", () => {
  const text = `/** @component card
 * @part .card__head {@as content}
 * @part .card__body {@as content}
 * @pseudo content::before - Decoration.
 */
.card {}
.card__head::before {}
.card__body::before {}`;
  const scope = {
    dir: "",
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };

  expect(
    authoringDefinition(
      text,
      text.indexOf("content::before") + 3,
      "card.css",
      undefined,
      () => scope,
    ),
  ).toBeUndefined();
});
