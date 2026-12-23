import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import { assertPreviousRelease } from "./check-previous-release.mts";

function expectInvalidTagObjects(
  root: string,
  source: string,
  released: string,
  data: Record<string, unknown>,
  update: (value: unknown) => void,
): void {
  for (const [object, message] of [
    [{ type: "tag", sha: "bad" }, "invalid object"],
    [{ type: "tag", sha: 42 }, "invalid object"],
    [{ type: "tree", sha: released }, "doesn't resolve"],
    [{ type: "commit", sha: "A".repeat(40) }, "doesn't resolve"],
  ] as const) {
    update({ ...data, ref: { object } });

    expect(() => assertPreviousRelease(root, source)).toThrow(message);
  }
}

function writeGhStub(executable: string): void {
  writeFileSync(
    executable,
    `#!/usr/bin/env node
import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync(process.env.PREVIOUS_RELEASE_FIXTURE, "utf8"));
if (process.argv[2] === "release") {
  console.log(JSON.stringify(data.releases));
  process.exit(0);
}
const endpoint = process.argv[3];
const value = endpoint.includes("/git/ref/tags/") ? data.ref : data.annotated;
if (value === null) process.exit(1);
console.log(JSON.stringify(value));
`,
  );
  chmodSync(executable, 0o755);
}

const releases = [
  {
    tagName: "unrelated",
    publishedAt: "2025-03-02",
    isDraft: false,
    isPrerelease: false,
  },
  {
    tagName: "v9.0.0-",
    publishedAt: "2025-03-01",
    isDraft: false,
    isPrerelease: true,
  },
  {
    tagName: "v1.0.0",
    publishedAt: "2025-01-01",
    isDraft: false,
    isPrerelease: false,
  },
  {
    tagName: "v1.1.0-rc.2",
    publishedAt: "2025-02-01",
    isDraft: false,
    isPrerelease: true,
  },
];

test("requires a complete previous release and authoritative tag in source ancestry", () => {
  const root = resolve(".test-tmp", `previous-release-${randomUUID()}`);
  const bin = join(root, "bin");
  const response = join(root, "response.json");
  const originalPath = process.env.PATH;
  const originalFixture = process.env.PREVIOUS_RELEASE_FIXTURE;
  mkdirSync(bin, { recursive: true });
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  try {
    git("init", "-q");
    git("config", "user.name", "Fixture");
    git("config", "user.email", "fixture@example.invalid");
    writeFileSync(join(root, "package.json"), '{"version":"2.0.0-beta.1"}');
    git("add", "package.json");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", "released");
    const released = git("rev-parse", "HEAD");
    writeFileSync(join(root, "hotfix"), "next");
    git("add", "hotfix");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", "promotion");
    const source = git("rev-parse", "HEAD");
    writeGhStub(join(bin, "gh"));
    process.env.PATH = `${bin}:${originalPath ?? ""}`;
    process.env.PREVIOUS_RELEASE_FIXTURE = response;
    const data = {
      releases,
      ref: { object: { type: "tag", sha: "a".repeat(40) } },
      annotated: { object: { type: "commit", sha: released } },
    };
    const update = (value: unknown) => writeFileSync(response, JSON.stringify(value));
    update(data);

    expect(() => assertPreviousRelease(root, source)).not.toThrow();

    const script = resolve("scripts/release/check-previous-release.mts");
    const cli = spawnSync(process.execPath, [script], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, GITHUB_REPOSITORY: "thedannywahl/cssdoc", GITHUB_SHA: source },
    });

    expect(cli.status).toBe(0);
    expect(() => assertPreviousRelease(root, "bad")).toThrow("exact source");
    expect(() => assertPreviousRelease(root, released)).toThrow("exact source");

    update({ ...data, releases: [] });

    expect(() => assertPreviousRelease(root, source)).toThrow("No complete published");

    update({
      ...data,
      releases: [{ tagName: "v2.0.0-beta.1", isDraft: true }],
    });

    expect(() => assertPreviousRelease(root, source)).toThrow("No complete published");

    update({ ...data, ref: null });

    expect(() => assertPreviousRelease(root, source)).toThrow("Command failed");

    expectInvalidTagObjects(root, source, released, data, update);

    update({ ...data, annotated: { object: { type: "commit", sha: "b".repeat(40) } } });

    expect(() => assertPreviousRelease(root, source)).toThrow("isn't in the source lineage");
  } finally {
    process.env.PATH = originalPath;
    if (originalFixture === undefined) delete process.env.PREVIOUS_RELEASE_FIXTURE;
    else process.env.PREVIOUS_RELEASE_FIXTURE = originalFixture;
    rmSync(root, { recursive: true, force: true });
  }
});
