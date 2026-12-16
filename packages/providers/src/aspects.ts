/**
 * The aspect modules. Each documented aspect contributes some of: author-side model diagnostics,
 * consumer-side usage diagnostics, completions, hover, and definitions. All six aspects the model
 * carries are represented; the component hover folds in the structure, state, and condition facts, and
 * the generators (phase 3) surface them further. `index.ts` aggregates these into the public API.
 *
 * @module
 */
import type { CssDocConfiguration, ExampleFilter } from "@cssdoc/core";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import type { ClassUsage, CssDocIndex, Location, ReferenceLookup, RecordInfo } from "@cssdoc/index";
import { AT_CHAR, DOT_CHAR } from "@cssdoc/regex";

import { warn } from "./aspects/diagnostics.ts";
import { codeSpan, escapeHoverProse } from "./aspects/hover-format.ts";
import {
  modifierRelationshipDiagnostics,
  surfaceNameCollisionDiagnostics,
} from "./aspects/modifier-relations.ts";
import { partModel } from "./aspects/part.ts";
import { recordModelContext, type RecordModelContext } from "./aspects/record-context.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  editorViewEntry,
  recordSummary,
  renderRecordHover,
  type HoverReferenceContext,
} from "./aspects/record-hover.ts";
import {
  affectsDiagnostics,
  documentationInheritanceDiagnostics,
  memberOfRelationDiagnostics,
  parentMemberDeclarationDiagnostics,
  unknownMembersDiagnostics,
} from "./aspects/record-relations.ts";
import { matchesSelectorDefinition, stripDot } from "./aspects/selector-matching.ts";
import { structureDiagnostics } from "./aspects/structure.ts";
import { createRecordSurfaceDiagnostics, cssPartModel } from "./aspects/surface.ts";
import { checkElementUsage, checkPartUsage, checkStateUsage } from "./aspects/usage.ts";
import type {
  Completion,
  Diagnostic,
  Hover,
  HoverDetail,
  HoverPresentation,
  RuleOptions,
  HoverSectionOrder,
  HoverSections,
  ResolvedNaming,
} from "./types.ts";

/** Adds a record description only when the header has an unambiguous bare name. */
function scaffoldRecordSummary(info: RecordInfo): Diagnostic["fix"] {
  const tag = info.authoredDocTags?.find(
    (item) =>
      ["component", "utility", "declaration"].includes(item.canonicalName ?? "") &&
      item.known &&
      item.enabled,
  );
  if (!tag?.span || tag.hasDivider || tag.argument.trim() !== info.entry.name) return undefined;
  const position = {
    line: tag.span.start.line,
    column: tag.span.start.column + tag.headerText.trimEnd().length,
  };
  return { edits: [{ span: { start: position, end: position }, text: " - TODO." }] };
}

/**
 * Whether `selectorText` (the record's concatenated selectors) defines the modifier/part `selector`.
 *
 * When `selector` starts with `.` the check is class-aware: literal class token match, then `class`
 * attribute selectors evaluated with their CSS operator semantics (`*=` substring, `$=` suffix,
 * `~=`/`=` exact word; `^=` is intentionally excluded as it anchors to the base class).
 *
 * Simple attribute selectors use CSS-tree identity matching before falling back to an exact substring
 * check. Other selector forms retain the exact-substring behavior.
 */
export const selectorDefines: (selectorText: string, selector: string) => boolean =
  matchesSelectorDefinition;

