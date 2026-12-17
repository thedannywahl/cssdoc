import { splitModifierArg } from "@cssdoc/core";
import { parsePartModifierArg } from "@cssdoc/core/lite";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import { explicitModifierTarget, resolvePartModifierSubject } from "@cssdoc/core/selectors";
import {
  formatModifierRelationship,
  memberKey,
  partModifierMemberKey,
  normalizeSelectorMemberSubject,
  type ClassUsage,
  type CssDocIndex,
  type Location,
  type RecordInfo,
  type SourceSpan,
} from "@cssdoc/index";
import { AT_CHAR, BRACE_CLOSE_CHAR, BRACE_OPEN_CHAR } from "@cssdoc/regex";

import type { Completion, Diagnostic, Hover } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import { bold, codeSpan, dash, escapeHoverProse } from "./hover-format.ts";
import { undocumentedPartModifierDiagnostics } from "./part-modifier.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  editorViewEntry,
  hoverDescription,
  referencesForEntry,
  type HoverReferenceContext,
  type RecordHoverEntry,
} from "./record-hover.ts";
import { matchesSelectorDefinition } from "./selector-matching.ts";

/** Applies the modifier convention only to bare selector subjects. */
export function modifierTargetSelector(index: CssDocIndex, target: string): string {
  return [".", "[", "#", ":"].some((prefix) => target.startsWith(prefix))
    ? target
    : index.matcher.selectorFor(target);
}

/** Reports a modifier without a description or documented family coverage. */
function undocumentedModifierDiagnostic(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  if (modifier.description?.trim() || modifier.deprecated || modifier.alias) return [];
  const coveredByFamily =
    !modifier.pattern &&
    info.entry.modifiers.some(
      (family) =>
        family.pattern &&
        family.name !== modifier.name &&
        (family.description?.trim().length ?? 0) > 0 &&
        index.matcher.matchesModifier(family.name, modifier.name),
    );
  if (coveredByFamily) return [];
  return [
    warn({
      aspect: "modifier",
      rule: "undocumented-surface",
      tag: "modifier",
      message: `Modifier "${selector}" of "${info.entry.name}" has no ${AT_CHAR}modifier description.`,
      record: info.entry.name,
      span:
        info.memberSpans.get(memberKey("modifier", modifier.name)) ??
        info.authoredModifierLines.get(modifier.name) ??
        info.span,
      fix: scaffoldDocLine(info.span, `${AT_CHAR}modifier ${modifier.name} — TODO.`),
    }),
  ];
}

/** A modifier lookup that preserves unavailable and ambiguous outcomes. */
type AstModifierResolution =
  | { status: "resolved"; modifier: RecordInfo["entry"]["modifiers"][number] }
  | { status: "invalid-subject" }
  | { status: "unavailable" }
  | { status: "missing" }
  | { status: "ambiguous" };

/** Resolves one qualified subject against owner-aware CSS evidence. */
function resolveQualifiedAstModifier(
  info: RecordInfo,
  qualified: NonNullable<ReturnType<typeof parsePartModifierArg>>,
): AstModifierResolution {
  const found = resolvePartModifierSubject(info.entry.parts, qualified.owner, qualified.modifier);
  if (found.status !== "resolved") return found;
  const key = partModifierMemberKey(found.part, found.modifier);
  return key && info.memberSpans.has(key)
    ? { status: "resolved", modifier: found.modifier }
    : { status: "missing" };
}

