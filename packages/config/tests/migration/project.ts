import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function withProject(run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-config-migration-"));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
