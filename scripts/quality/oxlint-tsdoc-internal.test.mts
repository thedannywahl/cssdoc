import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { parseLintOutput } from "../../packages/config/tests/toolchain-fixture.ts";

const root = resolve(import.meta.dirname, "../..");
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-internal-tsdoc-"));
  temporary.push(directory);
  const require = createRequire(import.meta.url);
  const config = {
    lint: {
      jsPlugins: [
        { name: "tsdoc-public", specifier: require.resolve("eslint-plugin-tsdoc-require-2") },
        {
          name: "tsdoc-internal",
          specifier: join(root, "scripts/quality/oxlint-tsdoc-internal.mts"),
        },
      ],
      rules: {
        "tsdoc-public/require": ["error", { exportMode: "exported" }],
        "tsdoc-internal/require": ["warn", { exportMode: "non-exported" }],
      },
    },
  };
  writeFileSync(join(directory, "vite.config.ts"), `export default ${JSON.stringify(config)};`);
  const file = join(directory, "probe.ts");
  return {
    file,
    lint: () =>
      spawnSync(
        "vp",
        ["lint", "--config", join(directory, "vite.config.ts"), "--format", "json", file],
        {
          cwd: root,
          encoding: "utf8",
        },
      ),
  };
}

test("public and internal documentation rules retain independent options in the real host", () => {
  const { file, lint } = fixture();
  writeFileSync(
    file,
    "function internal() { return 1; }\nexport function external() { return internal(); }\n",
  );
  const missing = lint();

  expect(missing.status).toBe(1);
  expect(missing.stderr).toBe("");
  expect(
    parseLintOutput(missing.stdout).diagnostics.map(({ code, severity }) => ({ code, severity })),
  ).toEqual(
    expect.arrayContaining([
      { code: "tsdoc-public(require)", severity: "error" },
      { code: "tsdoc-internal(require)", severity: "warning" },
    ]),
  );

  writeFileSync(
    file,
    "/** Internal. */\nfunction internal() { return 1; }\n/** Public. */\nexport function external() { return internal(); }\n",
  );
  const documented = lint();

  expect(documented.status).toBe(0);
  expect(documented.stderr).toBe("");
  expect(
    parseLintOutput(documented.stdout).diagnostics.filter(({ code }) => code.startsWith("tsdoc-")),
  ).toEqual([]);
});
