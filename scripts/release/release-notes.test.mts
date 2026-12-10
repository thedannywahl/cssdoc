import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import githubChangelog from "@changesets/changelog-github";
import { expect, test, vi } from "vite-plus/test";

import {
  readRootReleaseNotes,
  renderReleaseNotes,
  writeRootReleaseNotes,
} from "./release-notes.mts";

vi.mock(import("@changesets/changelog-github"), async (original) => {
  const module = await original();
  return {
    ...module,
    default: {
      ...module.default,
      getReleaseLine: vi.fn<typeof githubChangelog.getReleaseLine>(
        (changeset: Parameters<typeof githubChangelog.getReleaseLine>[0]) =>
          Promise.resolve(
            `\n\n- ${changeset.summary} [#71](https://github.com/thedannywahl/cssdoc/pull/71)\n`,
          ),
      ),
    },
  };
});

type ReleasePlan = Parameters<typeof renderReleaseNotes>[0];
type PlannedChangeset = ReleasePlan["changesets"][number];
type PlannedPatch = Extract<ReleasePlan["releases"][number], { type: "patch" }>;
function patchRelease(name: string): PlannedPatch {
  return {
    name,
    type: "patch",
    changesets: [],
    oldVersion: "1.0.0",
    newVersion: "1.0.1",
  };
}

test("groups authored notes once by their highest public bump and preserves migration prose", async () => {
  const note = (
    id: string,
    summary: string,
    releases: PlannedChangeset["releases"],
  ): PlannedChangeset => ({ id, summary, releases });
  const major = note("breaking", "Change grammar.\n  Migration: update tags.", [
    { name: "@cssdoc/core", type: "major" },
    { name: "@cssdoc/html", type: "patch" },
  ]);
  const plan: ReleasePlan = {
    preState: undefined,
    releases: ["@cssdoc/core", "@cssdoc/html"].map((name) => patchRelease(name)),
    changesets: [
      note("fix", "Fix parser behavior.", [{ name: "@cssdoc/core", type: "patch" }]),
      major,
      note("feature", "Add tags.", [{ name: "@cssdoc/html", type: "minor" }]),
      major,
      note("private", "Private tooling.", [{ name: "@cssdoc/docs", type: "major" }]),
    ],
  };
  const summary = await renderReleaseNotes(plan);

  expect(summary.indexOf("### Breaking changes")).toBeLessThan(summary.indexOf("### Features"));
  expect(summary.indexOf("### Features")).toBeLessThan(summary.indexOf("### Fixes"));
  expect(summary.split("Change grammar.")).toHaveLength(2);
  expect(summary).toContain("Migration: update tags.");
  expect(summary).toContain("[#71](https://github.com/thedannywahl/cssdoc/pull/71)");
  expect(summary).not.toContain("Private tooling");
  expect(githubChangelog.getReleaseLine).toHaveBeenCalledWith(major, "major", {
    repo: "thedannywahl/cssdoc",
    disableThanks: true,
  });
});

