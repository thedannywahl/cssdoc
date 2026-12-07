import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { VSIX_PROBE_CSS } from "./contract.mts";
import { run } from "./extension-tests.mts";

const host = vi.hoisted(() => {
  class MarkdownString {
    constructor(value) {
      this.value = value;
    }
    appendMarkdown(value) {
      this.value += value;
      return this;
    }
  }
  const extension = {
    extensionPath: "/isolated/extensions/cssdoc",
    packageJSON: {
      name: "cssdoc-vscode",
      publisher: "cssdoc",
      version: "1.0.0-rc.1",
      engines: { vscode: "^1.125.0" },
      cssdoc: { serverVersion: "1.0.0-rc.1" },
    },
    activate: vi.fn(),
  };
  return {
    MarkdownString,
    extension,
    getExtension: vi.fn(),
    onDidChange: vi.fn(),
    executeCommand: vi.fn(),
    openTextDocument: vi.fn(),
  };
});

vi.mock(import("vscode"), () => ({
  commands: { executeCommand: host.executeCommand },
  extensions: { getExtension: host.getExtension, onDidChange: host.onDidChange },
  workspace: { openTextDocument: host.openTextDocument },
  Uri: { file: (path) => path },
  MarkdownString: host.MarkdownString,
  version: "1.125.0",
}));

const directories = [];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function configureHost(hover) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-vsix-host-"));
  directories.push(directory);
  const report = join(directory, "report.json");
  for (const [name, value] of Object.entries({
    CSSDOC_VSCODE_VERSION: "1.125.0",
    CSSDOC_VSIX_VERSION: "1.0.0-rc.1",
    CSSDOC_SERVER_VERSION: "1.0.0-rc.1",
    CSSDOC_VSIX_EXTENSIONS: "/isolated/extensions",
    CSSDOC_VSIX_REPORT: report,
    CSSDOC_VSIX_DOCUMENT: "/fixture.css",
    CSSDOC_VSIX_PACKAGE: "/candidate.vsix",
  })) {
    vi.stubEnv(name, value);
  }
  host.getExtension.mockReturnValueOnce(undefined).mockReturnValue(host.extension);
  host.onDidChange.mockReturnValue({ dispose: vi.fn() });
  host.openTextDocument.mockResolvedValue({
    uri: "/fixture.css",
    getText: () => VSIX_PROBE_CSS,
    positionAt: (offset) => offset,
  });
  host.executeCommand.mockImplementation((command) =>
    command === "vscode.executeHoverProvider" && hover
      ? [{ contents: [new host.MarkdownString("Verified packaged language server.")] }]
      : [],
  );
  return report;
}

test("writes evidence after the installed extension supplies hover", async () => {
  const report = configureHost(true);

  await run();

  expect(host.extension.activate).toHaveBeenCalledOnce();
  expect(JSON.parse(readFileSync(report, "utf8"))).toEqual({
    vscodeVersion: "1.125.0",
    version: "1.0.0-rc.1",
    serverVersion: "1.0.0-rc.1",
    installed: true,
    hover: true,
  });
});

test("doesn't write evidence when the installed extension supplies no hover", async () => {
  const report = configureHost(false);

  await expect(run()).rejects.toThrow("didn't supply CSSDoc hover");
  expect(existsSync(report)).toBe(false);
});
