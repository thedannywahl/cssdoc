import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { VSIX_PROBE_CSS } from "./contract.mts";
import { run } from "./extension-tests.mts";

const SECOND_PROBE_CSS = "/** @component second-button */\n.second-button {}\n";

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
  function Range(start, end) {
    this.start = start;
    this.end = end;
  }
  class WorkspaceEdit {
    replacements = [];
    replace(uri, range, text) {
      this.replacements.push({ uri, range, text });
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
    Range,
    WorkspaceEdit,
    documentText: "",
    extension,
    getExtension: vi.fn(),
    onDidChange: vi.fn(),
    executeCommand: vi.fn(),
    openTextDocument: vi.fn(),
    applyEdit: vi.fn(),
  };
});

vi.mock(import("vscode"), () => ({
  commands: { executeCommand: host.executeCommand },
  extensions: { getExtension: host.getExtension, onDidChange: host.onDidChange },
  workspace: { openTextDocument: host.openTextDocument, applyEdit: host.applyEdit },
  Uri: { file: (path) => path },
  MarkdownString: host.MarkdownString,
  Range: host.Range,
  WorkspaceEdit: host.WorkspaceEdit,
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

function encodeSemanticTokens(text, omittedToken) {
  const entries = [];
  const lines = text.split(/\r?\n/u);
  for (const [line, value] of lines.entries()) {
    const trimmed = value.trimStart();
    const tokens = [
      ["@component", 4],
      ["@utility", 4],
      ["@stage", 4],
      ["@group", 4],
      ["@element", 4],
      ["@remarks", 4],
    ];
    for (const [tokenText, type] of tokens) {
      if (trimmed.startsWith(`* ${tokenText}`) || trimmed.startsWith(`/** ${tokenText}`)) {
        entries.push({ line, start: value.indexOf(tokenText), length: tokenText.length, type });
      }
    }
    for (const [tokenText, type] of [
      ["{@link", 4],
      ["{@profile", 4],
      ["beta", 1],
      ["Form Controls", 1],
      ["phrasing", 1],
      ["—", 0],
    ]) {
      const start = value.indexOf(tokenText);
      if (start !== -1) {
        const inlineTag = tokenText.startsWith("{");
        entries.push({
          line,
          start: start + Number(inlineTag),
          length: tokenText.length - Number(inlineTag),
          type,
        });
      }
    }
  }
  const selected = entries.filter(
    (entry) => lines[entry.line].slice(entry.start, entry.start + entry.length) !== omittedToken,
  );
  selected.sort((a, b) => a.line - b.line || a.start - b.start);
  const data = [];
  let previousLine = 0;
  let previousStart = 0;
  for (const entry of selected) {
    const deltaLine = entry.line - previousLine;
    data.push(
      deltaLine,
      deltaLine === 0 ? entry.start - previousStart : entry.start,
      entry.length,
      entry.type,
      0,
    );
    previousLine = entry.line;
    previousStart = entry.start;
  }
  return new Uint32Array(data);
}

function configureHost(hover, { semanticTokens = true, omittedToken } = {}) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-vsix-host-"));
  directories.push(directory);
  const report = join(directory, "report.json");
  for (const [name, value] of Object.entries({
    CSSDOC_VSCODE_VERSION: "1.125.0",
    CSSDOC_VSIX_VERSION: "1.0.0-rc.1",
    CSSDOC_SERVER_VERSION: "1.0.0-rc.1",
    CSSDOC_VSIX_EXTENSIONS: "/isolated/extensions",
    CSSDOC_VSIX_REPORT: report,
    CSSDOC_VSIX_DOCUMENT: join(directory, "fixture.css"),
    CSSDOC_VSIX_PACKAGE: "/candidate.vsix",
  })) {
    vi.stubEnv(name, value);
  }
  host.getExtension.mockReturnValueOnce(undefined).mockReturnValue(host.extension);
  host.onDidChange.mockReturnValue({ dispose: vi.fn() });
  host.documentText = VSIX_PROBE_CSS;
  host.openTextDocument.mockImplementation((uri) => {
    const path = typeof uri === "string" ? uri : uri.fsPath;
    const getText = () => (path.endsWith("/second.css") ? SECOND_PROBE_CSS : host.documentText);
    return {
      uri,
      getText,
      positionAt: (offset) => ({ offset }),
    };
  });
  host.applyEdit.mockImplementation((edit) => {
    for (const replacement of edit.replacements) {
      const { start, end } = replacement.range;
      host.documentText =
        host.documentText.slice(0, start.offset) +
        replacement.text +
        host.documentText.slice(end.offset);
    }
    return true;
  });
  host.executeCommand.mockImplementation((command, uri) => {
    if (command === "vscode.executeHoverProvider" && hover) {
      return [{ contents: [new host.MarkdownString("Verified packaged language server.")] }];
    }
    if (command === "vscode.provideDocumentSemanticTokens") {
      if (!semanticTokens) return undefined;
      const path = typeof uri === "string" ? uri : uri.fsPath;
      const text = path.endsWith("/second.css") ? SECOND_PROBE_CSS : host.documentText;
      return { data: encodeSemanticTokens(text, omittedToken) };
    }
    return [];
  });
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
    semanticTokens: true,
  });
});

test("doesn't write evidence when the installed extension supplies no hover", async () => {
  const report = configureHost(false);

  await expect(run()).rejects.toThrow("didn't supply CSSDoc hover");
  expect(existsSync(report)).toBe(false);
});

test("doesn't write evidence when the installed extension supplies no semantic tokens", async () => {
  const report = configureHost(true, { semanticTokens: false });

  await expect(run()).rejects.toThrow("didn't provide semantic tokens");
  expect(existsSync(report)).toBe(false);
});

test.each([
  ["@profile", "unexpected tag spans"],
  ["Form Controls", "omitted a space-containing header argument"],
  ["—", "omitted the one-character prose divider"],
])("doesn't write evidence when semantic token %s is missing", async (token, error) => {
  const report = configureHost(true, { omittedToken: token });

  await expect(run()).rejects.toThrow(error);
  expect(existsSync(report)).toBe(false);
});
