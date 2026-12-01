import versions from "./versions.json" with { type: "json" };

/** Shared fields inferred from the release registry without loading release tooling in the browser. */
type DocsVersion = (typeof versions.versions)[keyof typeof versions.versions];

/** Release-managed documentation lines, exact versions, and playground runtimes. */
export const docsVersions: {
  latest: string;
  next?: string;
  versions: Record<string, DocsVersion>;
} = versions;
