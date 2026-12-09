import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const runner = fileURLToPath(new URL("../run.mjs", import.meta.url));

test.each(["representative", "expanded"])(
  "paired trials retain complete %s evidence",
  (kind) => {
    const directory = mkdtempSync(join(tmpdir(), "cssdoc-textmate-"));
    const output = join(directory, "results.json");
    try {
      const result = spawnSync(process.execPath, [runner, output, kind], { encoding: "utf8" });

      expect(result.status).toBe(0);

      const report = JSON.parse(readFileSync(output, "utf8"));

      expect(report.metadata.corpusKind).toBe(kind);
      expect(report.complete).toBe(true);
      expect(report.summary.complete).toBe(true);
      expect(report.summary.successfulPairs).toBe(5);
      expect(report.trials).toHaveLength(5);
      expect(report.trials.map(({ order }) => order)).toEqual([
        ["fork", "wasm"],
        ["wasm", "fork"],
        ["fork", "wasm"],
        ["wasm", "fork"],
        ["fork", "wasm"],
      ]);
      expect(report.trials.every(({ comparison }) => comparison.missing.length === 0)).toBe(true);
      expect(report.trials.every(({ comparison }) => comparison.mismatches.length === 0)).toBe(
        true,
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  },
  120_000,
);

test("rejects invalid arguments and an unavailable Git executable", () => {
  const noArgs = spawnSync(process.execPath, [runner], { encoding: "utf8" });
  const invalidCorpus = spawnSync(process.execPath, [runner, "unused.json", "invalid"], {
    encoding: "utf8",
  });
  const noGit = spawnSync(process.execPath, [runner, "unused.json"], {
    encoding: "utf8",
    env: { ...process.env, PATH: "" },
  });

  expect(noArgs.status).not.toBe(0);
  expect(noArgs.stderr).toContain("Provide an output JSON path");
  expect(invalidCorpus.status).not.toBe(0);
  expect(invalidCorpus.stderr).toContain("Unknown TextMate corpus");
  expect(noGit.status).not.toBe(0);
  expect(noGit.stderr).toContain("Could not read commit");
});

function injectedFailure(failure) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-textmate-failure-"));
  const preload = join(directory, "preload.cjs");
  const output = join(directory, "results.json");
  writeFileSync(
    preload,
    `if (process.argv[1]?.endsWith("worker.mjs")) {
        if (process.env.CSSDOC_TEST_FAILURE === "crash") { console.error("worker failed"); process.exit(2); }
        process.stdout.write(process.env.CSSDOC_TEST_FAILURE === "invalid-json" ? "invalid" : JSON.stringify({ corpusHash: "changed" }));
        process.exit(0);
      }`,
  );
  try {
    const result = spawnSync(process.execPath, [runner, output], {
      encoding: "utf8",
      env: {
        ...process.env,
        NODE_OPTIONS: `--require="${preload}"`,
        CSSDOC_TEST_FAILURE: failure,
      },
    });
    const report = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : undefined;
    return { result, report };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test.each([
  ["crash", "worker failed"],
  ["invalid-json", "Invalid worker JSON"],
])("retains incomplete evidence for %s", (failure, message) => {
  const { result, report } = injectedFailure(failure);

  expect(result.status).not.toBe(0);
  expect(report.complete).toBe(false);
  expect(report.summary.complete).toBe(false);
  expect(report.trials[0].runs[0].error).toContain(message);
});

test("rejects a corpus that changes during a trial", () => {
  const { result, report } = injectedFailure("changed-corpus");

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Corpus changed during trial");
  expect(report).toBeUndefined();
});