/** Resolves a selector to one AST-backed modifier on the current record. */
export function resolveAstBackedModifier(
  index: CssDocIndex,
  info: RecordInfo,
  subject: string,
): AstModifierResolution {
  const qualified = parsePartModifierArg(subject);
  if (qualified) return resolveQualifiedAstModifier(info, qualified);
  const subjectKey = normalizeSelectorMemberSubject(subject, "modifier");
  if (subjectKey.status === "invalid") return { status: "invalid-subject" };
  if (subjectKey.status === "unsupported") return { status: "unavailable" };
  const candidates = [
    ...info.entry.modifiers.map((modifier) => ({
      modifier,
      key: memberKey("modifier", modifier.name),
    })),
    ...info.entry.parts.flatMap((part) =>
      (part.modifiers ?? []).map((modifier) => ({
        modifier,
        key: partModifierMemberKey(part, modifier),
      })),
    ),
  ];
  const matches = candidates.filter(({ modifier: candidate, key }) => {
    if (!key || !info.memberSpans.has(key)) return false;
    const candidateKey = normalizeSelectorMemberSubject(
      candidate.selector ?? index.matcher.selectorFor(candidate.name),
      "modifier",
    );
    return candidateKey.status === "valid" && candidateKey.key === subjectKey.key;
  });
  if (matches.length === 0) return { status: "missing" };
  if (matches.length > 1) return { status: "ambiguous" };
  const modifier = matches[0];
  if (modifier === undefined) return { status: "missing" };
  return { status: "resolved", modifier: modifier.modifier };
}

/** Reports deprecated modifiers missing a replacement or note. */
function modifierDeprecationDiagnostics(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  const targetedGuidance = info.authoredDocTags?.some((tag) => {
    if (
      tag.canonicalName !== "remarks" ||
      tag.remarkKind !== "deprecation" ||
      !tag.known ||
      !tag.enabled
    ) {
      return false;
    }
    const target = tag.headerMetadata.find(({ tag: name }) => name === "for");
    if (!target) return false;
    const subject = tag.headerText
      .slice(target.nameEnd, target.end - (target.closed ? 1 : 0))
      .trim();
    const resolution = resolveAstBackedModifier(index, info, subject);
    return resolution.status === "resolved" && resolution.modifier === modifier;
  });
  if (
    !modifier.deprecated ||
    modifier.deprecated.canonical ||
    modifier.deprecated.note?.trim() ||
    targetedGuidance
  ) {
    return [];
  }
  return [
    warn({
      aspect: "modifier",
      rule: "deprecated-requires-canonical",
      message: `Deprecated modifier "${selector}" of "${info.entry.name}" needs a ${BRACE_OPEN_CHAR}${AT_CHAR}replacement …${BRACE_CLOSE_CHAR} target or a note.`,
      record: info.entry.name,
      span: modifierSpan(info, modifier.name),
    }),
  ];
}

/** Finds the source span for a modifier, with record-level fallback. */
function modifierSpan(info: RecordInfo, name: string): SourceSpan | undefined {
  return (
    info.memberSpans.get(memberKey("modifier", name)) ??
    info.authoredModifierLines.get(name) ??
    info.span
  );
}

/** Reports modifiers that conflict with matching global modifiers. */
function globalModifierConflicts(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  if (info.entry.global) return [];
  const conflicts = index.records.filter(
    (candidate) =>
      candidate.entry.global &&
      candidate.entry.modifiers.some((global) =>
        index.matcher.matchesModifier(global.name, modifier.name),
      ),
  );
  if (conflicts.length === 0) return [];
  const records = conflicts.map((candidate) => `"${candidate.entry.name}"`).join(", ");
  return [
    {
      aspect: "modifier",
      rule: "conflicting-global-modifier",
      severity: "warning",
      message: `Modifier "${selector}" of "${info.entry.name}" conflicts with the same modifier in global record(s): ${records}.`,
      record: info.entry.name,
      span: modifierSpan(info, modifier.name),
    },
  ];
}

/** Collects all author-side diagnostics for one modifier. */
function modifierMemberDiagnostics(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  index: CssDocIndex,
): Diagnostic[] {
  const selector = modifier.selector ?? index.matcher.selectorFor(modifier.name);
  return [
    ...undocumentedModifierDiagnostic(info, modifier, selector, index),
    ...modifierDeprecationDiagnostics(info, modifier, selector, index),
    ...globalModifierConflicts(info, modifier, selector, index),
  ];
}

