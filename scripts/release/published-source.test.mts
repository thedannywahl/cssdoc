import { expect, test } from "vite-plus/test";

import { publishedSourceCommit } from "./published-source.mts";

test("requires a complete release and resolves its tag through the repository API", () => {
  const release = {
    tag_name: "v2.0.0-rc.1",
    draft: false,
    prerelease: true,
    published_at: "2026-12-22",
  };
  const paths: string[] = [];
  const read = (path: string): unknown => {
    paths.push(path);
    return path.includes("/releases/") ? release : { sha: "a".repeat(40) };
  };

  expect(publishedSourceCommit("2.0.0-rc.1", read)).toBe("a".repeat(40));
  expect(paths).toEqual([
    "repos/thedannywahl/cssdoc/releases/tags/v2.0.0-rc.1",
    "repos/thedannywahl/cssdoc/commits/v2.0.0-rc.1",
  ]);

  for (const invalid of [
    { ...release, tag_name: "v2.0.0-rc.2" },
    { ...release, draft: true },
    { ...release, prerelease: false },
    { ...release, published_at: null },
  ]) {
    expect(() => publishedSourceCommit("2.0.0-rc.1", () => invalid)).toThrow(
      "no complete published GitHub Release",
    );
  }

  expect(() => publishedSourceCommit("2.0.0-rc.1", () => ({}))).toThrow("tag_name");
});
