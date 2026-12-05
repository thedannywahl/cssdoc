import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import { memberKey, type CssDocIndex, type Location } from "@cssdoc/index";
import { PAREN_CLOSE_CHAR, PAREN_OPEN_CHAR } from "@cssdoc/regex";

import type { Completion, Hover } from "../types.ts";
import { codeSpan } from "./hover-format.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  editorViewEntry,
  hoverDescription,
  referencesForEntry,
  type HoverReferenceContext,
} from "./record-hover.ts";

/** Providers for documented CSS functions. */
export const func = {
  /** Suggest documented custom functions from the index. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.records.flatMap(({ entry: original }) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry) return [];
      const ownerReferences = referencesForEntry(references, original);
      return entry.functions.map((fn) => ({
        label: fn.name,
        kind: "function" as const,
        detail: fn.result
          ? `${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR} → ${fn.result}`
          : `${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR}`,
        documentation: fn.description
          ? sanitizeMarkdownLinks(hoverDescription(entry, fn.description, ownerReferences))
          : undefined,
      }));
    });
  },

  /** Render the first matching function's signature and description. */
  hover(
    name: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const owner = index.records.find((info) => info.entry.functions.some((fn) => fn.name === name));
    const entry = owner && editorViewEntry(owner.entry, index, references);
    const fn = entry?.functions.find((item) => item.name === name);
    if (!fn || !entry) return undefined;
    const ownerReferences = referencesForEntry(references, owner.entry);
    const sig = `${codeSpan(`${fn.name}${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR}`)}${fn.result ? ` → ${codeSpan(fn.result)}` : ""}`;
    return {
      contents: sanitizeMarkdownLinks(
        fn.description
          ? `${sig}\n\n${hoverDescription(entry, fn.description, ownerReferences)}`
          : sig,
      ),
    };
  },

  /** Find the first matching custom function's source location, when indexed. */
  definition(name: string, index: CssDocIndex): Location | undefined {
    const match = index.allFunctions().find(({ fn }) => fn.name === name);
    return match ? index.location(match.record, memberKey("function", name)) : undefined;
  },
};
