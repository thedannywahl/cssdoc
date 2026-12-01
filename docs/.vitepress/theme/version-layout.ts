import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import { splitRoute } from "@viteplus/versions/fallback";

/** Layout names available for versioned documentation pages. */
export type VersionLayoutName =
  | "page-next"
  | "doc-next"
  | "home-next"
  | "home-current"
  | "page-archive"
  | "doc-archive"
  | "home-archive";

/** Selects the current home layout only for an enabled announcement on the home page. */
function currentHomeLayout(
  page: string,
  frontmatterLayout: unknown,
  enabled: boolean,
): VersionLayoutName | undefined {
  return enabled && page === "" && frontmatterLayout === "home" ? "home-current" : undefined;
}

/** Selects a version layout from frontmatter or the plugin's version metadata. */
export function versionLayoutName(
  relativePath: string,
  frontmatterLayout: unknown,
  versioning: VersioningPluginInterface,
  currentHomeBannerEnabled = false,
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
  const { version, page } = splitRoute(relativePath, versioning);
  if (!version || version === versioning.latestVersion) {
    return currentHomeLayout(page, frontmatterLayout, currentHomeBannerEnabled);
  }

  const label = versioning.labels?.[version] ?? version;
  const status = label.trim().toLowerCase().endsWith("(next)") ? "next" : "archive";
  const layout = page === "" ? "home" : frontmatterLayout === "page" ? "page" : "doc";
  return `${layout}-${status}`;
}
