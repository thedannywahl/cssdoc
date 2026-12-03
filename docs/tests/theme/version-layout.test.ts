import { expect, test } from "vite-plus/test";

import { versionLayoutName } from "../../.vitepress/theme/version-layout.ts";

const versioning = {
  versions: ["preview", "stable", "old"],
  latestVersion: "stable",
  labels: { preview: "Upcoming (next)", stable: "Stable", old: "Old" },
  locales: ["de"],
};

test("uses plugin labels and latest version to select preview and archive layouts", () => {
  expect(versionLayoutName("preview/guide/introduction.md", undefined, versioning)).toBe(
    "doc-next",
  );
  expect(versionLayoutName("preview/index.md", "home", versioning)).toBe("home-next");
  expect(versionLayoutName("de/preview/about.md", "page", versioning)).toBe("page-next");
  expect(versionLayoutName("old/guide/introduction.md", undefined, versioning)).toBe("doc-archive");
  expect(versionLayoutName("old/index.md", "home", versioning)).toBe("home-archive");
  expect(versionLayoutName("old/about.md", "page", versioning)).toBe("page-archive");
  expect(versionLayoutName("stable/index.md", "home", versioning)).toBeUndefined();
  expect(versionLayoutName("index.md", "home", versioning)).toBeUndefined();
  expect(
    versionLayoutName("preview/index.md", "home", { ...versioning, latestVersion: "preview" }),
  ).toBeUndefined();
});

test("honors explicit version layouts", () => {
  expect(versionLayoutName("stable/about.md", "page-next", versioning)).toBe("page-next");
  expect(versionLayoutName("stable/about.md", "doc-archive", versioning)).toBe("doc-archive");
});

test("shows the announcement only on the latest home when enabled", () => {
  expect(versionLayoutName("stable/index.md", "home", versioning, true)).toBe("home-current");
  expect(versionLayoutName("index.md", "home", versioning, true)).toBe("home-current");
  expect(versionLayoutName("stable/index.md", "home", versioning, false)).toBeUndefined();
  expect(
    versionLayoutName("stable/guide/introduction.md", undefined, versioning, true),
  ).toBeUndefined();
  expect(versionLayoutName("preview/index.md", "home", versioning, true)).toBe("home-next");
  expect(versionLayoutName("old/index.md", "home", versioning, true)).toBe("home-archive");
});
