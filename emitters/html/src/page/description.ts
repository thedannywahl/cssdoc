import type { CssDocEntry } from "@cssdoc/core";
import { linkedProseBody, type ReferenceRenderContext } from "@cssdoc/index";

import { renderLinkedProse, renderProse } from "../prose.ts";

/** Renders optional prose as HTML. */
export const prose = (text: string | undefined): string => (text ? renderProse(text, true) : "");

/** Renders a duplicated model field when its source bodies agree on links. */
export function linkedDescription(
  entry: CssDocEntry,
  text: string | undefined,
  references: ReferenceRenderContext,
  origin?: CssDocEntry["inheritedFrom"] | null,
): string {
  const body = linkedProseBody(entry, text, origin);
  return body ? renderLinkedProse(body, true, references) : prose(text);
}
