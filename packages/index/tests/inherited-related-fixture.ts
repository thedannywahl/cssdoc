import { createIndex, type ResolvedProject } from "@cssdoc/index";

export function inheritedRelatedFixture(description: string): ResolvedProject {
  const workspace = createIndex(
    `/** @component card
 * @related other - ${description}
 */ .card {}`,
    { file: "card.css" },
  );
  workspace.entries[0].related[0].inheritedFrom = { name: "base", providerId: "ui" };
  const provider = createIndex("/** @component other */ .other {}", { file: "other.css" });
  const providerScope = {
    complete: true,
    sources: [{ index: provider, sourceKey: "other.css" }],
    baseHref: "https://example.test/ui/",
  };
  const lookup = {
    workspace: { complete: true, sources: [{ index: workspace, sourceKey: "card.css" }] },
    providers: new Map([["ui", providerScope]]),
  };
  return {
    ...lookup,
    messages: [],
    lookupFor: ({ inheritedFromProvider }) =>
      inheritedFromProvider ? { workspace: providerScope } : lookup,
  };
}
