import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempDisposableSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { type } from "arktype";

import { readWorkspaceLock, releaseImpact, ReleaseManifest } from "./release-impact.mts";
import type { ReleasePackage } from "./release-impact.mts";

/** Installed CLI, not a registry download or a binary supplied by the candidate. */
const cli = join(
  createRequire(import.meta.url).resolve("@changesets/cli/package.json"),
  "../bin.js",
);
/** Machine-readable Changesets status; only newly introduced nonempty notes count. */
const ChangesetStatus = type({
  changesets: [
    {
      id: "string",
      summary: "string",
      releases: [{ name: "string", type: "'major' | 'minor' | 'patch' | 'none'" }, "[]"],
    },
    "[]",
  ],
});
/** A source's release version must be safe to use as a tag. */
const WorkspaceVersion = type({ version: "string.semver" });

/** Run Git without shell interpolation; failures abort validation. */
function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** Load workspace manifests from a commit, including deleted packages in the base. */
function packagesAt(root: string, ref: string): ReleasePackage[] {
  const roots = new Set(["packages", "emitters", "generators", "plugins", "servers", "syntaxes"]);
  const files = git(root, "ls-tree", "-r", "--name-only", "-z", ref).split("\0");
  return files
    .filter((file) => {
      const parts = file.split("/");
      return (
        roots.has(parts[0]) &&
        parts.at(-1) === "package.json" &&
        parts.length === (parts[0] === "syntaxes" ? 4 : 3)
      );
    })
    .map((file) => ({
      path: file.slice(0, -"/package.json".length),
      manifest: ReleaseManifest.assert(JSON.parse(git(root, "show", `${ref}:${file}`))),
    }));
}

/** Only newly added, top-level notes can cover unpublished changes. */
function addedChangesets(root: string, base: string): Set<string> {
  const prefix = ".changeset/";
  return new Set(
    git(
      root,
      "diff",
      "--no-renames",
      "--diff-filter=A",
      "--name-only",
      "-z",
      base,
      "HEAD",
      "--",
      prefix,
    )
      .split("\0")
      .filter(
        (path) =>
          path.startsWith(prefix) &&
          path.endsWith(".md") &&
          !path.slice(prefix.length).includes("/"),
      ),
  );
}

/** Identify source that has no consumer-facing differences from its local release tag. */
export function publishedSourceCandidate(
  root: string,
  base: string,
): { version: string; commit: string } | undefined {
  const version = (ref: string) =>
    WorkspaceVersion.assert(JSON.parse(git(root, "show", `${ref}:package.json`))).version;
  const current = version("HEAD");
  if (version(base) !== current) return undefined;
  if (addedChangesets(root, base).size > 0) return undefined;
  const tag = `refs/tags/v${current}`;
  const exists = spawnSync("git", ["show-ref", "--verify", "--quiet", tag], { cwd: root });
  if (exists.error) throw exists.error;
  if (exists.status === 1) return undefined;
  if (exists.status !== 0) throw new Error(`Couldn't inspect release tag ${tag}.`);
  const commit = git(root, "rev-parse", "--verify", "--end-of-options", `${tag}^{commit}`).trim();
  const files = git(root, "diff", "--no-renames", "--name-only", "-z", commit, "HEAD")
    .split("\0")
    .filter(Boolean);
  const changed = releaseImpact(files, packagesAt(root, commit), packagesAt(root, "HEAD"), {
    before: readWorkspaceLock(git(root, "show", `${commit}:pnpm-lock.yaml`)),
    after: readWorkspaceLock(git(root, "show", "HEAD:pnpm-lock.yaml")),
  });
  if (changed.length > 0) return undefined;
  return { version: current, commit };
}

/** Validate release-impact coverage using the actual PR base, not a branch/title exemption. */
export function checkChangesets(
  root: string,
  base: string,
  published?: { version: string; commit: string },
): void {
  git(root, "diff", "--exit-code", "HEAD", "--", ".changeset");
  const baseCommit = git(
    root,
    "rev-parse",
    "--verify",
    "--end-of-options",
    `${base}^{commit}`,
  ).trim();
  const ref = git(root, "merge-base", baseCommit, "HEAD").trim();
  const files = git(root, "diff", "--no-renames", "--name-only", "-z", `${ref}...HEAD`)
    .split("\0")
    .filter(Boolean);
  const required = releaseImpact(files, packagesAt(root, ref), packagesAt(root, "HEAD"), {
    before: readWorkspaceLock(git(root, "show", `${ref}:pnpm-lock.yaml`)),
    after: readWorkspaceLock(git(root, "show", "HEAD:pnpm-lock.yaml")),
  });
  if (required.length === 0) {
    console.log("Changeset policy: no consumer-facing package changes.");
    return;
  }
  if (published) {
    const candidate = publishedSourceCandidate(root, ref);
    if (candidate?.version === published.version && candidate.commit === published.commit) {
      console.log("Changeset policy: consumer-facing changes match the published release.");
      return;
    }
    throw new Error("Published-source proof doesn't match the candidate.");
  }
  const added = addedChangesets(root, ref);
  if (added.size === 0) {
    throw new Error(
      `Add a nonempty Changeset for: ${required.join(", ")}. Run vp run changeset; existing or empty notes don't count.`,
    );
  }
  const directory = mkdtempDisposableSync(join(tmpdir(), "cssdoc-changeset-policy-"));
  try {
    const output = join(directory.path, "status.json");
    execFileSync(process.execPath, [cli, "status", "--since", ref, "--output", output], {
      cwd: root,
      stdio: "inherit",
    });
    const status = ChangesetStatus.assert(JSON.parse(readFileSync(output, "utf8")));
    const notes = status.changesets.filter(
      (note) => added.has(`.changeset/${note.id}.md`) && note.summary.trim().length > 0,
    );
    const covered = new Set(
      notes.flatMap((note) =>
        note.releases.filter((release) => release.type !== "none").map((release) => release.name),
      ),
    );
    const missing = required.filter((name) => !covered.has(name));
    if (missing.length > 0) {
      throw new Error(
        `Add a nonempty Changeset for: ${missing.join(", ")}. Run vp run changeset; existing or empty notes don't count.`,
      );
    }
    console.log(`Changeset policy: ${required.join(", ")} covered by new release notes.`);
  } finally {
    directory.remove();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const { values } = parseArgs({ options: { base: { type: "string" } } });
  if (!values.base) throw new Error("Pass --base with the actual PR target commit or ref.");
  checkChangesets(process.cwd(), values.base);
}
