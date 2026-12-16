import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { withEstreeRecordMetadata } from "../src/index.ts";

test("attaches named template bindings without disclosing ambiguous private ownership", () => {
  const source = [
    "/** @component card */",
    "export const Card = styled.div`color: red;`;",
    "export { Card as default };",
    "/** @component shared */",
    "const shared = css`color: blue;`;",
    "/** @component secret {@private} */",
    "const Hidden = styled.div`/** @component visible */ .visible {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js", fileName: "fixture.ts" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  const annotated = withEstreeRecordMetadata(source, projection, program, entries);

  expect(annotated.find(({ name }) => name === "card")?.source?.binding).toEqual({
    name: "Card",
    kind: "component",
    exportedNames: ["Card", "default"],
  });
  expect(annotated.find(({ name }) => name === "shared")?.source?.binding).toEqual({
    name: "shared",
    kind: "composition",
    exportedNames: [],
  });
  expect(annotated.find(({ name }) => name === "visible")?.source?.binding).toBeUndefined();
  expect(entries.every((entry) => entry.source?.binding === undefined)).toBe(true);
  expect(() => withEstreeRecordMetadata(source, projection, program, annotated)).toThrow(
    "Cannot replace existing host binding metadata",
  );
});
