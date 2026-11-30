/** Layout names available for versioned documentation pages. */
export type VersionLayoutName = "page-next" | "doc-next" | "home-next";

/** Matches archive or current-version route roots. */
const VERSION_ROOT = /^\/(?:[^/]+\/)?$/u;

/** Selects a version layout from frontmatter or its route and home/document kind. */
export function versionLayoutName(
  path: string,
  relativePath: string,
  frontmatterLayout: unknown,
  frontmatterLayoutMode: unknown,
): VersionLayoutName | undefined {
  switch (frontmatterLayout) {
    case "page-next":
      return "page-next";
    case "doc-next":
      return "doc-next";
    case "home-next":
      return "home-next";
    default:
      break;
  }
  const isNext = path.startsWith("/1.0.0/");
  if (!isNext) return undefined;
  const isHome = relativePath === "index.md" || VERSION_ROOT.test(path);
  const isPage = frontmatterLayoutMode === "page";
  if (isHome) return "home-next";
  return isPage ? "page-next" : "doc-next";
}
