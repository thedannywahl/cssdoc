import {
  mkdtempSync,
  realpathSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { CssDocConfigFile } from "@cssdoc/config";
import { expect, test, vi } from "vite-plus/test";
import { FileChangeType } from "vscode-languageserver/node";

import { classifyWatchedChanges, mayBeProvider } from "../../src/server/watch-changes.ts";

test("recognizes source changes through a symlinked local provider", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-provider-alias-"));
  const configPath = join(root, "cssdoc.json");
  const provider = join(root, "provider.css");
  const alias = join(root, "alias.css");
  const unrelated = join(root, "unrelated.css");
  try {
    writeFileSync(provider, ".button {}");
    writeFileSync(unrelated, ".other {}");
    symlinkSync(provider, alias);
    writeFileSync(
      configPath,
      JSON.stringify({ configVersion: 1, providers: [{ path: "./alias.css" }] }),
    );
    const config = CssDocConfigFile.loadFile(configPath);
    const context = {
      configFiles: new Map([[configPath, config]]),
      providerInputs: new Map([[configPath, { sourcePaths: [alias], complete: true }]]),
      warn: vi.fn<(message: string) => void>(),
    };

    expect(mayBeProvider(context, realpathSync(provider))).toBe(true);
    expect(mayBeProvider(context, unrelated)).toBe(false);
  } finally {
    unlinkSync(alias);
    unlinkSync(provider);
    unlinkSync(unrelated);
    unlinkSync(configPath);
    rmdirSync(root);
  }
});

test("refreshes checker projects for new configurations and source membership changes", () => {
  const context = {
    configFiles: new Map(),
    providerInputs: new Map(),
    warn: vi.fn<(message: string) => void>(),
  };
  const event = (path: string, type: FileChangeType) => ({
    changes: [{ uri: pathToFileURL(path).href, type }],
  });
  const config = event("/workspace/tsconfig.json", FileChangeType.Created);
  const source = event("/workspace/types.ts", FileChangeType.Deleted);

  expect(classifyWatchedChanges(config, context, [], false, false)).toBeUndefined();
  expect(classifyWatchedChanges(config, context, [], false, true)).toMatchObject({
    checkerChanged: true,
    checkerConfigChanged: true,
  });
  expect(classifyWatchedChanges(source, context, [], true, false)).toMatchObject({
    checkerChanged: true,
    checkerConfigChanged: true,
  });
  expect(
    classifyWatchedChanges(
      event("/workspace/types.ts", FileChangeType.Changed),
      context,
      [],
      true,
      false,
    ),
  ).toMatchObject({ checkerChanged: true, checkerConfigChanged: false });
});
