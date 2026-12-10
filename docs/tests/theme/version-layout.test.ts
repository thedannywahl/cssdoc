import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { themeConfig } from "../../.vitepress/config/theme.ts";
import { versionBannerKind } from "../../.vitepress/theme/version-layout.ts";
import { docsAuthoringSource } from "../../.vitepress/versions/authoring-source.ts";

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

test("the preview banner targets a page in the reusable authoring sources", () => {
  const rule = themeConfig.banner.rules.find((candidate) => candidate.id === "current-preview");

  expect(rule?.enabled).not.toBe(false);

  const href = rule?.link?.href ?? "";

  expect(href.startsWith("/next/")).toBe(true);

  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const source = docsAuthoringSource(root);
  const page = new URL(`../../${source}/${href.slice("/next/".length)}.md`, import.meta.url);

  expect(existsSync(page)).toBe(true);
});
