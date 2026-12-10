import { existsSync } from "node:fs";
import { join } from "node:path";

/** Reusable Markdown sources, distinct from frozen published output. */
export function docsAuthoringSource(root: string): "stable" | "next" {
  if (existsSync(join(root, "docs/next/index.md"))) return "next";
  if (existsSync(join(root, "docs/stable"))) return "stable";
  throw new Error("Missing documentation authoring sources in docs/stable or docs/next");
}
