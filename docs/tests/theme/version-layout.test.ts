import { expect, test } from "vite-plus/test";

import { versionBannerKind } from "../../.vitepress/theme/version-layout.ts";

const versioning = {
  versions: ["preview", "stable", "old"],
  latestVersion: "stable",
  labels: { preview: "Upcoming", stable: "Stable", old: "Old (next)" },
  locales: ["de"],
};

test("uses the registry's preview identity rather than version labels", () => {
  expect(versionBannerKind("preview/guide/introduction.md", undefined, versioning, "preview")).toBe(
    "next",
  );
  expect(versionBannerKind("de/preview/about.md", "page", versioning, "preview")).toBe("next");
  expect(versionBannerKind("old/index.md", "home", versioning, "preview")).toBe("archive");
  expect(versionBannerKind("preview/index.md", "home", versioning, undefined)).toBe("archive");
  expect(versionBannerKind("stable/index.md", "home", versioning, "preview")).toBe("current");
  expect(versionBannerKind("index.md", "home", versioning, "preview")).toBe("current");
});

test("shows the announcement only on the latest home when enabled", () => {
  expect(versionBannerKind("stable/index.md", "home", versioning, "preview", true)).toBe(
    "current-home",
  );
  expect(versionBannerKind("index.md", "home", versioning, "preview", true)).toBe("current-home");
  expect(
    versionBannerKind("stable/guide/introduction.md", undefined, versioning, "preview", true),
  ).toBe("current");
  expect(versionBannerKind("preview/index.md", "home", versioning, "preview", true)).toBe("next");
  expect(versionBannerKind("old/index.md", "home", versioning, "preview", true)).toBe("archive");
});
