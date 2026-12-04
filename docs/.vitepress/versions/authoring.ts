import type { parseDocsVersions } from "./version-registry.ts";

/** Documentation metadata accepted by both release tooling and the browser. */
type DocsVersions = ReturnType<typeof parseDocsVersions>;

/**
 * Add the workspace's first preview for local authoring without changing release-owned metadata.
 * An already registered preview retains its exact release and label. Production callers pass false
 * and receive the original registry; no schema snapshot or publication is implied by this overlay.
 */
export function authoringVersions(
  published: DocsVersions,
  workspaceRelease: string,
  development: boolean,
): DocsVersions {
  if (!development || published.next !== undefined) return published;
  if (Object.hasOwn(published.versions, "next")) {
    throw new Error("Cannot use the local preview key: next is already a published version.");
  }
  return {
    ...published,
    next: "next",
    versions: {
      ...published.versions,
      next: { release: workspaceRelease, label: `${workspaceRelease} (local)` },
    },
  };
}
