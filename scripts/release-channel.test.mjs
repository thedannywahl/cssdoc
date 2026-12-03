import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  previewReleaseChannel,
  readReleaseChannel,
  writeReleaseChannel,
} from "./release-channel.mts";

test("records and validates an explicit publication channel independently of docs", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-"));
  try {
    expect(() => readReleaseChannel(root, "1.0.0-beta.1")).toThrow("Missing publication channel");
    expect(previewReleaseChannel(root, "1.0.0-beta.1")).toBe("beta");
    writeReleaseChannel(root, "1.0.0-beta.1", "canary");
    expect(readReleaseChannel(root, "1.0.0-beta.1")).toBe("canary");
    expect(previewReleaseChannel(root, "1.0.0-beta.1")).toBe("canary");
    expect(previewReleaseChannel(root, "1.0.0-beta.2")).toBe("beta");
    expect(() => writeReleaseChannel(root, "1.0.0-beta.1", "other")).toThrow("already canary");
    expect(() => readReleaseChannel(root, "1.0.0-beta.2")).toThrow(
      "No prepared publication channel",
    );
    writeFileSync(
      join(root, "release-channel.json"),
      '{"version":"1.0.0-beta.1","npmTag":"latest"}',
    );
    expect(() => readReleaseChannel(root, "1.0.0-beta.1")).toThrow("Invalid npm tag");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
