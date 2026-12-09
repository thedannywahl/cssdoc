import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";

test("commit policy accepts conventional messages and rejects invalid ones", () => {
  const lint = (message: string) =>
    spawnSync("vp", ["exec", "commitlint", "--config", resolve("commitlint.config.mjs")], {
      input: `${message}\n`,
      encoding: "utf8",
    });

  expect(lint("feat(core): add support").status).toBe(0);

  const result = lint("not a conventional commit");

  expect(result.status).toBe(1);
  expect(result.stdout).toContain("type-empty");
});

test("the commit-msg hook rejects invalid messages and accepts valid ones", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-commitlint-"));
  const messageFile = join(directory, "message");
  try {
    const lint = (message: string) => {
      writeFileSync(messageFile, message);
      return spawnSync("sh", [resolve(".vite-hooks/commit-msg"), messageFile], {
        encoding: "utf8",
      });
    };

    expect(lint("fix: valid message\n").status).toBe(0);

    const invalid = lint(`fix: valid header\n\n${"x".repeat(101)}\n`);

    expect(invalid.status).toBe(1);
    expect(invalid.stdout).toContain("body-max-line-length");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the historical policy retains conventional headers while allowing known formatting violations", () => {
  const lint = (config: string, message: string) =>
    spawnSync("vp", ["exec", "commitlint", "--config", resolve(config)], {
      input: `${message}\n`,
      encoding: "utf8",
    });
  const longBody = `fix: explain change\n\n${"x".repeat(101)}`;

  expect(lint("commitlint.legacy.config.mjs", longBody).status).toBe(0);
  expect(lint("commitlint.config.mjs", longBody).status).toBe(1);
  expect(lint("commitlint.legacy.config.mjs", "fix: explain change.").status).toBe(0);
  expect(lint("commitlint.config.mjs", "fix: explain change.").status).toBe(1);
  expect(lint("commitlint.legacy.config.mjs", "not a conventional commit").status).toBe(1);
});
