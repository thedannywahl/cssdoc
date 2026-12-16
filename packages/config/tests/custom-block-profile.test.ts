import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  CssDocConfiguration,
  CssDocTagDefinition,
  createCustomBlockProfileSchema,
  parseCssDocs,
} from "@cssdoc/core";
import { Ajv } from "ajv";
import { expect, test } from "vite-plus/test";

test("validates a Draft-07 profile against portable declarations", () => {
  const contract = {
    identity: "example/priority",
    revision: 1,
    placement: "header",
    value: { kind: "enum", values: ["high", "low"] },
  } as const;
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "priority", syntaxKind: "block", customBlock: contract }),
  );
  const entries = parseCssDocs("/** @component button\n * @priority high\n */ .button {}", {
    configuration,
  });
  const snapshot = { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };
  const validate = new Ajv({ strict: false }).compile(createCustomBlockProfileSchema([contract]));

  expect(validate(snapshot)).toBe(true);

  const data = entries[0].customBlockData!;
  const occurrence = data.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.value = "urgent";

  expect(validate(snapshot)).toBe(false);

  occurrence.value = "high";
  data.declarations = [];

  expect(validate(snapshot)).toBe(false);
  expect(new Ajv({ strict: false }).compile(createCustomBlockProfileSchema([]))(snapshot)).toBe(
    false,
  );
});

test("accepts optional missing values and rejects invalid list elements", () => {
  const contract = {
    identity: "example/labels",
    revision: 1,
    placement: "header",
    optional: true,
    value: { kind: "list", items: { kind: "boolean" } },
  } as const;
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "labels", syntaxKind: "block", customBlock: contract }),
  );
  const entries = parseCssDocs("/** @component button\n * @labels\n */ .button {}", {
    configuration,
  });
  const snapshot = { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };
  const validate = new Ajv({ strict: false }).compile(createCustomBlockProfileSchema([contract]));

  expect(validate(snapshot)).toBe(true);

  const occurrence = entries[0].customBlockData!.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.rawValue = "[true, false]";
  occurrence.placement = "header";
  occurrence.value = [true, false];

  expect(validate(snapshot)).toBe(true);

  occurrence.value = [true, "false"];

  expect(validate(snapshot)).toBe(false);
});
