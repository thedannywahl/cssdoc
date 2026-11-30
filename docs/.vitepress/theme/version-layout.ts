/** Layout names available for versioned documentation pages. */
export type VersionLayoutName =
  | "page-next"
  | "doc-next"
  | "home-next"
  | "page-archive"
  | "doc-archive"
  | "home-archive";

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
    case "page-archive":
      return "page-archive";
    case "doc-archive":
      return "doc-archive";
    case "home-archive":
      return "home-archive";
    default:
      break;
  }
  const isArchive = path.startsWith("/0.20/");
  const isNext = path.startsWith("/1.0.0/");
  if (!isArchive && !isNext) return undefined;
  const isHome = relativePath === "index.md" || VERSION_ROOT.test(path);
  const isPage = frontmatterLayoutMode === "page";
  if (isArchive) {
    if (isHome) return "home-archive";
    return isPage ? "page-archive" : "doc-archive";
  }
  if (isHome) return "home-next";
  return isPage ? "page-next" : "doc-next";
}
