import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { customBlockDisplay } from "../src/custom-block-display.ts";

test("displays legacy blocks and typed optional values without inventing content", () => {
  const [legacy] = parseCssDocs("/** @component legacy */ .legacy {}");
  legacy.customBlocks = { boilerplate: ["Reusable text."] };

  expect(customBlockDisplay(legacy)).toEqual([
    { tag: "@boilerplate", state: "untyped", value: "Reusable text." },
  ]);

  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
        optional: true,
      },
    }),
  );
  const [entry] = parseCssDocs("/** @component card\n * @priority\n */ .card {}", {
    configuration,
  });

  expect(customBlockDisplay(entry)).toEqual([
    { tag: "@priority", state: "valid", value: undefined, prose: undefined },
  ]);
});
