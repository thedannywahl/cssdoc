import { mkdtempDisposableSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { publishedSourceCommit, writePublishedSourceProof } from "./published-source.mts";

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

test("writes proof only for complete matching publication identity", () => {
  using dir = mkdtempDisposableSync(join(tmpdir(), "cssdoc-published-proof-"));
  const output = join(dir.path, "output");
  const version = "2.0.0-rc.1";
  const commit = "a".repeat(40);
  const read = (path: string): unknown =>
    path.includes("/releases/")
      ? { tag_name: `v${version}`, draft: false, prerelease: true, published_at: "2026-12-22" }
      : { sha: commit };

  for (const fields of [
    [undefined, commit, output],
    [version, undefined, output],
    [version, commit, undefined],
  ] as const) {
    expect(() => writePublishedSourceProof(fields[0], fields[1], fields[2], read)).toThrow(
      "Incomplete published-source identity",
    );
  }

  expect(() => writePublishedSourceProof(version, "b".repeat(40), output, read)).toThrow(
    "doesn't match the published GitHub release",
  );

  writePublishedSourceProof(version, commit, output, read);

  expect(readFileSync(output, "utf8")).toBe(`version=${version}\ncommit=${commit}\n`);
});
