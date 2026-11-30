import { expect, test } from "vite-plus/test";

import { versionLayoutName } from "./version-layout.ts";

test("selects next layouts from routes and leaves latest routes without a version layout", () => {
  expect(versionLayoutName("/1.0.0/guide", "guide/index.md", undefined, undefined)).toBe(
    "doc-next",
  );
  expect(versionLayoutName("/0.20/guide", "guide/index.md", undefined, undefined)).toBeUndefined();
  expect(versionLayoutName("/1.0.0/", "index.md", undefined, undefined)).toBe("home-next");
  expect(versionLayoutName("/0.20/", "index.md", undefined, undefined)).toBeUndefined();
});

test("honors explicit next-page layouts", () => {
  expect(versionLayoutName("/1.0.0/about", "about.md", "page-next", "page")).toBe("page-next");
});
