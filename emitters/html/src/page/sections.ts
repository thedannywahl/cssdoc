import {
  documentedModifierFamily,
  selectExampleIndices,
  stateSelector,
  type CssDocEntry,
  type ExampleFilter,
} from "@cssdoc/core";
import {
  formatModifierRelationship,
  formatPartModifierLabel,
  formatPartPseudoRows,
  formatPartSurfaceRows,
  linkedProseBody,
  partModifierRemarks,
  type ReferenceRenderContext,
  type TargetedModifierRemark,
} from "@cssdoc/index";

import { escapeHtml } from "../document.ts";
import { renderLinkedProse, renderProse } from "../prose.ts";
import {
  code,
  htmlConditionSections,
  htmlCustomBlocks,
  relatedSection,
  table,
  type HtmlSectionTitle,
  type RelatedResolver,
} from "../sections.ts";
import { renderSubcomponents, structureList, type Subcomponent } from "../subcomponents.ts";
import { linkedDescription, prose } from "./description.ts";

/** Describes the callback used to append a titled HTML section. */
type HtmlSection = (title: HtmlSectionTitle, html: string) => void;

/** Formats deprecation and alias details for one modifier. */
function modifierStatusDetails(
  modifier: CssDocEntry["modifiers"][number],
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string[] {
  const details: string[] = [];
  if (modifier.deprecated) {
    details.push(
      htmlModifierStatus(
        "Deprecated",
        "use",
        modifier.deprecated,
        targeted,
        "deprecation",
        references,
      ),
    );
  }
  if (modifier.alias) {
    details.push(
      htmlModifierStatus("Alias", "maps to", modifier.alias, targeted, "alias", references),
    );
  }
  return details;
}

/** Formats a modifier relationship and its targeted guidance. */
function htmlModifierStatus(
  label: string,
  verb: string,
  relationship: { canonical?: string; target?: string; note?: string },
  targeted: readonly TargetedModifierRemark[],
  kind: "deprecation" | "alias",
  references: ReferenceRenderContext,
): string {
  const via = formatModifierRelationship(
    relationship,
    (canonical) => `.${canonical}`,
    (target) => `${verb} ${code(target)}`,
    prose,
  );
  const guidance = targeted
    .filter((remark) => remark.kind === kind)
    .map((remark) => renderLinkedProse(remark, true, references));
  const notes = [via, ...guidance].filter(Boolean);
  return `<em>${label}</em>${notes.length > 0 ? ` — ${notes.join(" ")}` : ""}`;
}

/** Builds a table row for a modifier and its status or description. */
function modifierRow(
  modifier: CssDocEntry["modifiers"][number],
  siblings: ReadonlyArray<CssDocEntry["modifiers"][number]>,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[] {
  const details = modifierStatusDetails(modifier, targeted, references);
  if (modifier.description) {
    details.push(description(modifier.description, modifier.inheritedDescription));
  }
  const family = documentedModifierFamily(modifier, siblings);
  if (family) details.push(`Family: ${code(family.selector ?? `.${family.name}`)}`);
  if (modifier.affects?.length) {
    const effects = modifier.affects.map(
      (effect) =>
        `${code(effect.target)}${effect.description ? ` — ${description(effect.description)}` : ""}`,
    );
    details.push(`<em>Affects</em>: ${effects.join("; ")}`);
  }
  const detailsText = details.join(" ") || "—";
  const label = modifier.selector
    ? `${code(modifier.name)} (${code(modifier.selector)})`
    : code(`.${modifier.name}`);
  return [label, detailsText];
}

/** Builds rows for modifiers owned by parts. */
function partModifierRows(
  entry: CssDocEntry,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[][] {
  return entry.parts.flatMap((part) => {
    const siblings = part.modifiers ?? [];
    return siblings.map((modifier) => {
      const row = modifierRow(
        modifier,
        siblings,
        partModifierRemarks(targeted, part, modifier),
        description,
        references,
      );
      row[0] = formatPartModifierLabel(part, modifier, code);
      if (modifier.interaction) {
        row[1] = row[1] === "—" ? "<em>Interaction</em>" : `<em>Interaction</em> — ${row[1]}`;
      }
      return row;
    });
  });
}

/** Builds root and part modifier rows within their respective owners. */
function modifierRows(
  entry: CssDocEntry,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  references: ReferenceRenderContext,
): string[][] {
  return [
    ...entry.modifiers.map((modifier) =>
      modifierRow(
        modifier,
        entry.modifiers,
        targeted.get(modifier.name) ?? [],
        description,
        references,
      ),
    ),
    ...partModifierRows(entry, targeted, description, references),
  ];
}

/** Renders annotation, modifier, part, and pseudo-element tables. */
export function htmlMemberSections(
  entry: CssDocEntry,
  section: HtmlSection,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
    linkedDescription(entry, text, references, origin ?? null);
  htmlAnnotations(entry, section, description);

  section(
    "Modifiers",
    table(["Modifier", "Description"], modifierRows(entry, targeted, description, references)),
  );
  section(
    "Parts",
    table(
      ["Part", "Description"],
      entry.parts.map((p) => [
        p.selector ? `${code(p.name)} (${code(p.selector)})` : code(`.${p.name}`),
        description(p.description, p.inheritedDescription) || "—",
      ]),
    ),
  );
  section(
    "Shadow parts",
    table(
      ["Part", "Description"],
      entry.shadowParts.map((p) => [
        code(`::part(${p.name})`),
        description(p.description, p.inheritedDescription) || "—",
      ]),
    ),
  );
  section(
    "Pseudo-elements",
    table(
      ["Pseudo-element", "Description"],
      [
        ...entry.pseudoElements.map((p) => [
          code(`::${p.name}`),
          description(p.description, p.inheritedDescription) || "—",
        ]),
        ...formatPartPseudoRows(
          entry.parts,
          code,
          (text, origin) => description(text, origin) || "—",
        ),
      ],
    ),
  );
}

/** Renders annotations and reference identifiers. */
function htmlAnnotations(
  entry: CssDocEntry,
  section: HtmlSection,
  description: (text: string | undefined) => string,
): void {
  const annotations = entry.annotations ?? [];
  const refs = entry.refs ?? [];
  section(
    "Annotations",
    (annotations.length > 0
      ? table(
          ["Ref", "Annotation"],
          annotations.map((a) => [code(String(a.ref)), description(a.text)]),
        )
      : "") +
      (refs.length > 0
        ? `<p><strong>Refs:</strong> ${refs
            .map((r) => code(String(typeof r === "object" ? r.ref : r)))
            .join(", ")}</p>`
        : ""),
  );
}

/** Renders state and slot tables. */
export function htmlStateSections(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
    linkedDescription(entry, text, references, origin ?? null);
  section(
    "States",
    table(
      ["State", "Description"],
      [
        ...entry.states.map((s) => [
          code(stateSelector(s)),
          description(s.description, s.inheritedDescription) || "—",
        ]),
        ...formatPartSurfaceRows(
          entry.parts,
          code,
          (text, origin) => description(text, origin) || "—",
          "state",
        ),
      ],
    ),
  );
  section(
    "Slots",
    table(
      ["Slot", "Description"],
      entry.slots.map((s) => [
        s.name ? code(s.name) : "<em>(default)</em>",
        description(s.description, s.inheritedDescription) || "—",
      ]),
    ),
  );
}

/** Renders custom-property and other declaration tables. */
export function htmlDeclarationSections(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
    linkedDescription(entry, text, references, origin ?? null);
  section(
    "Custom properties",
    table(
      ["Property", "Type", "Initial value", "Description"],
      entry.cssPropertiesDeclared.map((p) => [
        code(p.name),
        code(p.syntax),
        code(p.initialValue),
        description(p.description, p.inheritedDescription) || "—",
      ]),
    ),
  );
  htmlTokenSection(entry, section, references);
  section(
    "Functions",
    table(
      ["Function", "Parameters", "Returns", "Description"],
      entry.functions.map((f) => [
        code(f.name),
        f.parameters.map((p) => code(p)).join(", ") || "—",
        code(f.result),
        description(f.description, f.inheritedDescription) || "—",
      ]),
    ),
  );
  section(
    "Animations",
    table(
      ["Animation", "Description"],
      entry.animations.map((a) => [
        code(a.name),
        description(a.description, a.inheritedDescription) || "—",
      ]),
    ),
  );
  section(
    "Cascade layers",
    table(
      ["Layer", "Description"],
      entry.layers.map((l) => [
        code(l.name),
        description(l.description, l.inheritedDescription) || "—",
      ]),
    ),
  );
  htmlConditionSections(entry, section, description);
}

/** Renders consumed tokens that aren't already declared by this record. */
function htmlTokenSection(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const declaredNames = new Set(entry.cssPropertiesDeclared.map((property) => property.name));
  const consumed = entry.cssPropertiesConsumed.filter((token) => !declaredNames.has(token.name));
  const tokenProse = entry.tokenProse
    .map((item) => {
      const body = linkedProseBody(entry, item.text);
      return body ? renderLinkedProse(body, false, references) : renderProse(item.text);
    })
    .join("\n");
  section(
    "Tokens consumed",
    tokenProse +
      table(
        ["Token", "Description"],
        consumed.map((token) => [
          code(token.name),
          linkedDescription(
            entry,
            token.description,
            references,
            token.inheritedDescription ?? null,
          ) || "—",
        ]),
      ),
  );
}

/** Renders structure, example, accessibility, and reference sections. */
export function htmlClosingSections(
  entry: CssDocEntry,
  exampleFilter: ExampleFilter | null | undefined,
  section: HtmlSection,
  references: ReferenceRenderContext,
  includePrivate = false,
): void {
  if (entry.structureVariants?.length) {
    section(
      "Structure",
      (entry.structureDescription ? renderProse(entry.structureDescription) : "") +
        entry.structureVariants
          .map(
            (variant, i) =>
              `<h4>Variant: ${escapeHtml(variant.name ?? `Variant ${i + 1}`)}</h4>${structureList(variant.nodes)}`,
          )
          .join(""),
    );
  } else if (entry.structure?.length) {
    section(
      "Structure",
      (entry.structureDescription ? renderProse(entry.structureDescription) : "") +
        structureList(entry.structure),
    );
  }
  const examples = selectExampleIndices(entry, exampleFilter, includePrivate);
  if (examples.length > 0) {
    section(
      "Examples",
      examples
        .map((index) => {
          const example = entry.examples[index];
          return example.prose
            ? renderLinkedProse(
                {
                  ...example.prose,
                  text: example.prose.links?.length ? example.prose.text : example.text,
                },
                false,
                references,
              )
            : renderProse(example.text);
        })
        .join("\n"),
    );
  }
}

/** Renders the related records section at the end of a record page. */
export function htmlRelatedSection(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
  resolveRelated: RelatedResolver | undefined,
): void {
  section(
    "Related",
    relatedSection(entry, references, resolveRelated, (text) =>
      linkedDescription(entry, text, references),
    ),
  );
}

/** Renders child records on a record page. */
export function htmlSubcomponentSection(
  section: HtmlSection,
  members: readonly Subcomponent[],
): void {
  section("Subcomponents", renderSubcomponents(members));
}

/** Renders custom blocks on a record page. */
export function htmlCustomBlockSection(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  section(
    "Custom blocks",
    htmlCustomBlocks(entry, (text) => linkedDescription(entry, text, references)),
  );
}
