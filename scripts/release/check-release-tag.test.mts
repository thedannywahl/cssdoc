import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test } from "vite-plus/test";

import { checkReleaseTag } from "./check-release-tag.mts";
import { candidateCheckout } from "./fixtures/candidate-checkout.mts";

const directories: string[] = [];
const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
  execFileSync(command, args, { ...options, encoding: "utf8" });

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("accepts new release tags and matching lightweight or annotated existing tags", () => {
  const root = candidateCheckout(executeFixture, directories);
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./check-release-tag.mts", import.meta.url))],
    { cwd: root },
  );
  execFileSync("git", ["tag", "v1.0.0"], { cwd: root });

  expect(() => checkReleaseTag(root)).not.toThrow();

  execFileSync("git", ["tag", "-d", "v1.0.0"], { cwd: root });
  execFileSync(
    "git",
    [
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "tag",
      "-a",
      "v1.0.0",
      "-m",
      "Release",
    ],
    { cwd: root },
  );

  expect(() => checkReleaseTag(root)).not.toThrow();
});

test("rejects an existing tag pointing to an older commit before publication", () => {
  const root = candidateCheckout(executeFixture, directories);
  execFileSync("git", ["tag", "v1.0.0"], { cwd: root });
  execFileSync(
    "git",
    [
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "--allow-empty",
      "-qm",
      "next",
    ],
    { cwd: root },
  );

  expect(() => checkReleaseTag(root)).toThrow("another source commit");
});
