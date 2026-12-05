import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const root = resolve(import.meta.dirname, "..");

test("the minimum VS Code types match the supported engine", () => {
  const extension = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const minimum = JSON.parse(
    readFileSync(join(root, "node_modules/vscode-types-minimum/package.json"), "utf8"),
  );

  expect(extension.engines.vscode).toBe(`^${minimum.version}`);
});

test("the minimum VS Code type check rejects APIs added after the supported version", () => {
  const directory = mkdtempSync(join(root, "node_modules", ".vscode-types-probe-"));
  try {
    writeFileSync(
      join(directory, "probe.ts"),
      'import type { TimelineItem } from "vscode";\nexport type Probe = TimelineItem;\n',
    );
    const check = (config) => {
      const path = join(directory, `${config}.json`);
      writeFileSync(
        path,
        JSON.stringify({
          extends: join(root, config),
          files: ["probe.ts"],
          include: [],
        }),
      );
      return spawnSync("vp", ["exec", "tsc", "--noEmit", "-p", path], {
        cwd: root,
        encoding: "utf8",
      });
    };

    expect(check("tsconfig.json").status).toBe(0);

    const minimum = check("tsconfig.minimum-vscode.json");

    expect(minimum.status).toBe(2);
    expect(minimum.stdout).toContain("TimelineItem");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
