import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Execute fixture commands while keeping their results independently controllable. */
type FixtureExecute = (
  command: string,
  args: string[],
  options?: { cwd?: string; encoding?: BufferEncoding },
) => string;

/** Create a real committed public-package inventory without touching the workspace checkout. */
export function candidateCheckout(
  execute: FixtureExecute,
  directories: string[],
  version = "1.0.0",
): string {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-candidate-set-"));
  directories.push(root);
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "fixture", version, private: true }),
  );
  writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
  writeFileSync(join(root, ".gitignore"), ".release-artifacts/\n");
  for (const name of ["core", "html"]) {
    mkdirSync(join(root, "packages", name), { recursive: true });
    writeFileSync(
      join(root, "packages", name, "package.json"),
      JSON.stringify({
        name: `@cssdoc/${name}`,
        version,
        ...(name === "html" ? { dependencies: { "@cssdoc/core": version } } : {}),
      }),
    );
  }
  execute("git", ["init", "-q"], { cwd: root });
  execute("git", ["add", "."], { cwd: root });
  execute(
    "git",
    [
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "fixture",
    ],
    { cwd: root },
  );
  return root;
}

/** Build real tar members while avoiding an unrelated package-manager install in fixtures. */
export function packFixtureArchive(execute: FixtureExecute, args: string[], cwd: string): string {
  const staging = mkdtempSync(join(tmpdir(), "cssdoc-pack-fixture-"));
  try {
    mkdirSync(join(staging, "package"));
    writeFileSync(join(staging, "package/package.json"), readFileSync(join(cwd, "package.json")));
    execute("tar", ["-czf", args[3], "-C", staging, "package"]);
    return "";
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
