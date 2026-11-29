import { beforeEach, expect, test, vi } from "vite-plus/test";

import { activate, deactivate } from "../src/index.ts";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  onChange: vi.fn(),
  editors: [],
  clients: [],
}));

vi.mock(import("vscode"), () => ({
  Range: class {
    constructor(start, end) {
      this.start = start;
      this.end = end;
    }
    get isEmpty() {
      return this.start === this.end;
    }
  },
  window: { visibleTextEditors: mocks.editors },
  workspace: { onDidChangeTextDocument: mocks.onChange },
}));

vi.mock(import("vscode-languageclient/node"), () => ({
  TransportKind: { ipc: 1 },
  LanguageClient: class {
    constructor(...args) {
      this.args = args;
      mocks.clients.push(this);
    }
    start = mocks.start;
    stop = mocks.stop;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.editors.length = 0;
  mocks.clients.length = 0;
});

test("activates the IPC client and formats CSS comments on document changes", async () => {
  const dispose = { dispose: vi.fn() };
  mocks.onChange.mockReturnValue(dispose);
  const context = { asAbsolutePath: (path) => `/extension/${path}`, subscriptions: [] };
  await activate(context);
  expect(mocks.start).toHaveBeenCalledWith();
  expect(mocks.clients[0].args[2].run.module).toBe("/extension/dist/server.cjs");
  expect(mocks.clients[0].args[3].initializationOptions.hoverPresentation).toBe("vscode");
  expect(context.subscriptions).toEqual([dispose]);

  const document = {
    languageId: "css",
    getText: () => "/**\n * @component card",
    positionAt: (offset) => offset,
  };
  const replace = vi.fn();
  mocks.editors.push({ document, edit: (callback) => Promise.resolve(callback({ replace })) });
  const onChange = mocks.onChange.mock.calls[0][0];
  onChange({ document, contentChanges: [{ text: "card" }] });
  expect(replace.mock.calls[0][1]).toContain("*/");
  deactivate();
  expect(mocks.stop).toHaveBeenCalledWith();
});

test("ignores unsupported or invisible documents and leaves clean comments alone", async () => {
  await activate({ asAbsolutePath: (path) => path, subscriptions: [] });
  const onChange = mocks.onChange.mock.calls[0][0];
  const edit = vi.fn();
  const document = { languageId: "javascript", getText: () => "/** @component card" };
  mocks.editors.push({ document, edit });
  onChange({ document, contentChanges: [] });
  document.languageId = "scss";
  mocks.editors.length = 0;
  onChange({ document, contentChanges: [] });
  mocks.editors.push({ document, edit });
  document.getText = () => ".card { color: red; }";
  onChange({ document, contentChanges: [{ text: "\n" }] });
  expect(edit).not.toHaveBeenCalled();
});

test("reports edit failures and permits later document changes", async () => {
  await activate({ asAbsolutePath: (path) => path, subscriptions: [] });
  const onChange = mocks.onChange.mock.calls[0][0];
  const document = {
    languageId: "less",
    getText: () => "/**\n * @component card",
    positionAt: (offset) => offset,
  };
  const error = new Error("editor rejected edit");
  const edit = vi.fn().mockRejectedValueOnce(error).mockResolvedValue(true);
  const log = vi.spyOn(console, "error").mockReturnValue(undefined);
  mocks.editors.push({ document, edit });
  try {
    onChange({ document, contentChanges: [{ text: "\n" }] });
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith("Could not format CSS doc comments:", error),
    );
    onChange({ document, contentChanges: [] });
    expect(edit).toHaveBeenCalledTimes(2);
  } finally {
    log.mockRestore();
  }
});