/** Reports duplicate record IDs within and across kinds. */
function duplicateRecordDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const result: Diagnostic[] = [];
  const { entry } = info;
  if ((context.sameKindCounts.get(`${entry.kind}:${entry.name}`) ?? 0) > 1) {
    result.push(
      warn({
        aspect: "record",
        rule: "duplicate-record-id",
        message: `Record id "${entry.name}" is duplicated for kind "${entry.kind}" in this scope.`,
        record: entry.name,
        span: info.span,
      }),
    );
  }
  const kinds = context.nameKinds.get(entry.name);
  if ((kinds?.size ?? 0) > 1) {
    result.push(
      warn({
        aspect: "record",
        rule: "duplicate-record-id-cross-kind",
        message: `Record id "${entry.name}" is shared across kinds (${[...(kinds ?? [])].toSorted().join(", ")}); use typed structure refs like ${AT_CHAR}component ${entry.name}.`,
        record: entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Reports references without a matching annotation. */
function annotationRefDiagnostics(info: RecordInfo): Diagnostic[] {
  const refs = info.entry.refs ?? [];
  if (refs.length === 0) return [];
  const annotations = new Set((info.entry.annotations ?? []).map((annotation) => annotation.ref));
  const result: Diagnostic[] = [];
  for (const ref of refs) {
    const refId = typeof ref === "object" ? ref.ref : ref;
    if (annotations.has(refId)) continue;
    result.push(
      warn({
        aspect: "record",
        rule: "unknown-annotation-ref",
        message: `${AT_CHAR}ref ${refId} has no matching annotation in "${info.entry.name}".`,
        record: info.entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Reports multiple values for properties on readonly or frozen records. */
function propertyValueDiagnostics(info: RecordInfo): Diagnostic[] {
  const decorators = new Set(info.entry.decorators);
  const result: Diagnostic[] = [];
  if (decorators.has("readonly") || decorators.has("frozen")) {
    const label = decorators.has("frozen") ? "frozen" : "readonly";
    for (const [property, values] of info.propertyValues ?? []) {
      if (values.size <= 1) continue;
      result.push(
        warn({
          aspect: "record",
          rule: "readonly-redefinition",
          message: `${AT_CHAR}${label} record "${info.entry.name}" redefines "${property}" with multiple values (${[...values].map((value) => codeSpan(value)).join(", ")}).`,
          record: info.entry.name,
          span: info.span,
        }),
      );
    }
  }
  return result;
}

/** Reports disallowed reset values on sealed or frozen properties. */
function sealedValueDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const decorators = new Set(info.entry.decorators);
  if (!decorators.has("sealed") && !decorators.has("frozen")) return [];
  const label = decorators.has("frozen") ? "frozen" : "sealed";
  const result: Diagnostic[] = [];
  for (const usage of info.resetValueUsages ?? []) {
    const keyword = context.disallowedKeyword(usage.value);
    if (!keyword) continue;
    result.push(
      warn({
        aspect: "record",
        rule: "sealed-reset-value",
        message: `${AT_CHAR}${label} record "${info.entry.name}" uses disallowed reset-like value keyword "${keyword}" on "${usage.property}".`,
        record: info.entry.name,
        span: usage.span ?? info.span,
      }),
    );
  }
  return result;
}

/** Reports missing summaries and configured component-name violations. */
function recordMetadataDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const result: Diagnostic[] = [];
  const deprecationDiagnostic = recordDeprecationDiagnostic(info);
  if (deprecationDiagnostic) result.push(deprecationDiagnostic);
  const stage = info.entry.releaseStage;
  if (stage !== undefined && !context.releaseStages.has(stage)) {
    result.push(
      warn({
        aspect: "record",
        rule: "unknown-release-stage",
        message: `Release stage "${stage}" isn't configured.`,
        record: info.entry.name,
        span: info.docCommentSpan ?? info.span,
      }),
    );
  }
  if (!info.entry.summary?.trim()) {
    result.push(
      warn({
        aspect: "record",
        rule: "missing-summary",
        message: `Record "${info.entry.name}" has no description in its header.`,
        record: info.entry.name,
        span: info.span,
        fix: scaffoldRecordSummary(info),
      }),
    );
  }
  if (violatesComponentNaming(info, context)) {
    result.push(
      warn({
        aspect: "record",
        rule: "component-name-case",
        message: `Component class "${info.entry.className ?? info.entry.name}" doesn't match the configured name case.`,
        record: info.entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Checks a real component class against the configured naming rule. */
function violatesComponentNaming(info: RecordInfo, context: RecordModelContext): boolean {
  const { className, kind } = info.entry;
  return Boolean(
    context.naming?.component &&
    kind === "component" &&
    className?.startsWith(DOT_CHAR) &&
    !context.naming.component.test(stripDot(className)),
  );
}

/** Reports a bare record-level deprecation when replacement text is required. */
function recordDeprecationDiagnostic(info: RecordInfo): Diagnostic | undefined {
  const tag = info.authoredDocTags?.find(
    (authoredTag) => authoredTag.canonicalName === "deprecated",
  );
  if (!tag?.known || !tag.enabled || tag.argument.trim()) return undefined;
  return warn({
    aspect: "record",
    rule: "record-deprecation-requires-replacement",
    tag: "deprecated",
    message: `Deprecated record "${info.entry.name}" doesn't identify a replacement.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

// ── record ──────────────────────────────────────────────────────────────────────────────────────

/** Providers for documented records and their usage. */
export const record = {
  /** Check record-level authoring rules, including structure references and naming. */
  model(
    index: CssDocIndex,
    naming?: ResolvedNaming,
    structureIgnore: readonly string[] = [],
    // Sibling components a structure tree may compose. Defaults to the linted index, so a single sheet
    // (all records in one file) works as before; the language server passes the project-wide index so a
    // component can reference a sibling defined in another file (see the prefix-derivation below).
    siblingIndex: CssDocIndex = index,
    ruleOptions?: RuleOptions,
    referenceLookup?: ReferenceLookup,
  ): Diagnostic[] {
    const context = recordModelContext(
      index,
      naming,
      structureIgnore,
      siblingIndex,
      ruleOptions,
      referenceLookup,
    );
    const recordSurfaceDiagnostics = createRecordSurfaceDiagnostics(index);
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      const recordDiagnostics = [
        ...duplicateRecordDiagnostics(info, context),
        ...annotationRefDiagnostics(info),
        ...propertyValueDiagnostics(info),
        ...sealedValueDiagnostics(info, context),
        ...recordMetadataDiagnostics(info, context),
        ...documentationInheritanceDiagnostics(info, context),
        ...recordSurfaceDiagnostics(info),
      ];
      structureDiagnostics(info, context, recordDiagnostics);
      recordDiagnostics.push(
        ...memberOfRelationDiagnostics(info, context),
        ...unknownMembersDiagnostics(info, context),
        ...parentMemberDeclarationDiagnostics(info, context),
        ...affectsDiagnostics(info, context),
        ...modifierRelationshipDiagnostics(info, index),
        ...surfaceNameCollisionDiagnostics(info, index),
      );
      out.push(...recordDiagnostics);
    }
    return out;
  },

  /** Suggest indexed base classes without their leading dots. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.entries.flatMap((original) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry?.className) return [];
      const view = references.viewForEntry?.(original) ?? references.view;
      const summary = recordSummary(entry, { ...references, view });
      const internal = entry.visibility === "internal";
      return [
        {
          label: stripDot(entry.className),
          kind: "component" as const,
          detail: internal ? `${entry.kind} · Internal` : entry.kind,
          documentation: summary ? sanitizeMarkdownLinks(escapeHoverProse(summary)) : summary,
          deprecated: Boolean(entry.deprecated),
          sortText: `${internal ? "1" : "0"}-${stripDot(entry.className)}`,
        },
      ];
    });
  },

  /** Render the matching record's hover card, or return `undefined` when no record matches. */
  hover(
    base: string,
    index: CssDocIndex,
    detail: HoverDetail = "full",
    sections?: HoverSections,
    sectionOrder?: HoverSectionOrder,
    exampleFilter?: ExampleFilter | null,
    presentation: HoverPresentation = "vscode",
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    return renderRecordHover(
      base,
      index,
      detail,
      sections,
      sectionOrder,
      exampleFilter,
      presentation,
      references,
    );
  },

  /** Find the base record's source location, when indexed. */
  definition(base: string, index: CssDocIndex): Location | undefined {
    const entry = index.componentForClass(base);
    return entry ? index.location(entry.name, "record") : undefined;
  },
};

/** Suggest the active release-stage vocabulary for an `@stage` value. */
export function releaseStageCompletions(configuration: CssDocConfiguration): Completion[] {
  return configuration.releaseStageNames.map((stage) => ({
    label: stage,
    kind: "stage",
    detail: "release stage",
  }));
}

// ── part ────────────────────────────────────────────────────────────────────────────────────────

/** Providers for documented class-based parts. */
export const part = {
  /** Check class-based part documentation and optional naming conventions. */
  model(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[] {
    return partModel(index, naming);
  },
};

// ── shadow parts (`::part()`) ─────────────────────────────────────────────────────────────────────

/** Providers for documented shadow parts. */
export const cssPart = {
  /** Check shadow-part descriptions on indexed records. */
  model(index: CssDocIndex): Diagnostic[] {
    return cssPartModel(index);
  },
};

// ── consumer-side state / element usage ───────────────────────────────────────────────────────

/** A component class used on an element disallowed by the record's default `@element` profile. */
export function elementUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkElementUsage(usage, index);
}

/** A host-document class that looks like a state (via `statePrefixes`) but isn't a documented state. */
export function stateUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkStateUsage(usage, index);
}

/** A host-document class that looks like a BEM element (`base<sep>…`) but isn't a documented part. */
export function partUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkPartUsage(usage, index);
}
