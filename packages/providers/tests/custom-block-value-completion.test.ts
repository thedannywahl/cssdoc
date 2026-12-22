import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { completeCustomBlockValue } from "../src/index.ts";

test("completes enum and boolean values only in their declared value positions", () => {
  const configuration = new CssDocConfiguration();
  for (const [tagName, placement, value] of [
    ["priority", "either", { kind: "enum", values: ["high", "with spaces"] }],
    ["enabled", "body", { kind: "boolean" }],
    ["flags", "header", { kind: "list", items: { kind: "enum", values: ["a,b", "other"] } }],
  ] as const) {
    configuration.addTagDefinition(
      new CssDocTagDefinition({
        tagName,
        syntaxKind: "block",
        customBlock: { identity: `example/${tagName}`, revision: 1, placement, value },
      }),
    );
  }
  const header = "/** @priority hig - prose */";
  const start = header.indexOf("hig");
  const result = completeCustomBlockValue(header, start + 2, configuration);

  expect(result).toMatchObject({
    start,
    end: start + 3,
    values: [
      { label: "high", text: '"high"' },
      { label: "with spaces", text: '"with spaces"' },
    ],
  });

  const body = "/** @enabled - fal */";

  expect(completeCustomBlockValue(body, body.indexOf("fal") + 2, configuration)?.values).toEqual([
    { label: "true", text: "true" },
    { label: "false", text: "false" },
  ]);

  const badPlacement = "/** @enabled fal - prose */";

  expect(
    completeCustomBlockValue(badPlacement, badPlacement.indexOf("fal") + 2, configuration),
  ).toBeUndefined();
  expect(
    completeCustomBlockValue(header, header.indexOf("prose") + 2, configuration),
  ).toBeUndefined();

  const list = '/** @flags ["a,b", oth] - prose */';
  const listStart = list.indexOf("oth");

  expect(completeCustomBlockValue(list, listStart + 2, configuration)).toMatchObject({
    start: listStart,
    end: listStart + 3,
  });

  const listEmpty = "/** @flags [a,  ] */";
  const insertAt = listEmpty.indexOf("  ]") + 1;

  expect(completeCustomBlockValue(listEmpty, insertAt, configuration)).toMatchObject({
    start: insertAt,
    end: insertAt,
  });

  const nonList = "/** @flags other */";
  const nestedList = "/** @flags [[a], other] */";

  expect(
    completeCustomBlockValue(nonList, nonList.indexOf("other") + 2, configuration),
  ).toBeUndefined();
  expect(
    completeCustomBlockValue(nestedList, nestedList.indexOf("other") + 2, configuration),
  ).toBeUndefined();

  const empty = "/** @priority  */";

  expect(
    completeCustomBlockValue(empty, empty.indexOf("  */") + 1, configuration)?.values,
  ).toHaveLength(2);

  const bodyEmpty = "/** @enabled -  */";

  expect(
    completeCustomBlockValue(bodyEmpty, bodyEmpty.indexOf("  */") + 1, configuration)?.values,
  ).toHaveLength(2);

  const noSpace = "/** @priority";

  expect(completeCustomBlockValue(noSpace, noSpace.length, configuration)).toBeUndefined();

  const continuation = "/** @priority high - prose\n * continued */";

  expect(
    completeCustomBlockValue(continuation, continuation.indexOf("continued") + 3, configuration),
  ).toBeUndefined();

  const label = result!.values[1];
  const css = `${header.slice(0, result!.start)}${label.text}${header.slice(result!.end)} .x {}`;
  const occurrence = parseCssDocs(css.replace("/** @priority", "/** @component x\n * @priority"), {
    configuration,
  })[0].customBlockData?.occurrences[0];

  expect(occurrence).toMatchObject({ state: "valid", value: "with spaces" });
});

test("reports enum values that cannot be encoded without changing their meaning", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["x\u0000y"] },
      },
    }),
  );
  const comment = "/** @priority x */";

  expect(() => completeCustomBlockValue(comment, comment.indexOf(" x") + 2, configuration)).toThrow(
    "cannot be represented as a CSS string",
  );
});
