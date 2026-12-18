import type { CssDocSyntaxKind } from "./configuration.ts";
import type { CssDocCustomBlockContract } from "./custom-block-contract.ts";
import type { ParsedCustomBlockOccurrence } from "./custom-block-occurrence.ts";
import type { CustomBlockValue } from "./custom-block-value.ts";
import type { ParsedDoc } from "./grammar/model.ts";

/** UTF-16 offsets relative to the beginning of a doc comment. */
export interface CssDocCustomBlockRange {
  /** Inclusive offset from the beginning of the comment. */
  start: number;
  /** Exclusive offset from the beginning of the comment. */
  end: number;
}

/** Authored content common to typed and untyped occurrences. */
interface CssDocCustomBlockOccurrenceBase {
  tagName: string;
  rawText: string;
  /** Absent when a legacy snapshot does not contain source offsets. */
  range?: CssDocCustomBlockRange;
  private: boolean;
}

/** An untyped legacy block, or a block decoded with an explicit declaration. */
export type CssDocCustomBlockOccurrence =
  | (CssDocCustomBlockOccurrenceBase & {
      state: "untyped";
      /** Unknown for legacy snapshots, which did not retain tag definitions. */
      syntaxKind?: CssDocSyntaxKind;
      /** Unknown for legacy snapshots, which did not retain alias resolution. */
      canonicalName?: string;
    })
  | (CssDocCustomBlockOccurrenceBase & {
      state: "valid" | "invalid";
      canonicalName: string;
      declaration: { identity: string; revision: number };
      rawValue: string;
      valueRange: CssDocCustomBlockRange;
      placement: "header" | "body";
      value?: CustomBlockValue;
      prose?: string;
      issues: Array<{
        reason: "metadata" | "placement" | "missing" | "syntax" | "type" | "enum" | "integer";
        range: CssDocCustomBlockRange;
      }>;
    });

/** Portable declarations and source-ordered occurrences belonging to one record. */
export interface CssDocCustomBlocks {
  /** Distinct contracts referenced by this record's typed occurrences. */
  declarations: CssDocCustomBlockContract[];
  /** Occurrences in source order, or legacy grouped order when offsets aren't available. */
  occurrences: CssDocCustomBlockOccurrence[];
}

/** Attaches both custom-block views to their owning record. */
export function customBlockFields(doc: ParsedDoc): {
  customBlocks?: Record<string, string[]>;
  customBlockData?: CssDocCustomBlocks;
} {
  const customBlockData = toCustomBlocksModel(doc.customBlockOccurrences);
  return {
    ...(doc.customBlocks.size > 0 ? { customBlocks: Object.fromEntries(doc.customBlocks) } : {}),
    ...(customBlockData ? { customBlockData } : {}),
  };
}

/** Converts parser occurrences to the portable model without inferring untyped values. */
function toCustomBlocksModel(
  occurrences: readonly ParsedCustomBlockOccurrence[],
): CssDocCustomBlocks | undefined {
  if (occurrences.length === 0) return undefined;
  const declarations = new Map<string, CssDocCustomBlockContract>();
  const result: CssDocCustomBlockOccurrence[] = [];
  for (const occurrence of occurrences) {
    const base = {
      tagName: occurrence.tagName,
      canonicalName: occurrence.canonicalName,
      rawText: occurrence.rawText,
      range: occurrence.range,
      private: occurrence.private,
    };
    if (occurrence.kind === "untyped") {
      result.push({ ...base, state: "untyped", syntaxKind: occurrence.syntaxKind });
      continue;
    }
    const contract = occurrence.declaration;
    declarations.set(`${contract.identity}@${contract.revision}`, contract);
    result.push({
      ...base,
      state: occurrence.issues.length > 0 ? "invalid" : "valid",
      declaration: { identity: contract.identity, revision: contract.revision },
      rawValue: occurrence.raw,
      valueRange: occurrence.valueRange,
      placement: occurrence.placement,
      ...(occurrence.value === undefined ? {} : { value: occurrence.value }),
      ...(occurrence.prose === undefined ? {} : { prose: occurrence.prose }),
      issues: occurrence.issues,
    });
  }
  return { declarations: [...declarations.values()], occurrences: result };
}
