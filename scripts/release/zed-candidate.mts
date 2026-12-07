import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Require the synchronized manifest and a WASI2 component in the exact four-file archive. */
export function assertZedCandidate(root: string, archive: string): void {
  const files = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" })
    .trimEnd()
    .split("\n")
    .sort();
  const expected = ["LICENSE", "README.md", "extension.toml", "extension.wasm"];
  const modes = execFileSync("tar", ["-tvzf", archive], { encoding: "utf8" }).trimEnd().split("\n");
  if (
    files.length !== expected.length ||
    files.some((file, index) => file !== expected[index]) ||
    modes.some((mode) => !mode.startsWith("-"))
  ) {
    throw new Error("Unsafe or incomplete Zed archive.");
  }
  const manifest = execFileSync("tar", ["-xOf", archive, "extension.toml"]);
  if (!manifest.equals(readFileSync(join(root, "servers/zed/extension.toml")))) {
    throw new Error("Zed archive manifest differs from the source.");
  }
  const wasm = execFileSync("tar", ["-xOf", archive, "extension.wasm"], {
    maxBuffer: 100 * 1024 * 1024,
  });
  if (!wasm.subarray(0, 8).equals(Buffer.from([0, 97, 115, 109, 13, 0, 1, 0]))) {
    throw new Error("Zed archive isn't a WASI2 component.");
  }
}
