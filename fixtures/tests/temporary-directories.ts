import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach } from "vite-plus/test";

export function withTemporaryDirectory<T>(prefix: string, run: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), prefix));

  try {
    return run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function trackTemporaryDirectories(): string[] {
  const directories: string[] = [];

  afterEach(() => {
    for (const directory of directories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  return directories;
}
