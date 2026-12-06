import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { artifactBufferLimit } from "./ci-artifact.mts";

/** Reject archive links, traversal, and missing entry pages before promoting a docs payload. */
export function assertSafeDocsArchive(archive: string): void {
  const names = execFileSync("tar", ["-tzf", archive], {
    encoding: "utf8",
    maxBuffer: artifactBufferLimit,
  })
    .trimEnd()
    .split("\n");
  if (
    new Set(names).size !== names.length ||
    !names.includes("./index.html") ||
    names.some((name) => {
      const segments = name.split("/");
      return (
        !name.startsWith("./") ||
        name.includes("\\") ||
        segments
          .slice(1, -1)
          .some((segment) => segment === "" || segment === "." || segment === "..") ||
        segments.at(-1) === ".." ||
        segments.at(-1) === "."
      );
    })
  ) {
    throw new Error("Unsafe or incomplete documentation archive.");
  }
  const modes = execFileSync("tar", ["-tvzf", archive], {
    encoding: "utf8",
    maxBuffer: artifactBufferLimit,
  })
    .trimEnd()
    .split("\n");
  if (modes.some((line) => !["-", "d"].includes(line[0]))) {
    throw new Error("Documentation archive contains a link or special file.");
  }
}

/** Compress already-built, search-verified output; no package or site rebuild runs here. */
export function packDocsCandidate(root: string): void {
  const site = join(root, "docs/.vitepress/dist");
  if (!lstatSync(site).isDirectory()) throw new Error("Unsafe documentation build directory.");
  const output = join(root, ".release-artifacts");
  mkdirSync(output, { recursive: true });
  if (!lstatSync(output).isDirectory()) throw new Error("Unsafe docs artifact directory.");
  const directory = join(output, "docs-candidate");
  mkdirSync(directory);
  const archive = join(directory, "docs.tar.gz");
  execFileSync("tar", ["-czf", archive, "-C", site, "."]);
  assertSafeDocsArchive(archive);
}

if (import.meta.main) packDocsCandidate(process.cwd());
