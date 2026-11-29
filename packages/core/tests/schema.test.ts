import { expect, test } from "vite-plus/test";

import { parseCssDocs } from "../src/parse.ts";
import { ArkErrors, validateCssDocModel } from "../src/schema.ts";

test("validates parsed models without changing them", () => {
  const entries = parseCssDocs("/**\n * @component button\n */\n.button {}");
  expect(entries).toHaveLength(1);
  expect(validateCssDocModel(entries)).toBe(entries);
});

test("rejects malformed entries and reports their paths", () => {
  const entries = parseCssDocs("/**\n * @component button\n */\n.button {}");
  const result = validateCssDocModel([{ ...entries[0], kind: "invalid" }]);
  expect(result).toBeInstanceOf(ArkErrors);
  if (!(result instanceof ArkErrors)) throw new TypeError("Expected model validation errors");
  expect(result.summary).toContain("[0].kind");
});

test("validates label uniqueness and stored structure cardinality", () => {
  const [entry] = parseCssDocs("/**\n * @component button\n */\n.button {}");
  const valid = {
    ...entry,
    exampleLabels: { "0": ["demo", "docs"] },
    privateExamples: [0],
    structure: [{ selector: ".button", children: [], cardinality: "one-or-more-max-3" }],
  };
  expect(validateCssDocModel([valid])).not.toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([{ ...valid, exampleLabels: { "0": ["demo", "demo"] } }]),
  ).toBeInstanceOf(ArkErrors);
  expect(validateCssDocModel([{ ...valid, privateExamples: [0, 0] }])).toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...valid, structure: [{ selector: ".button", children: [], cardinality: "never" }] },
    ]),
  ).toBeInstanceOf(ArkErrors);
});
