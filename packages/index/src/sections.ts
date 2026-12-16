/** Reorderable sections shared by documentation emitters. */
export type SectionKey =
  | "examples"
  | "usage"
  | "annotations"
  | "customBlocks"
  | "modifiers"
  | "parts"
  | "shadowParts"
  | "pseudoElements"
  | "states"
  | "slots"
  | "structure"
  | "subcomponents"
  | "cssProperties"
  | "functions"
  | "animations"
  | "layers"
  | "conditions"
  | "scopes"
  | "tokensConsumed"
  | "remarks"
  | `remarks:${string}`
  | "compat"
  | "accessibility"
  | "related"
  | "see";

/** Default section order, including the built-in remark kinds. */
export const DEFAULT_SECTION_ORDER: readonly SectionKey[] = [
  "examples",
  "usage",
  "annotations",
  "customBlocks",
  "modifiers",
  "parts",
  "shadowParts",
  "pseudoElements",
  "states",
  "slots",
  "structure",
  "subcomponents",
  "cssProperties",
  "functions",
  "animations",
  "layers",
  "conditions",
  "scopes",
  "tokensConsumed",
  "remarks",
  "remarks:compat",
  "remarks:a11y",
  "remarks:see",
  "remarks:todo",
  "remarks:deprecation",
  "remarks:alias",
  "related",
];

/** Resolves legacy aliases for built-in remark kinds. */
export function canonicalSectionKey(key: SectionKey): SectionKey {
  switch (key) {
    case "usage":
      return "remarks:usage";
    case "compat":
      return "remarks:compat";
    case "accessibility":
      return "remarks:a11y";
    case "see":
      return "remarks:see";
    default:
      return key;
  }
}

/** Returns the default order with dynamic remark kinds before related records. */
export function defaultSectionOrder(dynamic: ReadonlyArray<`remarks:${string}`>): SectionKey[] {
  const builtins = new Set(DEFAULT_SECTION_ORDER.map((key) => canonicalSectionKey(key)));
  return [
    ...DEFAULT_SECTION_ORDER.filter((key) => key !== "related"),
    ...dynamic.filter((key) => !builtins.has(key)),
    "related",
  ];
}

/** Returns the display heading for an authored remark kind. */
export function remarkSectionTitle(kind: string | undefined): string {
  if (!kind) return "Remarks";
  const titles: Readonly<Record<string, string>> = {
    usage: "Usage",
    compat: "Browser support",
    a11y: "Accessibility",
    see: "See also",
    todo: "To-do",
    deprecation: "Deprecation",
    alias: "Alias",
  };
  return (
    titles[kind] ??
    kind
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}
