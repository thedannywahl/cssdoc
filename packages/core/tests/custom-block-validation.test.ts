import { expect, test } from "vite-plus/test";

import { CssDocConfiguration, CssDocTagDefinition } from "../src/configuration.ts";
import { assertCustomBlockContracts } from "../src/custom-block-validation.ts";
import { parseCssDocs } from "../src/parse.ts";

function fixture() {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high", "low"] },
      },
    }),
  );
  return parseCssDocs("/** @component button\n * @priority high\n */ .button {}", {
    configuration,
  });
}

test("validates a parsed occurrence against its declaration", () => {
  expect(() => assertCustomBlockContracts(fixture())).not.toThrow();
});

test("rejects missing declarations and forged decoded values", () => {
  const entries = fixture();
  const data = entries[0].customBlockData!;
  const occurrence = data.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.value = "low";

  expect(() => assertCustomBlockContracts(entries)).toThrow("does not match");

  data.declarations = [];

  expect(() => assertCustomBlockContracts(entries)).toThrow("missing declaration");
});

test("rejects inconsistent invalid states and conflicting contract revisions", () => {
  const entries = fixture();
  const data = entries[0].customBlockData!;
  const occurrence = data.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.state = "invalid";

  expect(() => assertCustomBlockContracts(entries)).toThrow("must have issues");

  occurrence.state = "valid";
  const other = fixture()[0];
  other.customBlockData!.declarations[0] = {
    ...other.customBlockData!.declarations[0],
    value: { kind: "boolean" },
  };

  expect(() => assertCustomBlockContracts([...entries, other])).toThrow("Conflicting");
});

test("rejects contradictory occurrence states, placements, and duplicate declarations", () => {
  const entries = fixture();
  const data = entries[0].customBlockData!;
  const occurrence = data.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.issues = [{ reason: "type", range: occurrence.valueRange }];

  expect(() => assertCustomBlockContracts(entries)).toThrow("must not have issues");

  occurrence.issues = [];
  occurrence.placement = "body";

  expect(() => assertCustomBlockContracts(entries)).toThrow("disallowed placement");

  occurrence.placement = "header";
  occurrence.rawValue = "";

  expect(() => assertCustomBlockContracts(entries)).toThrow("Missing custom block value");

  occurrence.rawValue = "high";
  data.declarations.push(data.declarations[0]);

  expect(() => assertCustomBlockContracts(entries)).toThrow("Duplicate custom block declaration");
});
