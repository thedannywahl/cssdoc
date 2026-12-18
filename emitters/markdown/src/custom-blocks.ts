import { literalMarkdownText, type CssDocEntry } from "@cssdoc/core";
import { customBlockDisplay, type ReferenceRenderContext } from "@cssdoc/index";

import { table } from "./format.ts";
import { cell, proseCell } from "./prose.ts";

/** Render projected custom blocks without interpreting values as Markdown. */
export function customBlockSection(
  entry: CssDocEntry,
  references: ReferenceRenderContext,
): string[] {
  const rows = customBlockDisplay(entry);
  if (rows.length === 0) return [];
  return [
    "## Custom blocks",
    "",
    ...table(
      ["Tag", "State", "Value", "Description"],
      rows.map((row) => [
        cell(literalMarkdownText(row.tag)),
        row.state,
        row.value === undefined ? "—" : cell(literalMarkdownText(row.value)),
        proseCell(entry, row.prose, references),
      ]),
    ),
  ];
}
