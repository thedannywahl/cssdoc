import type { AuthoredRuleOptionsConfig, AuthoredStages, RawConfig } from "./config-types.ts";

/** Type-safe error check for TypeScript 6 compatibility (Error.isError is ES2026). */
export const isErrorInstance = (error: unknown): error is Error => error instanceof Error;

/** Rejects contradictory release-stage operations within one config layer. */
export function readStages(raw: RawConfig, messages: string[]): AuthoredStages | undefined {
  if (raw.stages === undefined) return undefined;
  const additions = new Set(raw.stages.add);
  const conflict = raw.stages.remove?.find((stage) => additions.has(stage));
  if (conflict !== undefined) {
    messages.push(
      `Stage ${JSON.stringify(conflict)} can't be added and removed in the same layer.`,
    );
    return undefined;
  }
  return raw.stages;
}

/** Restricts order entries to parent tags and their named remark kinds or example labels. */
const TAG_ORDER_ENTRY: RegExp = /^(?:remarks|example)(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)?$/u;

/** Validates the ordered block-tag, remark-kind, and example-label entries. */
function validateTagOrder(
  entries: readonly string[] | null | undefined,
  messages: string[],
): boolean {
  if (entries === null || entries === undefined) return true;
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!TAG_ORDER_ENTRY.test(entry)) {
      messages.push(
        `Invalid tagOrder entry ${JSON.stringify(entry)}; expected "remarks", "remarks.<kind>", "example", or "example.<label>".`,
      );
      return false;
    }
    if (seen.has(entry)) {
      messages.push(`Duplicate tagOrder entry ${JSON.stringify(entry)}.`);
      return false;
    }
    seen.add(entry);
  }
  return true;
}

/** Rejects invalid custom `@since` patterns and tag-order entries. */
export function validatedRuleOptions(
  options: AuthoredRuleOptionsConfig | null | undefined,
  messages: string[],
): AuthoredRuleOptionsConfig | null | undefined {
  if (options === null || options === undefined) return options;
  let valid = validateTagOrder(options.tagOrder, messages);
  if (options.sinceFormat === null || typeof options.sinceFormat !== "object") {
    return valid ? options : undefined;
  }
  try {
    const compiled = new RegExp(options.sinceFormat.pattern, "u");
    compiled.test("");
  } catch (error) {
    messages.push(
      `Invalid sinceFormat pattern: ${isErrorInstance(error) ? error.message : String(error)}`,
    );
    valid = false;
  }
  return valid ? options : undefined;
}
