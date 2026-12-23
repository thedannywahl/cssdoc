import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import { prepareReconciliation } from "./reconciliation.mts";

test.each(["release metadata", "main identity"] as const)(
  "rejects unexpected VS Code package changes in %s",
  (change) => {
    const root = resolve(".test-tmp", `reconcile-manifest-${randomUUID()}`);
    mkdirSync(join(root, "docs/.vitepress/versions"), { recursive: true });
    mkdirSync(join(root, "servers/vscode"), { recursive: true });
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    const commit = () => {
      git("add", ".");
      git(
        "-c",
        "user.name=Fixture",
        "-c",
        "user.email=fixture@example.invalid",
        "commit",
        "-qm",
        "fixture",
      );
      return git("rev-parse", "HEAD");
    };
    const manifest = (name: string, version: string, serverVersion: string, extra = {}) =>
      writeFileSync(
        join(root, "servers/vscode/package.json"),
        JSON.stringify({ name, version, cssdoc: { serverVersion, ...extra } }),
      );
    try {
      git("init", "-q", "-b", "main");
      writeFileSync(
        join(root, "docs/.vitepress/versions/versions.jsonc"),
        JSON.stringify({ latest: "1.0", versions: { "1.0": { release: "1.0.0", label: "1.0" } } }),
      );
      manifest("cssdoc-vscode", "1.0.0", "1.0.0");
      const base = commit();
      git("switch", "-qc", "release");
      manifest(
        "cssdoc-vscode",
        "1.0.1",
        "1.0.1",
        change === "release metadata" ? { injected: true } : {},
      );
      const release = commit();
      git("switch", "-q", "main");
      if (change === "main identity") {
        manifest("different-extension", "1.0.0", "1.0.0");
        commit();
      }
      const main = git("rev-parse", "HEAD");

      expect(() =>
        prepareReconciliation(root, main, base, release, [], join(root, ".artifact")),
      ).toThrow(
        change === "release metadata"
          ? "Unexpected non-version package manifest change: servers/vscode/package.json"
          : "Package identity changed on main: servers/vscode/package.json",
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);