/** Reports authored modifier names not represented by owned selectors. */
function authoredModifierDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  const tags = info.authoredDocTags?.filter(
    (tag) => tag.canonicalName === "modifier" && tag.known && tag.enabled,
  );
  const declarations = tags
    ? tags.map((tag) => ({ ...splitModifierArg(tag.argument), span: tag.span }))
    : [...info.authoredModifiers].map((name) => ({
        name,
        selector: index.matcher.selectorFor(name),
        span: info.authoredModifierLines.get(name),
      }));
  return declarations.flatMap((authored) => {
    const diagnostic = authoredModifierDiagnostic(info, index, authored);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Distinguishes a modifier family from an arbitrary malformed selector. */
function isModifierFamily(name: string, selector: string, index: CssDocIndex): boolean {
  return (
    name.includes("*") &&
    selector.startsWith(".") &&
    selector === index.matcher.selectorFor(name) &&
    normalizeSelectorMemberSubject(selector.replaceAll("*", "x"), "modifier").status === "valid"
  );
}

/** Validates an owner-qualified modifier against its part. */
function qualifiedModifierDiagnostic(
  info: RecordInfo,
  authored: { selector: string; span?: SourceSpan },
  qualified: NonNullable<ReturnType<typeof parsePartModifierArg>>,
): Diagnostic | undefined {
  const result = resolvePartModifierSubject(info.entry.parts, qualified.owner, qualified.modifier);
  if (result.status === "resolved" || !info.selectorText.trim()) return undefined;
  const rule =
    result.status === "ambiguous"
      ? "ambiguous-surface"
      : result.status === "invalid-subject"
        ? "invalid-surface-subject"
        : "surface-not-found";
  return warn({
    aspect: "modifier",
    rule,
    tag: "modifier",
    message: `Documented modifier "${authored.selector}" of "${info.entry.name}" does not identify a unique part modifier.`,
    record: info.entry.name,
    span: authored.span ?? info.span,
  });
}

/** Validates one authored modifier subject against its record's CSS. */
function authoredModifierDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  authored: { name: string; selector: string; span?: SourceSpan },
): Diagnostic | undefined {
  const qualified = parsePartModifierArg(authored.selector);
  if (qualified) return qualifiedModifierDiagnostic(info, authored, qualified);
  const name = index.matcher.normalizeMember(authored.name);
  const selector = modifierTargetSelector(index, authored.selector);
  const key = normalizeSelectorMemberSubject(selector, "modifier");
  const family = isModifierFamily(name, selector, index);
  if (key.status === "invalid" && !family) {
    if (!authored.selector.trim() || selector.includes("{@")) return undefined;
    return warn({
      aspect: "modifier",
      rule: "invalid-surface-subject",
      tag: "modifier",
      message: `Documented modifier "${selector}" of "${info.entry.name}" is not a supported modifier selector.`,
      record: info.entry.name,
      span: authored.span ?? info.span,
    });
  }
  if (key.status === "unsupported" || modifierSurfaceDefined(info, name, selector, index)) {
    return undefined;
  }
  return warn({
    aspect: "modifier",
    rule: "surface-not-found",
    tag: "modifier",
    message: `Documented modifier "${selector}" of "${info.entry.name}" is not defined by any selector.`,
    record: info.entry.name,
    span: authored.span ?? info.authoredModifierLines.get(authored.name) ?? info.span,
  });
}

/** Checks whether a modifier is represented by an owned selector. */
function modifierSurfaceDefined(
  info: RecordInfo,
  name: string,
  selector: string,
  index: CssDocIndex,
): boolean {
  return (
    (isModifierFamily(name, selector, index) &&
      info.entry.modifiers.some(
        (modifier) =>
          info.memberSpans.has(memberKey("modifier", modifier.name)) &&
          index.matcher.matchesModifier(name, modifier.name),
      )) ||
    (selector === index.matcher.selectorFor(name) &&
      info.memberSpans.has(memberKey("modifier", name))) ||
    matchesSelectorDefinition(info.selectorText, selector)
  );
}

// ── modifier ────────────────────────────────────────────────────────────────────────────────────

/** Formats the modifiers affected by a modifier as a hover line. */
function modifierAffectsHoverLine(
  affects: RecordInfo["entry"]["modifiers"][number]["affects"],
): string | undefined {
  if (!affects?.length) return undefined;
  const notes = affects.map((affect) => `${codeSpan(affect.target)}${dash(affect.description)}`);
  return `${bold("Affects")} — ${notes.join("; ")}`;
}

/** Formats an alias or deprecation line for modifier hover. */
function modifierStatusHoverLine(
  label: string,
  verb: string,
  status: { canonical?: string; target?: string; note?: string },
  index: CssDocIndex,
): string {
  const advice = formatModifierRelationship(
    status,
    (canonical) => index.matcher.selectorFor(canonical),
    (target) => `${verb} ${codeSpan(target)}`,
    (note) => escapeHoverProse(note ?? ""),
  );
  return `${bold(label)} — ${advice}`;
}

/** Builds the interaction, affects, description, alias, and deprecation hover lines. */
function modifierHoverDetails(
  modifier: RecordInfo["entry"]["modifiers"][number],
  index: CssDocIndex,
  description: (text: string) => string,
): string[] {
  const lines: string[] = [];
  if (modifier.interaction) {
    lines.push("", `${bold("Interaction")} — a JS-toggled hook, not styled directly.`);
  }
  const affectsLine = modifierAffectsHoverLine(modifier.affects);
  if (affectsLine) lines.push("", affectsLine);
  if (modifier.description) lines.push("", description(modifier.description));
  if (modifier.alias) {
    lines.push("", modifierStatusHoverLine("Alias", "maps to", modifier.alias, index));
  }
  if (modifier.deprecated) {
    lines.push("", modifierStatusHoverLine("Deprecated", "use", modifier.deprecated, index));
  }
  return lines;
}

/** Returns the modifier's CSS member name rather than its documentation name. */
function modifierUsageName(modifier: RecordInfo["entry"]["modifiers"][number]): string {
  return modifier.selector ? splitModifierArg(modifier.selector).name : modifier.name;
}

/** A completion modifier paired with its projected owner and source view. */
interface CompletionModifier {
  entry: RecordHoverEntry;
  modifier: RecordHoverEntry["modifiers"][number];
  references: HoverReferenceContext;
}

/** Renders completion documentation through the same view as hovers. */
function modifierCompletionDocumentation(item: CompletionModifier): string | undefined {
  const text = item.modifier.description;
  return text
    ? sanitizeMarkdownLinks(hoverDescription(item.entry, text, item.references))
    : undefined;
}

/** Adds the first global modifier for each normalized name. */
function addGlobalCompletionModifiers(
  globalByName: Map<string, CompletionModifier>,
  owner: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): void {
  for (const modifier of owner.modifiers) {
    const key = index.matcher.normalizeMember(modifierUsageName(modifier));
    if (!globalByName.has(key)) {
      globalByName.set(key, { entry: owner, modifier, references });
    }
  }
}

/** Collects global modifiers from their own projected record views. */
function globalCompletionModifiers(
  original: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): Map<string, CompletionModifier> {
  const globalByName = new Map<string, CompletionModifier>();
  for (const globalRecord of index.records) {
    if (!globalRecord.entry.global || globalRecord.entry === original) continue;
    const owner = editorViewEntry(globalRecord.entry, index, references);
    if (!owner) continue;
    const globalReferences = {
      ...references,
      view: references.viewForEntry?.(globalRecord.entry) ?? references.view,
    };
    addGlobalCompletionModifiers(globalByName, owner, index, globalReferences);
  }
  return globalByName;
}

/** Provides model, usage, completion, hover, and definition aspects for modifiers. */
export const modifier = {
  /** Check modifier documentation and selector drift across indexed records. */
  model(index: CssDocIndex): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      for (const item of info.entry.modifiers) {
        out.push(...modifierMemberDiagnostics(info, item, index));
      }
      out.push(
        ...undocumentedPartModifierDiagnostics(info, index),
        ...authoredModifierDiagnostics(info, index),
      );
    }
    return out;
  },

  /** Diagnose unknown or deprecated modifier usage on a recognized base class. */
  classUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
    if (!usage.base || !index.matcher.looksLikeUsage(usage.token, usage.base)) return [];
    const entry = index.componentForClass(usage.base);
    if (!entry) return [];
    const sel = index.matcher.selectorFor(index.matcher.normalizeMember(usage.token));
    if (!index.isModifier(usage.base, usage.token)) {
      return [
        warn({
          aspect: "modifier",
          rule: "unknown-modifier",
          message: `"${sel}" is not a documented modifier of "${entry.name}".`,
          record: entry.name,
          span: usage.loc,
        }),
      ];
    }
    const dep = index.deprecationOf(usage.base, usage.token);
    if (dep) {
      const advice = dep.canonical
        ? `use "${explicitModifierTarget(dep.target) ?? index.matcher.selectorFor(dep.canonical)}"`
        : (dep.note ?? "no replacement given");
      return [
        warn({
          aspect: "modifier",
          rule: "deprecated-modifier",
          message: `Modifier "${sel}" of "${entry.name}" is deprecated — ${advice}.`,
          record: entry.name,
          span: usage.loc,
        }),
      ];
    }
    return [];
  },

  /** Suggest direct and global modifiers for a recognized base class. */
  completions(
    base: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    const original = index.componentForClass(base);
    if (!original) return [];
    const entry = editorViewEntry(original, index, references);
    if (!entry) return [];
    const ownReferences = {
      ...references,
      view: references.viewForEntry?.(original) ?? references.view,
    };

    // Modifiers from records marked `@global` apply everywhere; resolve name collisions the same
    // way lookups do (index.globalPrecedence), then list direct modifiers before global ones.
    const globalByName = globalCompletionModifiers(original, index, references);

    const direct = entry.modifiers.map((m) => {
      const key = index.matcher.normalizeMember(modifierUsageName(m));
      const global = globalByName.get(key);
      const resolved =
        global && index.globalPrecedence === "global"
          ? global
          : { entry, modifier: m, references: ownReferences };
      globalByName.delete(key);
      return {
        label: modifierUsageName(m),
        kind: "modifier" as const,
        detail: resolved.modifier.prop,
        documentation: modifierCompletionDocumentation(resolved),
        deprecated: Boolean(resolved.modifier.deprecated),
        sortText: `0-${modifierUsageName(m)}`,
      };
    });

    const global = [...globalByName.values()].map((item) => {
      const documentation = modifierCompletionDocumentation(item);
      return {
        label: modifierUsageName(item.modifier),
        kind: "modifier" as const,
        detail: item.modifier.prop,
        documentation: documentation ? `${documentation} (global)` : "(global)",
        deprecated: Boolean(item.modifier.deprecated),
        sortText: `1-${modifierUsageName(item.modifier)}`,
      };
    });

    return [...direct, ...global];
  },

  /** Render hover content for a directly documented modifier, when found. */
  hover(
    base: string,
    token: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const original = index.componentForClass(base);
    const matchesToken = (item: RecordHoverEntry["modifiers"][number]) =>
      index.matcher.matchesModifier(
        index.matcher.normalizeMember(modifierUsageName(item)),
        index.matcher.normalizeMember(token),
      );
    if (!original?.modifiers.some(matchesToken)) return undefined;
    const entry = editorViewEntry(original, index, references);
    const m =
      entry?.modifiers.find(
        (item) =>
          index.matcher.normalizeMember(modifierUsageName(item)) ===
          index.matcher.normalizeMember(token),
      ) ?? entry?.modifiers.find(matchesToken);
    if (!entry || !m) return undefined;
    const ownerReferences = referencesForEntry(references, original);
    const description = (text: string) => hoverDescription(entry, text, ownerReferences);
    const lines = [
      `${codeSpan(m.selector ?? index.matcher.selectorFor(m.name))} — modifier of ${codeSpan(entry.className ?? entry.name)}`,
      ...modifierHoverDetails(m, index, description),
    ];
    return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
  },

  /** Find a modifier's source location, when indexed. */
  definition(base: string, token: string, index: CssDocIndex): Location | undefined {
    const entry = index.componentForClass(base);
    if (!entry) return undefined;
    const normalized = index.matcher.normalizeMember(token);
    const matched =
      entry.modifiers.find(
        (item) => index.matcher.normalizeMember(modifierUsageName(item)) === normalized,
      ) ??
      entry.modifiers.find((item) =>
        index.matcher.matchesModifier(
          index.matcher.normalizeMember(modifierUsageName(item)),
          normalized,
        ),
      );
    return index.location(entry.name, memberKey("modifier", matched?.name ?? normalized));
  },
};
