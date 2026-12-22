import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  currentVsixTarget,
  typescriptRuntimePackage,
  vsixFilename,
} from "../../../scripts/release/vsix-targets.mts";

/** Packages a host-specific VSIX with its matching TypeScript 7 native compiler. */
function packageVsix(): void {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const require = createRequire(new URL("../../language-server/package.json", import.meta.url));
  const typescriptPackage = require.resolve("typescript/package.json");
  const typescriptRequire = createRequire(typescriptPackage);
  const targetPackages = join(root, "dist/node_modules/@typescript");
  const preRelease = process.argv.includes("--pre-release");
  const target = currentVsixTarget();
  const packageName = typescriptRuntimePackage(target);
  const runtime = dirname(typescriptRequire.resolve(`${packageName}/package.json`));
  const destination = join(targetPackages, packageName.slice("@typescript/".length));
  const output = join(root, vsixFilename(target));

  rmSync(targetPackages, { recursive: true, force: true });
  mkdirSync(targetPackages, { recursive: true });
  cpSync(runtime, destination, { recursive: true });
  rmSync(output, { force: true });

  execFileSync(
    "vp",
    [
      "exec",
      "-F",
      "cssdoc-vscode",
      "vsce",
      "package",
      "--no-dependencies",
      "--target",
      target,
      ...(preRelease ? ["--pre-release"] : []),
      "--out",
      output,
    ],
    { cwd: root, stdio: "inherit" },
  );
}

packageVsix();
