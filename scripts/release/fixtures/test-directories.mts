import { rmSync } from "node:fs";

/** Removes and clears the directories created by release test fixtures. */
export function removeFixtureDirectories(directories: string[]): void {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
}
