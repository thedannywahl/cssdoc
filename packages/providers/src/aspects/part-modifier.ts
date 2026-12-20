import { documentedModifierFamily, splitModifierArg } from "@cssdoc/core";
import { parsePartModifierArg, type CssModifier, type CssPart } from "@cssdoc/core/lite";
import {
  classSelector,
  modifiersMatchingSelector,
  resolvePartModifierSubject,
  selectorKey,
} from "@cssdoc/core/selectors";
import type { CssDocIndex, RecordInfo } from "@cssdoc/index";

import { headerArgumentWithoutMetadata } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import { hasPrivateSurfaceProse, undocumentedPartSurfaces } from "./part-surface.ts";
import type { AuthoredRecordTag } from "./surface.ts";

/** Resolves an authored tag without attributing ambiguous simple selectors to a part. */
function authoredModifier(
  tag: AuthoredRecordTag,
  info: RecordInfo,
  index: CssDocIndex,
): CssModifier | undefined {
  const selector = headerArgumentWithoutMetadata(tag);
  const qualified = parsePartModifierArg(selector);
  if (qualified) {
    const found = resolvePartModifierSubject(info.entry.parts, qualified.owner, qualified.modifier);
    return found.status === "resolved" ? found.modifier : undefined;
  }
  const target = selectorKey(
    [".", "[", "#", ":"].some((prefix) => selector.startsWith(prefix))
      ? selector
      : index.matcher.selectorFor(selector),
    "modifier",
  );
  if (target.status !== "valid") return undefined;
  const selectorFor = (name: string) => index.matcher.selectorFor(name);
  const rootMatches = modifiersMatchingSelector(info.entry.modifiers, target.key, selectorFor);
  if (rootMatches.length === 1) return rootMatches[0];
  if (rootMatches.length > 1) return undefined;
  const partMatches = modifiersMatchingSelector(
    info.entry.parts.flatMap((part) => part.modifiers ?? []),
    target.key,
    selectorFor,
  );
  return partMatches.length === 1 ? partMatches[0] : undefined;
}

/** Checks the effective annotation's privacy for one uniquely resolved modifier. */
function hasPrivateDescription(
  info: RecordInfo,
  modifier: CssModifier,
  index: CssDocIndex,
): boolean {
  const tag = info.authoredDocTags?.findLast(
    (item) =>
      item.canonicalName === "modifier" &&
      item.known &&
      item.enabled &&
      authoredModifier(item, info, index) === modifier,
  );
  return hasPrivateSurfaceProse(tag);
}

/** Returns the modifier selector, qualified by its owner when the convention requires it. */
export function partModifierSubject(
  part: CssPart,
  modifier: CssModifier,
  index: CssDocIndex,
): string {
  const selector = modifier.selector ?? index.matcher.selectorFor(modifier.name);
  return index.matcher.convention.structure === "suffix"
    ? selector
    : `${part.selector ?? classSelector(part.name)}${selector}`;
}

/** Whether a documented root modifier covers this same modifier on a child part. */
function hasDocumentedRootModifier(
  info: RecordInfo,
  modifier: CssModifier,
  index: CssDocIndex,
): boolean {
  const used = modifier.selector ? splitModifierArg(modifier.selector).name : modifier.name;
  return info.entry.modifiers.some((candidate) => {
    if (!candidate.description?.trim()) return false;
    const name = candidate.selector ? splitModifierArg(candidate.selector).name : candidate.name;
    return index.matcher.matchesModifier(name, used);
  });
}

/** Reports bare modifier subjects that match more than one part surface. */
function ambiguousBareModifierDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  return (info.authoredDocTags ?? []).flatMap((tag) => {
    if (tag.canonicalName !== "modifier" || !tag.known) return [];
    const selector = headerArgumentWithoutMetadata(tag);
    if (!selector || parsePartModifierArg(selector)) return [];
    const target = selectorKey(
      [".", "[", "#", ":"].some((prefix) => selector.startsWith(prefix))
        ? selector
        : index.matcher.selectorFor(selector),
      "modifier",
    );
    if (target.status !== "valid") return [];
    const matches = info.entry.parts.flatMap((part) =>
      (part.modifiers ?? []).flatMap((modifier) => {
        const key = selectorKey(
          modifier.selector ?? index.matcher.selectorFor(modifier.name),
          "modifier",
        );
        return key.status === "valid" && key.key === target.key ? [{ part, modifier }] : [];
      }),
    );
    if (matches.length < 2) return [];
    const suggestions = [
      ...new Set(matches.map(({ part, modifier }) => `${part.name}.${modifier.name}`)),
    ].join(" or ");
    return [
      warn({
        aspect: "modifier",
        rule: "ambiguous-surface",
        tag: "modifier",
        message: `Bare modifier "${selector}" matches multiple part surfaces; use ${suggestions}.`,
        record: info.entry.name,
        span: tag.span ?? info.span,
      }),
    ];
  });
}

/** Reports undocumented part modifiers using owner-aware source spans. */
export function undocumentedPartModifierDiagnostics(
  info: RecordInfo,
  index: CssDocIndex,
): Diagnostic[] {
  const ambiguous = ambiguousBareModifierDiagnostics(info, index);
  const surfaces = info.entry.parts
    .flatMap((part: CssPart) =>
      (part.modifiers ?? []).map((modifier) => ({
        part,
        modifier,
        selector: partModifierSubject(part, modifier, index),
      })),
    )
    .filter(
      ({ part, modifier }) =>
        !hasDocumentedRootModifier(info, modifier, index) &&
        !documentedModifierFamily(modifier, part.modifiers ?? [], (family, member) =>
          index.matcher.matchesModifier(family, member),
        ),
    );
  return [
    ...ambiguous,
    ...undocumentedPartSurfaces(info, "modifier", surfaces, ({ modifier }) =>
      hasPrivateDescription(info, modifier, index),
    ),
  ];
}
