import { assertCustomBlockContracts, isPortableSourceKey, type CssDocEntry } from "@cssdoc/core";

import { indexFromEntries, type CssDocIndex } from "./index-model.ts";
import { resolveMembershipEntries } from "./membership.ts";
import { resolveEntryProseLinks } from "./prose-projection.ts";
import {
  entriesForProject,
  projectPublicModel,
  type PublicModelOptions,
  type ResolvedProject,
} from "./public-model.ts";

/**
 * Project a closed model snapshot for a renderer, retaining private content only when requested.
 *
 * @param entries - Original records, including private reference targets.
 * @param options - Rendering and privacy options; absent lookups use the complete snapshot,
 * grouped by portable source keys when available.
 * @returns Projected records, retaining private content when requested.
 * @throws If custom block contracts are inconsistent, inline tags lack an active configuration,
 * or prose interpretations conflict.
 */
export function projectPublicSnapshot(
  entries: readonly CssDocEntry[],
  options: Partial<PublicModelOptions> & { includePrivate?: boolean } = {},
): readonly CssDocEntry[] {
  const resolved = resolveSnapshotMembership(entries, options.lookupFor);
  if (options.includePrivate) {
    assertCustomBlockContracts(resolved);
    return resolved;
  }
  const lookupFor = options.lookupFor ?? snapshotLookup(resolved);
  return projectPublicModel(resolved, { ...options, lookupFor });
}

/** Reconciles entries without overwriting project-resolved outcomes. */
function resolveSnapshotMembership(
  entries: readonly CssDocEntry[],
  lookupFor?: PublicModelOptions["lookupFor"],
): readonly CssDocEntry[] {
  const selectLookup = lookupFor ?? snapshotLookup(entries);
  const graphs: Array<{
    lookup: ReturnType<PublicModelOptions["lookupFor"]>;
    entries: Map<CssDocEntry, CssDocEntry>;
  }> = [];
  const resolved = entries.map((entry) => {
    if (entry.membership !== undefined) return entry;
    const lookup = selectLookup({ entry, path: "membership" });
    let graph = graphs.find(
      (item) =>
        item.lookup.workspace === lookup.workspace && item.lookup.providers === lookup.providers,
    );
    if (!graph) {
      graph = {
        lookup,
        entries: new Map(
          [...resolveMembershipEntries(lookup)].map(([record, resolvedEntry]) => [
            record.entry,
            resolvedEntry.membership === undefined ? record.entry : resolvedEntry,
          ]),
        ),
      };
      graphs.push(graph);
    }
    return graph.entries.get(entry) ?? entry;
  });
  return resolved.every((entry, index) => entry === entries[index]) ? entries : resolved;
}

/** Build the fallback lookup for a caller-declared closed snapshot.
 *
 * Keep private records in the lookup so projection can redact their identities rather than
 * misclassifying them as missing. Portable source keys partition sources; absent keys do not
 * become guessed absolute paths. Inherited provider prose cannot use this local fallback and
 * remains unavailable until a caller supplies its original lookup context. */
function snapshotLookup(entries: readonly CssDocEntry[]): PublicModelOptions["lookupFor"] {
  const grouped = new Map<string | undefined, CssDocEntry[]>();
  for (const entry of entries) {
    const file = entry.source?.file;
    const key = isPortableSourceKey(file) ? file : undefined;
    const group = grouped.get(key) ?? [];
    group.push(entry);
    grouped.set(key, group);
  }
  const sources = [...grouped].map(([sourceKey, group]) => ({
    index: indexFromEntries(group),
    ...(sourceKey === undefined ? {} : { sourceKey }),
  }));
  const workspace = { complete: true, sources };
  const unavailable = { complete: false, sources: [] };
  return (context) => ({ workspace: context.inheritedFromProvider ? unavailable : workspace });
}

/**
 * Attach authoring link resolutions to records that don't already have them.
 *
 * This retains private content and is not a public projection.
 */
export function resolveSnapshotProseLinks(
  entries: readonly CssDocEntry[],
  options: Pick<Partial<PublicModelOptions>, "lookupFor" | "configuration"> = {},
): readonly CssDocEntry[] {
  if (entries.every((entry) => hasResolvedProseLinks(entry))) return entries;
  const lookupFor = options.lookupFor ?? snapshotLookup(entries);
  return entries.map((entry) =>
    hasResolvedProseLinks(entry)
      ? entry
      : resolveEntryProseLinks(entry, lookupFor, options.configuration).entry,
  );
}

/**
 * Prepare a model snapshot for rendering in the requested public or author view.
 *
 * @param entries - Original records, including private reference targets.
 * @param options - Rendering and privacy options.
 * @returns Projected public records or author records with prose links resolved.
 * @throws If custom block contracts are inconsistent, inline tags lack an active configuration,
 * or prose interpretations conflict.
 */
export function projectRenderSnapshot(
  entries: readonly CssDocEntry[],
  options: Partial<PublicModelOptions> & { includePrivate?: boolean } = {},
): readonly CssDocEntry[] {
  if (!options.includePrivate) return projectPublicSnapshot(entries, options);
  const resolved = resolveSnapshotMembership(entries, options.lookupFor);
  assertCustomBlockContracts(resolved);
  return resolveSnapshotProseLinks(resolved, options);
}

/** Checks whether every source-preserved prose body has a resolution result. */
function hasResolvedProseLinks(entry: CssDocEntry): boolean {
  return (
    (entry.prose ?? []).every((body) => body.links !== undefined) &&
    entry.examples.every((example) => !example.prose || example.prose.links !== undefined)
  );
}

/**
 * Project a single index or resolved multi-source project for an output adapter.
 *
 * @param input - Authoring index or project.
 * @returns Public entries in their original lookup context.
 */
export function projectPublicInput(input: CssDocIndex | ResolvedProject): readonly CssDocEntry[] {
  if ("workspace" in input) {
    return projectPublicSnapshot(entriesForProject(input), {
      lookupFor: input.lookupFor,
      configuration: input.configuration,
    });
  }
  return projectPublicSnapshot(input.entries);
}
