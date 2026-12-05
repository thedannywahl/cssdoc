import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import { splitRoute } from "@viteplus/versions/fallback";

/** Selects banner behavior from the version registry, independently of display labels. */
export function versionBannerKind(
  relativePath: string,
  versioning: VersioningPluginInterface,
  nextVersion: string | undefined,
  previewBannerEnabled = false,
): "next" | "archive" | "current-preview" | "current" {
  const { version, page } = splitRoute(relativePath, versioning);
  if (version && version !== versioning.latestVersion) {
    return version === nextVersion ? "next" : "archive";
  }
  if (page === "" && previewBannerEnabled && nextVersion !== undefined) return "current-preview";
  return "current";
}
