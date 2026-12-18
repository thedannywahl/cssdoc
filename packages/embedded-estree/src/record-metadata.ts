import type { CssDocEntry } from "@cssdoc/core";
import type { CssProjection } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeRecordOwners } from "./record-owners.ts";
import { recordsByTemplate } from "./reference-owners.ts";

/**
 * Attach syntactic host binding metadata without mutating source records.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * Only uniquely documented templates receive metadata, avoiding ambiguous ownership and
 * disclosure of another record's private binding.
 *
 * @returns Records annotated with their owning named host bindings.
 * @throws If record positions are invalid or binding metadata already exists.
 */
export function withEstreeRecordMetadata(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): CssDocEntry[] {
  if (entries.some((entry) => entry.source?.binding !== undefined)) {
    throw new TypeError("Cannot replace existing host binding metadata.");
  }
  const found = findEstreeRecordOwners(source, projection, program, entries);
  const groups = recordsByTemplate(found);
  const owners = new Map(
    found
      .filter(({ template }) => groups.get(template.start)?.length === 1)
      .map(({ entry, template }) => [entry, template]),
  );
  return entries.map((entry) => {
    const template = owners.get(entry);
    return template
      ? {
          ...entry,
          source: {
            ...entry.source,
            binding: {
              name: template.name,
              kind: template.kind,
              exportedNames: [...template.exportedNames],
            },
          },
        }
      : entry;
  });
}
