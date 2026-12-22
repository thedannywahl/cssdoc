import { writeFileSync } from "node:fs";
import { join } from "node:path";

/** Initializes the common beta-release source commit used by release fixtures. */
export function initializeReleaseCheckout(root: string, git: (...args: string[]) => string): void {
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-beta.2" }));
  git("add", ".");
  git("commit", "-m", "Initial source");
}
