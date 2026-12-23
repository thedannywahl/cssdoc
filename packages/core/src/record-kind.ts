import type { CssRecordKind } from "./model.ts";

/** Recognizes canonical record kinds without accepting authored aliases. */
export function isCssRecordKind(kind: string): kind is CssRecordKind {
  return kind === "component" || kind === "utility" || kind === "declaration";
}
