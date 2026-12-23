import { expect } from "vite-plus/test";

import { parseCssDocs } from "../../packages/core/src/parse.ts";

type Entry = ReturnType<typeof parseCssDocs>[number];

export function expectQualifiedPartModifierTarget(
  render: (entry: Entry) => string,
  expected: string,
  unexpected: string,
): void {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as content} - Body.
 * @modifier content.card__body--old {@deprecated} {@replacement content.card__body--new}
 */ .card {}
.card__body {}
.card__body--old {}
.card__body--new {}`);

  expect(render(entry)).toContain(expected);
  expect(render(entry)).not.toContain(unexpected);
}
