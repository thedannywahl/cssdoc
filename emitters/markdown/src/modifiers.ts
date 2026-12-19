import { documentedModifierFamily, type CssDocEntry } from "@cssdoc/core";
import {
  formatModifierRelationship,
  formatPartModifierLabel,
  partModifierRemarks,
  type TargetedModifierRemark,
  type ReferenceRenderContext,
} from "@cssdoc/index";
import { PIPE_CHAR } from "@cssdoc/regex";

import { code, surfaceLabel, table, tag } from "./format.ts";
import { escProse, linkedProse, proseCell } from "./prose.ts";

/** Marker classes used when rendering modifier rows. */
interface ModifierOptions {
  classNames?: { interaction?: string; affects?: string; deprecated?: string; alias?: string };
}

/** Builds the modifier table when the record has modifiers. */
export function modifierSections(
  entry: CssDocEntry,
  options: ModifierOptions,
  fragments: Record<string, string[]>,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  if (entry.modifiers.length > 0 || entry.parts.some((part) => part.modifiers?.length)) {
    const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
      proseCell(entry, text, references, origin ?? null);
    const rows = entry.modifiers.map((m) =>
      modifierRow(m, entry.modifiers, options, targeted.get(m.name) ?? [], description, references),
    );
    rows.push(
      ...entry.parts.flatMap((part) =>
        (part.modifiers ?? []).map((modifier) => {
          const row = modifierRow(
            modifier,
            part.modifiers ?? [],
            options,
            partModifierRemarks(targeted, part, modifier),
            description,
            references,
          );
          row[0] = formatPartModifierLabel(part, modifier, code);
          return row;
        }),
      ),
    );
    fragments.modifiers.push("## Modifiers", "", ...table(["Modifier", "Description"], rows));
  }
}

/** Renders a modifier row with its status, interaction, or affects marker. */
function modifierRow(
  m: CssDocEntry["modifiers"][number],
  siblings: ReadonlyArray<CssDocEntry["modifiers"][number]>,
  options: ModifierOptions,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[] {
  const row = modifierBaseRow(m, options, targeted, description, references);
  const family = documentedModifierFamily(m, siblings);
  if (family) {
    const note = `Family: ${code(family.selector ?? `.${family.name}`)}`;
    row[1] = [row[1] === "—" ? "" : row[1], note].filter(Boolean).join(" ");
  }
  if (m.affects?.length) {
    const note = affectsModifierNote(m, options).replaceAll(PIPE_CHAR, String.raw`\|`);
    row[1] = row[1] ? `${row[1]} ${note}` : note;
  }
  return row;
}

/** Formats the modifier's own status and description before adding relationship notes. */
function modifierBaseRow(
  modifier: CssDocEntry["modifiers"][number],
  options: ModifierOptions,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[] {
  if (modifier.deprecated || modifier.alias) {
    return modifierStatusRow(modifier, options, targeted, description, references);
  }
  if (modifier.interaction) return interactionModifierRow(modifier, options, description);
  return [surfaceLabel(modifier), description(modifier.description, modifier.inheritedDescription)];
}

/** Formats the interaction marker for one modifier row. */
function interactionModifierRow(
  modifier: CssDocEntry["modifiers"][number],
  options: ModifierOptions,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
): string[] {
  const marker = tag(options.classNames?.interaction, "Interaction", "_Interaction_");
  const safeMarker = marker.replaceAll(PIPE_CHAR, String.raw`\|`);
  const cellText = modifier.description
    ? `${safeMarker} — ${description(modifier.description, modifier.inheritedDescription)}`
    : safeMarker;
  return [surfaceLabel(modifier), cellText];
}

/** Formats the affects marker and its source-preserving target references. */
function affectsModifierNote(
  modifier: CssDocEntry["modifiers"][number],
  options: ModifierOptions,
): string {
  const marker = tag(options.classNames?.affects, "Affects", "_Affects_");
  const notes = (modifier.affects ?? []).map((affect) => {
    const target = code(affect.target);
    return affect.description ? `${target} — ${escProse(affect.description)}` : target;
  });
  return `${marker}: ${notes.join("; ")}`;
}

/** Formats a modifier deprecation marker and its replacement advice. */
function deprecatedModifierNote(
  modifier: CssDocEntry["modifiers"][number],
  options: ModifierOptions,
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string | undefined {
  if (!modifier.deprecated) return undefined;
  const via = formatModifierRelationship(
    modifier.deprecated,
    (canonical) => `.${canonical}`,
    (target) => `use ${code(target)}.`,
    (note) => note ?? "",
  );
  const marker = tag(options.classNames?.deprecated, "Deprecated", "_Deprecated_");
  const details = modifierNoteDetails(via, "deprecation", targeted, references);
  return details.length > 0 ? `${marker} — ${details.join(" ")}` : marker;
}

/** Formats an alias marker and its canonical target or note. */
function aliasModifierNote(
  alias: { canonical?: string; target?: string; note?: string } | undefined,
  options: ModifierOptions,
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string | undefined {
  if (!alias) return undefined;
  const via = formatModifierRelationship(
    alias,
    (canonical) => `.${canonical}`,
    (target) => `maps to ${code(target)}.`,
    (note) => note ?? "",
  );
  const marker = tag(options.classNames?.alias, "Alias", "_Alias_");
  const details = modifierNoteDetails(via, "alias", targeted, references);
  return details.length > 0 ? `${marker} — ${details.join(" ")}` : marker;
}

/** Escapes the base relationship note and any targeted prose for one status marker. */
function modifierNoteDetails(
  via: string,
  kind: "deprecation" | "alias",
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string[] {
  return [
    ...(via ? [escProse(via)] : []),
    ...targeted
      .filter((remark) => remark.kind === kind)
      .map((remark) => linkedProse(remark, references)),
  ];
}

/** Combines deprecation, alias, and description text for a modifier row. */
function modifierStatusRow(
  m: CssDocEntry["modifiers"][number],
  options: ModifierOptions,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[] {
  const notes = [
    deprecatedModifierNote(m, options, targeted, references),
    aliasModifierNote(m.alias, options, targeted, references),
  ]
    .filter((note): note is string => note !== undefined)
    .map((note) => note.replaceAll(PIPE_CHAR, String.raw`\|`));
  if (m.description) notes.push(description(m.description, m.inheritedDescription));
  return [surfaceLabel(m), notes.join(" ")];
}
