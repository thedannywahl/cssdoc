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
