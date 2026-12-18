import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { completeCustomBlockMetadata } from "../src/index.ts";

test("completes only permitted metadata in typed custom block headers", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const comment = "/** @component x\n * @priority high {@private} - prose\n */";
  const start = comment.indexOf("@private");
  const completion = completeCustomBlockMetadata(comment, start + 3, configuration);

  expect(completion?.tags.map((tag) => tag.tagName)).toEqual(["@private"]);
  expect(completion).toMatchObject({ start, end: start + "@private".length });

  const repeated = "/** @priority high {@private} {@pr} */";

  expect(
    completeCustomBlockMetadata(repeated, repeated.lastIndexOf("@pr") + 3, configuration)?.tags,
  ).toEqual([]);

  const prose = "/** @priority high - Read {@link card} */";

  expect(
    completeCustomBlockMetadata(prose, prose.indexOf("@link") + 3, configuration),
  ).toBeUndefined();

  const other = "/** @remarks - Read {@link card} */";

  expect(
    completeCustomBlockMetadata(other, other.indexOf("@link") + 3, configuration),
  ).toBeUndefined();

  const quoted = '/** @priority "{@pr}" */';

  expect(
    completeCustomBlockMetadata(quoted, quoted.indexOf("@pr}") + 3, configuration)?.tags,
  ).toEqual([]);

  const unfinished = "/** @priority high {@pr";

  expect(
    completeCustomBlockMetadata(unfinished, unfinished.length, configuration)?.tags.map(
      (tag) => tag.tagName,
    ),
  ).toEqual(["@private"]);
});
