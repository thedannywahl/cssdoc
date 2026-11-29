import { expect, test } from "vite-plus/test";

import { CssDocConfiguration, CssDocTagDefinition } from "../src/configuration.ts";
import { parseCssDocs } from "../src/parse.ts";

test("disabling standard tags preserves custom tags and permits selective re-enabling", () => {
  const configuration = new CssDocConfiguration();
  const custom = new CssDocTagDefinition({ tagName: "token", syntaxKind: "block" });
  configuration.addTagDefinition(custom);
  const component = configuration.tryGetTagDefinition("component");
  const summary = configuration.tryGetTagDefinition("summary");
  if (!component || !summary) throw new Error("Missing standard tags");

  configuration.setNoStandardTags();
  expect(configuration.tagDefinitions).toContain(custom);
  expect(configuration.isTagSupported(custom)).toBe(true);
  expect(configuration.isTagSupported(component)).toBe(false);
  const css = "/** @component card\n * @summary Details.\n * @token --card-color\n */ .card {}";
  expect(parseCssDocs(css, { configuration })).toEqual([]);

  configuration.setSupportForTags([component, summary], true);
  const [entry] = parseCssDocs(css, { configuration });
  expect(entry.summary).toBe("Details.");
  expect(entry.customBlocks).toEqual({ token: ["--card-color"] });
});