test("keeps the changelog preamble outside the new release summary", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-preamble-"));
  try {
    const path = join(root, "CHANGELOG.md");
    const history = "## v1.0.0-beta.2\n\nOld notes.\n";
    writeFileSync(path, `# Changelog\n\nGenerated from Changesets.\n\n${history}`);
    writeRootReleaseNotes(root, "1.0.0-rc.1", "### Fixes\n\n- Fix grammar.");

    expect(readFileSync(path, "utf8")).toBe(
      `# Changelog\n\nGenerated from Changesets.\n\n## v1.0.0-rc.1\n\n### Fixes\n\n- Fix grammar.\n\n${history}`,
    );
    expect(readRootReleaseNotes(root, "1.0.0-rc.1")).toBe("### Fixes\n\n- Fix grammar.\n");
    expect(readRootReleaseNotes(root, "1.0.0-beta.2")).toBe("Old notes.\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test.each([
  ["## v1.0.0-rc.10\n\nOther release.\n", "Missing or duplicate"],
  ["## v1.0.0-rc.1\n\nOne.\n## v1.0.0-rc.1\n\nTwo.\n", "Missing or duplicate"],
  ["## v1.0.0-rc.1\n\n## v1.0.0-beta.2\n\nOld notes.\n", "Empty"],
])("rejects missing, duplicate, or empty exact-version summaries: %j", (contents, message) => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-summary-"));
  try {
    writeFileSync(join(root, "CHANGELOG.md"), contents);

    expect(() => readRootReleaseNotes(root, "1.0.0-rc.1")).toThrow(message);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refuses a root summary without public release notes", async () => {
  await expect(
    renderReleaseNotes({ preState: undefined, releases: [], changesets: [] }),
  ).rejects.toThrow("No public Changesets");
});

test("preserves unheaded history without including it in the new authored summary", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-unheaded-history-"));
  try {
    const path = join(root, "CHANGELOG.md");
    writeFileSync(path, "# Changelog\n\nUnheaded historical notes.\n");
    writeRootReleaseNotes(root, "1.0.0-rc.1", "- New authored note.");

    expect(readFileSync(path, "utf8")).toBe(
      "# Changelog\n\nUnheaded historical notes.\n\n## v1.0.0-rc.1\n\n- New authored note.\n\n",
    );
    expect(readRootReleaseNotes(root, "1.0.0-rc.1")).toBe("- New authored note.\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("renders notes concurrently while retaining authored order", async () => {
  const first = Promise.withResolvers<string>();
  const second = Promise.withResolvers<string>();
  vi.mocked(githubChangelog.getReleaseLine)
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const plan: ReleasePlan = {
    preState: undefined,
    releases: [patchRelease("@cssdoc/core")],
    changesets: ["first", "second"].map((id) => ({
      id,
      summary: id,
      releases: [{ name: "@cssdoc/core", type: "patch" }],
    })),
  };
  const pending = renderReleaseNotes(plan);

  expect(
    vi
      .mocked(githubChangelog.getReleaseLine)
      .mock.calls.slice(-2)
      .map(([note]) => note.id),
  ).toEqual(["first", "second"]);

  second.resolve("- Second change.");
  first.resolve("- First change.");
  const result = await pending;

  expect(result.indexOf("First change.")).toBeLessThan(result.indexOf("Second change."));
});

test.each(["", "## Older release\n\nPreserve this history.\n"])(
  "creates root notes while preserving nonstandard or absent history: %j",
  (history) => {
    const root = mkdtempSync(join(tmpdir(), "cssdoc-initial-release-notes-"));
    try {
      const path = join(root, "CHANGELOG.md");
      if (history) writeFileSync(path, history);
      writeRootReleaseNotes(root, "1.0.0-rc.1", "### Fixes\n\n- Fix grammar.");

      expect(readFileSync(path, "utf8")).toBe(
        `# Changelog\n\n## v1.0.0-rc.1\n\n### Fixes\n\n- Fix grammar.\n\n${history}`,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);

test("prepends a release without losing historical sections and refuses to overwrite it", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-notes-"));
  try {
    const path = join(root, "CHANGELOG.md");
    const history = "## v1.0.0-beta.2\n\nPublished beta notes.\n";
    writeFileSync(path, `# Changelog\n\n${history}`);
    writeRootReleaseNotes(root, "1.0.0-rc.1", "### Fixes\n\n- Fix grammar.");
    const result = readFileSync(path, "utf8");

    expect(result).toContain("## v1.0.0-rc.1\n\n### Fixes");
    expect(result.endsWith(history)).toBe(true);
    expect(() => writeRootReleaseNotes(root, "1.0.0-rc.1", "Changed")).toThrow("already contain");
    expect(readFileSync(path, "utf8")).toBe(result);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
