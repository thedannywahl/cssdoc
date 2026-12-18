import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { projectPublicModel } from "../src/index.ts";

test("projects part-state prose and excludes private inherited descriptions", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.parts = [
    {
      name: "body",
      states: [
        { name: "checked", kind: "pseudo-class", description: "Public state." },
        {
          name: "disabled",
          kind: "pseudo-class",
          description: "Private state.",
          inheritedDescription: { name: "source", private: true },
        },
      ],
    },
  ];
  const [projected] = projectPublicModel([entry], {
    lookupFor: () => ({ workspace: { complete: true, sources: [] } }),
  });

  expect(projected.parts[0].states?.[0].description).toBe("Public state.");
  expect(projected.parts[0].states?.[1].description).toBeUndefined();
  expect(JSON.stringify(projected)).not.toContain("Private state.");
});
