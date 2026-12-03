import {
  CssDocConfiguration,
  scanInlineMetadata,
  type CssDocEntry,
  type CssDocProseLink,
} from "@cssdoc/core";
import { explicitModifierTarget, selectorKey, type SelectorKey } from "@cssdoc/core/selectors";

/** Formats a modifier relationship using the caller's selector and prose conventions. */
export function formatModifierRelationship(
  relationship: { canonical?: string; target?: string; note?: string },
  selectorFor: (canonical: string) => string,
  formatTarget: (target: string) => string,
  formatNote: (note: string | undefined) => string,
): string {
  return relationship.canonical
    ? formatTarget(
        explicitModifierTarget(relationship.target) ?? selectorFor(relationship.canonical),
      )
    : formatNote(relationship.note);
}

/** Targeted deprecation or alias guidance preserved from a remarks block. */
export interface TargetedModifierRemark {
  /** Relationship that the remark describes. */
  kind: "deprecation" | "alias";
  /** Authored prose body. */
  text: string;
  /** Effective prose interpretation. */
  mode: "plain" | "markdown";
  /** Resolved links within the authored prose. */
  links?: readonly CssDocProseLink[];
  /** Source range used to keep this remark out of record-level sections. */
  span: { start: number; end: number };
}

/** Targeted modifier remarks resolved for rendering. */
export interface TargetedModifierRemarks {
  /** Guidance associated with each model modifier name. */
  byModifier: ReadonlyMap<string, readonly TargetedModifierRemark[]>;
  /** True when the effective record remarks were consumed by a valid targeted modifier remark. */
  omitRecordRemarks: boolean;
}

/** Lists source spans consumed by targeted modifier guidance. */
export function targetedModifierRemarkSpans(
  byModifier: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
): ReadonlySet<string> {
  return new Set(
    [...byModifier.values()].flatMap((remarks) =>
      remarks.map(({ span }) => `${span.start}:${span.end}`),
    ),
  );
}

/** Extracts a `{@for}` selector from one parsed remarks header. */
function targetedModifierSubject(
  header: string,
  configuration: CssDocConfiguration,
): string | undefined {
  const metadata = scanInlineMetadata(header, configuration).find((item) => item.tag === "for");
  return metadata
    ? header.slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0)).trim()
    : undefined;
}

/** Checks whether one modifier has the relationship described by a targeted remark. */
function hasModifierRelationship(
  modifier: CssDocEntry["modifiers"][number],
  kind: "deprecation" | "alias",
): boolean {
  return kind === "deprecation" ? modifier.deprecated !== undefined : modifier.alias !== undefined;
}

/** Resolves a model selector to an equivalent selector key. */
function modifierSelectorKey(modifier: CssDocEntry["modifiers"][number]): SelectorKey {
  return selectorKey(modifier.selector ?? `.${modifier.name}`, "modifier");
}

/** Returns the modifier uniquely identified by a targeted remark subject. */
function resolveTargetedRemarkModifier(
  entry: CssDocEntry,
  kind: "deprecation" | "alias",
  subject: string,
): CssDocEntry["modifiers"][number] | undefined {
  const subjectKey = selectorKey(subject, "modifier");
  if (subjectKey.status !== "valid") return undefined;
  const candidates = entry.modifiers.filter((modifier) => {
    if (!hasModifierRelationship(modifier, kind)) return false;
    const key = modifierSelectorKey(modifier);
    return key.status === "valid" && key.key === subjectKey.key;
  });
  return candidates.length === 1 ? candidates[0] : undefined;
}

/** Narrows one remarks body to public targeted modifier guidance. */
function targetedRemarkKind(
  body: NonNullable<CssDocEntry["prose"]>[number],
  includePrivate: boolean,
): "deprecation" | "alias" | undefined {
  if (
    body.tag !== "remarks" ||
    body.enabled === false ||
    (body.private === true && !includePrivate)
  ) {
    return undefined;
  }
  return body.remarkKind === "deprecation" || body.remarkKind === "alias"
    ? body.remarkKind
    : undefined;
}

/**
 * Resolves valid `@remarks deprecation|alias {@for ...}` blocks to one matching modifier.
 *
 * Public-model projection removes private prose before this helper runs. When private output is
 * explicitly requested, `includePrivate` retains the corresponding targeted guidance.
 */
export function resolveTargetedModifierRemarks(
  entry: CssDocEntry,
  options: { includePrivate?: boolean; configuration?: CssDocConfiguration } = {},
): TargetedModifierRemarks {
  const configuration = options.configuration ?? new CssDocConfiguration();
  const byModifier = new Map<string, TargetedModifierRemark[]>();
  let omitRecordRemarks = false;

  for (const body of entry.prose ?? []) {
    if (
      !appendTargetedModifierRemark(
        entry,
        body,
        options.includePrivate === true,
        configuration,
        byModifier,
      )
    ) {
      continue;
    }
    if (body.field === "remarks" && entry.remarks === body.text) omitRecordRemarks = true;
  }

  return { byModifier, omitRecordRemarks };
}

/** Attaches targeted prose to a resolved modifier and reports whether it matched. */
function appendTargetedModifierRemark(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
  includePrivate: boolean,
  configuration: CssDocConfiguration,
  byModifier: Map<string, TargetedModifierRemark[]>,
): boolean {
  const kind = targetedRemarkKind(body, includePrivate);
  if (!kind) return false;
  const subject = targetedModifierSubject(body.header, configuration);
  if (!subject) return false;
  const modifier = resolveTargetedRemarkModifier(entry, kind, subject);
  if (modifier === undefined) return false;
  const remarks = byModifier.get(modifier.name) ?? [];
  remarks.push({
    kind,
    text: body.text,
    mode: body.mode,
    span: body.span,
    ...(body.links ? { links: body.links } : {}),
  });
  byModifier.set(modifier.name, remarks);
  return true;
}
