import { expect, test } from "vite-plus/test";

import { HTML_ELEMENT_GROUPS, KNOWN_ELEMENTS, OBSOLETE_ELEMENTS } from "../src/index.ts";

test("current element groups contain only known, non-obsolete elements", () => {
  const known = new Set(KNOWN_ELEMENTS.map((name) => name.toLowerCase()));
  const obsolete = new Set(OBSOLETE_ELEMENTS.map((name) => name.toLowerCase()));
  for (const [group, members] of Object.entries(HTML_ELEMENT_GROUPS)) {
    if (group === "obsolete-and-deprecated-elements") continue;

    expect(members.filter((name) => !known.has(name) || obsolete.has(name))).toEqual([]);
  }
});
