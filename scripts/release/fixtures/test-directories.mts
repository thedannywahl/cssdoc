import { rmSync } from "node:fs";

import { afterEach } from "vite-plus/test";

/** Removes and clears the directories created by release test fixtures. */
export function removeFixtureDirectories(directories: string[]): void {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Registers cleanup for directories created by a release test. */
export function trackFixtureDirectories(beforeCleanup?: () => void): string[] {
  const directories: string[] = [];

  afterEach(() => {
    beforeCleanup?.();
    removeFixtureDirectories(directories);
  });

  return directories;
}
