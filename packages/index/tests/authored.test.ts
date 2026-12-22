import { expect, test } from "vite-plus/test";

import { createIndex } from "../src/index.ts";

test("indexes authored tag names through ASCII letters, digits, and hyphens", () => {
  const index = createIndex(`/** @component card
 * @Foo-9é - Text.
 */
.card {}`);
  const tag = index.recordInfo("card")?.authoredDocTags?.find(({ name }) => name === "Foo-9");

  expect(tag).toMatchObject({ name: "Foo-9", argument: "é" });
});
