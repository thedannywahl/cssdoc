import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Z.-]+)?$/i;
const oid = /^[a-f0-9]{40}$/;
const repository = "thedannywahl/cssdoc";
const api = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }));

function currentVersion(root, source) {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (
    !oid.test(source) ||
    typeof version !== "string" ||
    !versionPattern.test(version) ||
    execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim() !== source
  ) {
    throw new Error("Previous release guard requires an exact source and valid workspace version.");
  }
  return version;
}

function publishedTag(version) {
  const tag = `v${version}`;
  const release = api(`repos/${repository}/releases/tags/${tag}`);
  if (
    release.tag_name !== tag ||
    release.draft !== false ||
    release.prerelease !== version.includes("-") ||
    typeof release.published_at !== "string" ||
    !release.published_at
  ) {
    throw new Error("Current workspace version has no complete published GitHub Release.");
  }
  return tag;
}

function taggedCommit(tag) {
  let { object } = api(`repos/${repository}/git/ref/tags/${tag}`);
  for (let depth = 0; depth < 8 && object?.type === "tag"; depth++) {
    if (!oid.test(object.sha)) throw new Error("Previous release tag has an invalid object.");
    object = api(`repos/${repository}/git/tags/${object.sha}`).object;
  }
  if (object?.type !== "commit" || !oid.test(object.sha)) {
    throw new Error("Previous release tag doesn't resolve to a commit.");
  }
  return object.sha;
}

export function assertPreviousRelease(root, source) {
  const version = currentVersion(root, source);
  const commit = taggedCommit(publishedTag(version));
  const ancestor = spawnSync("git", ["merge-base", "--is-ancestor", commit, source], {
    cwd: root,
  });
  if (ancestor.error) throw ancestor.error;
  if (ancestor.status !== 0) {
    throw new Error("Previous published release isn't in the source lineage.");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (env.GITHUB_REPOSITORY !== repository) throw new Error("Wrong release repository.");
  assertPreviousRelease(process.cwd(), env.GITHUB_SHA);
}
