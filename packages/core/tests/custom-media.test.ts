import { expect, test } from "vite-plus/test";

import { buildCustomMediaDeclarations, structureCustomMediaRefs } from "../src/custom-media.ts";
import { parseCssDocs } from "../src/parse.ts";

test("traverses typed, untyped, and variant references while rejecting malformed selectors", () => {
  const base = parseCssDocs("/** @component root */\n.root {}")[0];
  const entry = {
    ...base,
    structure: [
      {
        selector: "@name nav (--wide)",
        children: [{ selector: "@utility menu (--compact)", children: [] }],
        variants: [
          { name: "alternate", nodes: [{ selector: "@declaration card (--wide)", children: [] }] },
        ],
      },
      { selector: "@other (--compact)", children: [] },
      { selector: "@component (--invalid)", children: [] },
    ],
  };
  const refs = structureCustomMediaRefs([entry]);

  expect(refs.map(({ record, recordKind, profile }) => ({ record, recordKind, profile }))).toEqual([
    { record: "nav", recordKind: "component", profile: "--wide" },
    { record: "menu", recordKind: "utility", profile: "--compact" },
    { record: "card", recordKind: "declaration", profile: "--wide" },
    { record: "other", recordKind: undefined, profile: "--compact" },
  ]);
  expect(buildCustomMediaDeclarations([base])).toBe("");
  expect(buildCustomMediaDeclarations([entry])).toBe(
    "@custom-media --compact true;\n@custom-media --wide true;\n",
  );
  expect(
    buildCustomMediaDeclarations([entry], {
      sort: false,
      resolveValue: (profile, matching) =>
        profile === "--wide" && matching.length === 2 ? false : "  (width > 30rem)  ",
    }),
  ).toBe("@custom-media --wide false;\n@custom-media --compact (width > 30rem);\n");
  expect(buildCustomMediaDeclarations([entry], { resolveValue: () => "  " })).toBe("");
});
