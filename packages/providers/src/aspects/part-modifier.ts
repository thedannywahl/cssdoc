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
  const modifiers = [
    ...info.entry.modifiers,
    ...info.entry.parts.flatMap((part) => part.modifiers ?? []),
  ];
  const matches = modifiersMatchingSelector(modifiers, target.key, (name) =>
    index.matcher.selectorFor(name),
  );
  return matches.length === 1 ? matches[0] : undefined;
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

/** Reports undocumented part modifiers using owner-aware source spans. */
export function undocumentedPartModifierDiagnostics(
  info: RecordInfo,
  index: CssDocIndex,
): Diagnostic[] {
  const surfaces = info.entry.parts.flatMap((part: CssPart) =>
    (part.modifiers ?? []).map((modifier) => ({
      part,
      modifier,
      selector: partModifierSubject(part, modifier, index),
    })),
  );
  return undocumentedPartSurfaces(info, "modifier", surfaces, ({ modifier }) =>
    hasPrivateDescription(info, modifier, index),
  );
}
