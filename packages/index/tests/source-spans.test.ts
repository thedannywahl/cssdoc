import { CssDocConfiguration } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { createIndex, memberKey } from "../src/index.ts";

test("root surface locations skip descendant occurrences and retain nested root spans", () => {
  const index = createIndex(`/** @component alert */
.alert {}
.alert button:disabled::before {}
.alert:disabled::before {}
.alert { button { &:invalid {} } &:valid {} }`);

  expect(index.location("alert", memberKey("state", "disabled"))?.span.start.line).toBe(4);
  expect(index.location("alert", memberKey("pseudo-element", "before"))?.span.start.line).toBe(4);
  expect(index.location("alert", memberKey("state", "invalid"))).toBeUndefined();
  expect(index.location("alert", memberKey("state", "valid"))?.span.start.line).toBe(5);
});

test("standalone global modifiers retain source locations", () => {
  const configuration = new CssDocConfiguration();
  configuration.setModifierConvention("rscss");
  const index = createIndex(
    `/** @utility spacing
 * @global
 * @selector .--p-md
 */
:where(*).--p-md.--p-md {}
:where(*).--mb-sm.--mb-sm {}`,
    { configuration },
  );

  expect(index.isModifier("spacing", "--mb-sm")).toBe(true);
  expect(index.location("spacing", memberKey("modifier", "--mb-sm"))?.span.start.line).toBe(6);
});

test("explicit member roots retain spans through scoped ancestor modifiers", () => {
  const index = createIndex(
    `/** @component item
 * @selector .list > li
 * @pseudo ::marker - List marker.
 */
@scope (.list) {
  :scope { &.-ordered > li::marker {} }
}`,
    { modifierConvention: "rscss" },
  );

  expect(index.entries[0].pseudoElements).toEqual([
    { name: "marker", description: "List marker." },
  ]);
  expect(index.entries[0].modifiers).toEqual([]);
  expect(index.location("item", memberKey("pseudo-element", "marker"))?.span.start.line).toBe(6);
});
