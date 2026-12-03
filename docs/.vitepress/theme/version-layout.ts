import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import { splitRoute } from "@viteplus/versions/fallback";

/** Selects banner behavior from the version registry, independently of display labels. */
export function versionBannerKind(
  relativePath: string,
  frontmatterLayout: unknown,
  versioning: VersioningPluginInterface,
  nextVersion: string | undefined,
  currentHomeBannerEnabled = false,
): "next" | "archive" | "current-home" | "current" {
  const { version, page } = splitRoute(relativePath, versioning);
  if (version && version !== versioning.latestVersion) {
    return version === nextVersion ? "next" : "archive";
  }
  if (currentHomeBannerEnabled && page === "" && frontmatterLayout === "home") {
    return "current-home";
  }
  return "current";
}
