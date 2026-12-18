import type { CssModifier, CssPart } from "@cssdoc/core/lite";
import {
  formatModifierRelationship,
  partModifierRemarks,
  resolveTargetedModifierRemarks,
  type CssDocIndex,
  type RecordInfo,
} from "@cssdoc/index";

import { bold, codeSpan, dash, escapeHoverProse, plainHoverProse } from "./hover-format.ts";

/** Builds modifier hover details and owner-specific targeted remarks. */
export function partModifierHoverDetails(
  info: RecordInfo,
  part: CssPart,
  modifier: CssModifier,
  index?: CssDocIndex,
): string[] {
  const targeted = resolveTargetedModifierRemarks(info.entry, { includePrivate: true });
  const remarks = partModifierRemarks(targeted.byModifier, part, modifier);
  const details = modifierHoverDetails(
    modifier,
    (canonical) => index?.matcher.selectorFor(canonical) ?? canonical,
    escapeHoverProse,
  );
  for (const remark of remarks) {
    details.push(
      "",
      remark.mode === "plain" ? plainHoverProse(remark.text) : escapeHoverProse(remark.text),
    );
  }
  return details;
}

/** Builds the interaction, affects, description, alias, and deprecation hover lines. */
export function modifierHoverDetails(
  modifier: CssModifier,
  selectorFor: (canonical: string) => string,
  description: (text: string) => string,
): string[] {
  const lines: string[] = [];
  if (modifier.interaction) {
    lines.push("", `${bold("Interaction")} — a JS-toggled hook, not styled directly.`);
  }
  if (modifier.affects?.length) {
    const notes = modifier.affects.map(
      (affect) => `${codeSpan(affect.target)}${dash(affect.description)}`,
    );
    lines.push("", `${bold("Affects")} — ${notes.join("; ")}`);
  }
  if (modifier.description) lines.push("", description(modifier.description));
  for (const [label, verb, status] of [
    ["Alias", "maps to", modifier.alias],
    ["Deprecated", "use", modifier.deprecated],
  ] as const) {
    if (!status) continue;
    const advice = formatModifierRelationship(
      status,
      selectorFor,
      (target) => `${verb} ${codeSpan(target)}`,
      (note) => escapeHoverProse(note ?? ""),
    );
    lines.push("", `${bold(label)} — ${advice}`);
  }
  return lines;
}
