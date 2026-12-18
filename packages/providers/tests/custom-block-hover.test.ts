import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { hoverForCustomBlock } from "../src/index.ts";

test("shows a typed block's description and type over its tag and value", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      description: "Importance <high>.",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "list", items: { kind: "enum", values: ["high", "normal"] } },
      },
    }),
  );
  const comment = "/** @component x\n * @priority [high] - prose */";
  const tag = hoverForCustomBlock(comment, comment.indexOf("@priority") + 3, configuration);
  const value = hoverForCustomBlock(comment, comment.indexOf("high]") + 2, configuration);

  expect(tag?.contents).toContain("list of enum: high, normal");
  expect(tag?.contents).toContain("Importance &#60;high&#62;&#46;");
  expect(value).toEqual(tag);
  expect(hoverForCustomBlock(comment, comment.indexOf("prose") + 2, configuration)).toBeUndefined();
});
