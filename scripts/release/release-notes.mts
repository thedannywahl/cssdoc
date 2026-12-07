import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import githubChangelog from "@changesets/changelog-github";
import type { getReleasePlan } from "@changesets/get-release-plan";

/** Native Changesets plan, including authored notes before consumption. */
type ReleasePlan = Awaited<ReturnType<typeof getReleasePlan>>;
/** Highest authored bump selects each note's single root/GitHub section. */
const sections = [
  ["major", "Breaking changes"],
  ["minor", "Features"],
  ["patch", "Fixes"],
] as const;

/** Render authored notes once, not the fixed group's repeated dependency boilerplate. */
export async function renderReleaseNotes(plan: ReleasePlan): Promise<string> {
  const publicNames = new Set(
    plan.releases.filter((release) => release.type !== "none").map((release) => release.name),
  );
  const groups = new Map<string, Set<string>>();
  const rendered = await Promise.all(
    plan.changesets.map(async (changeset) => {
      const section = sections.find(([bump]) =>
        changeset.releases.some(
          (release) => publicNames.has(release.name) && release.type === bump,
        ),
      );
      if (!section) return undefined;
      const line = await githubChangelog.getReleaseLine(changeset, section[0], {
        repo: "thedannywahl/cssdoc",
        disableThanks: true,
      });
      return { bump: section[0], line: line.trim() };
    }),
  );
  for (const entry of rendered) {
    if (!entry) continue;
    const entries = groups.get(entry.bump) ?? new Set<string>();
    entries.add(entry.line);
    groups.set(entry.bump, entries);
  }
  if (groups.size === 0) throw new Error("No public Changesets to summarize.");
  return sections
    .flatMap(([bump, title]) => {
      const entries = groups.get(bump);
      return entries ? [`### ${title}\n\n${[...entries].join("\n\n")}`] : [];
    })
    .join("\n\n");
}

/** Prepend the prepared summary while preserving every historical release section. */
export function writeRootReleaseNotes(root: string, version: string, summary: string): void {
  const path = join(root, "CHANGELOG.md");
  const previous = existsSync(path) ? readFileSync(path, "utf8") : "";
  const heading = `## v${version}`;
  if (previous.split("\n").includes(heading)) {
    throw new Error(`Release notes already contain ${version}.`);
  }
  const contents = previous.startsWith("# Changelog\n")
    ? previous.slice("# Changelog\n".length).trimStart()
    : previous;
  const lines = contents.split("\n");
  const firstRelease = lines.findIndex((line) => line.startsWith("## "));
  const preamble =
    firstRelease === -1 ? contents.trim() : lines.slice(0, firstRelease).join("\n").trim();
  const history = firstRelease === -1 ? "" : lines.slice(firstRelease).join("\n");
  writeFileSync(
    path,
    `# Changelog\n\n${preamble ? `${preamble}\n\n` : ""}${heading}\n\n${summary}\n\n${history}`,
  );
}

/** Read only the prepared version's summary, not unrelated history or introductory prose. */
export function readRootReleaseNotes(root: string, version: string): string {
  const lines = readFileSync(join(root, "CHANGELOG.md"), "utf8").split("\n");
  const heading = `## v${version}`;
  const start = lines.indexOf(heading);
  if (start === -1 || start !== lines.lastIndexOf(heading)) {
    throw new Error(`Missing or duplicate release notes for ${version}.`);
  }
  const next = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  const summary = lines
    .slice(start + 1, next === -1 ? undefined : next)
    .join("\n")
    .trim();
  if (!summary) throw new Error(`Empty release notes for ${version}.`);
  return `${summary}\n`;
}
