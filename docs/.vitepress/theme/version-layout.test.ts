import { expect, test } from "vite-plus/test";

import { versionLayoutName } from "./version-layout.ts";

test("selects next and archive layouts from routes", () => {
  expect(versionLayoutName("/1.0.0/guide", "guide/index.md", undefined, undefined)).toBe(
    "doc-next",
  );
  expect(versionLayoutName("/0.20/guide", "guide/index.md", undefined, undefined)).toBe(
    "doc-archive",
  );
  expect(versionLayoutName("/1.0.0/", "index.md", undefined, undefined)).toBe("home-next");
  expect(versionLayoutName("/0.20/", "index.md", undefined, undefined)).toBe("home-archive");
});

test("honors explicit page layouts", () => {
  expect(versionLayoutName("/1.0.0/about", "about.md", "page-next", "page")).toBe("page-next");
  expect(versionLayoutName("/0.20/about", "about.md", "page-archive", "page")).toBe("page-archive");
});
