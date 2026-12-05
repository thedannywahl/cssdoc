import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { expect, test } from "vite-plus/test";

test("commit policy accepts conventional messages and rejects invalid ones", () => {
  const lint = (message) =>
    spawnSync("vp", ["exec", "commitlint", "--config", resolve("commitlint.config.mjs")], {
      input: `${message}\n`,
      encoding: "utf8",
    });

  expect(lint("feat(core): add support").status).toBe(0);

  const result = lint("not a conventional commit");

  expect(result.status).toBe(1);
  expect(result.stdout).toContain("type-empty");
});

test("the historical policy retains conventional headers while allowing known formatting violations", () => {
  const lint = (config, message) =>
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
