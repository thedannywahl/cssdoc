import { parseReference } from "@cssdoc/core";

import type { CssDocReference } from "../../core/src/reference.ts";

export function parseReferenceOrThrow(text: string): CssDocReference {
  const parsed = parseReference(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.reference;
}
