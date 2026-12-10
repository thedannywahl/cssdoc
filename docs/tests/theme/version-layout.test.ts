import { expect, test } from "vite-plus/test";

import { themeConfig } from "../../.vitepress/config/theme.ts";
import { versionBannerKind } from "../../.vitepress/theme/version-layout.ts";

const versioning = {
  versions: ["preview", "stable", "old"],
  latestVersion: "stable",
  labels: { preview: "Upcoming", stable: "Stable", old: "Old (next)" },
  locales: ["de"],
};

test("uses the registry's preview identity rather than version labels", () => {
  expect(versionBannerKind("preview/guide/introduction.md", versioning, "preview")).toBe("next");
  expect(versionBannerKind("de/preview/about.md", versioning, "preview")).toBe("next");
  expect(versionBannerKind("old/index.md", versioning, "preview")).toBe("archive");
  expect(versionBannerKind("preview/index.md", versioning, undefined)).toBe("archive");
  expect(versionBannerKind("stable/index.md", versioning, "preview")).toBe("current");
  expect(versionBannerKind("index.md", versioning, "preview")).toBe("current");
});

test("announces the preview only on current home pages", () => {
  expect(versionBannerKind("stable/index.md", versioning, "preview", true)).toBe("current-preview");
  expect(versionBannerKind("index.md", versioning, "preview", true)).toBe("current-preview");
  expect(versionBannerKind("de/stable/index.md", versioning, "preview", true)).toBe(
    "current-preview",
  );
  expect(versionBannerKind("stable/guide/introduction.md", versioning, "preview", true)).toBe(
    "current",
  );
  expect(versionBannerKind("guide/index.md", versioning, "preview", true)).toBe("current");
  expect(versionBannerKind("stable/guide/introduction.md", versioning, undefined, true)).toBe(
    "current",
  );
  expect(versionBannerKind("preview/index.md", versioning, "preview", true)).toBe("next");
  expect(versionBannerKind("old/index.md", versioning, "preview", true)).toBe("archive");
});

test.each(["stable/index.md", "index.md", "de/stable/index.md"])(
  "released homepage %s stays banner-free even when another preview exists",
  (path) => {
    const enabled = themeConfig.banner.rules.some(
      (rule) => rule.id === "current-preview" && rule.enabled !== false,
    );

    expect(versionBannerKind(path, versioning, "preview", enabled)).toBe("current");
  },
);
