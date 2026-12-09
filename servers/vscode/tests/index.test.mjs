import { beforeEach, expect, test, vi } from "vite-plus/test";

import { activate, deactivate } from "../src/index.ts";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  onChange: vi.fn(),
  appendLine: vi.fn(),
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
    outputChannel = { appendLine: mocks.appendLine };
  },
}));

function extensionContext(asAbsolutePath = (path) => path) {
  return {
    asAbsolutePath,
    extension: { packageJSON: { cssdoc: { serverVersion: "1.0.0-beta.1" } } },
    subscriptions: [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.editors.length = 0;
  mocks.clients.length = 0;
});

test("activates the IPC client and formats CSS comments on document changes", async () => {
  const dispose = { dispose: vi.fn() };
  mocks.onChange.mockReturnValue(dispose);
  const context = extensionContext((path) => `/extension/${path}`);
  await activate(context);

  expect(mocks.start).toHaveBeenCalledWith();
  expect(mocks.appendLine).toHaveBeenCalledWith("Bundled CSS language server: 1.0.0-beta.1");
  expect(mocks.clients[0].args[2].run.module).toBe("/extension/dist/server.mjs");
  expect(mocks.clients[0].args[3].initializationOptions.hoverPresentation).toBe("vscode");
  expect(mocks.clients[0].args[3].synchronize?.configurationSection).toBeUndefined();
  expect(context.subscriptions).toEqual([dispose]);

  const document = {
    languageId: "css",
    getText: () => "/**\n * @component card",
    positionAt: (offset) => offset,
  };
  const replace = vi.fn();
  mocks.editors.push({ document, edit: (callback) => Promise.resolve(callback({ replace })) });
  const onChange = mocks.onChange.mock.calls[0][0];
  onChange({ document, contentChanges: [{ rangeOffset: 18, rangeLength: 0, text: "card" }] });

  expect(replace.mock.calls[0][1]).toContain("*/");

  deactivate();

  expect(mocks.stop).toHaveBeenCalledWith();
});

test("ignores unsupported or invisible documents and leaves clean comments alone", async () => {
  await activate(extensionContext());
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
  await activate(extensionContext());
  const onChange = mocks.onChange.mock.calls[0][0];
  const document = {
    languageId: "less",
    getText: () => "/**\n * @component card\n",
    positionAt: (offset) => offset,
  };
  const error = new Error("editor rejected edit");
  const edit = vi.fn().mockRejectedValueOnce(error).mockResolvedValue(true);
  const log = vi.spyOn(console, "error").mockReturnValue(undefined);
  mocks.editors.push({ document, edit });
  try {
    onChange({ document, contentChanges: [{ rangeOffset: 22, rangeLength: 0, text: "\n" }] });
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith("Could not format CSS doc comments:", error),
    );
    onChange({ document, contentChanges: [{ rangeOffset: 22, rangeLength: 0, text: "\n" }] });

    expect(edit).toHaveBeenCalledTimes(2);
  } finally {
    log.mockRestore();
  }
});

test("rejects a manifest without the bundled server version", async () => {
  const context = extensionContext();
  context.extension.packageJSON = {};

  await expect(activate(context)).rejects.toThrow(
    "Missing bundled CSS language server version in the extension manifest",
  );
  expect(mocks.start).not.toHaveBeenCalled();
});

test("propagates client startup failures without registering the formatter", async () => {
  const failure = new Error("language server failed to start");
  mocks.start.mockRejectedValueOnce(failure);
  const context = extensionContext();

  await expect(activate(context)).rejects.toBe(failure);
  expect(mocks.onChange).not.toHaveBeenCalled();
  expect(context.subscriptions).toEqual([]);

  await deactivate();

  expect(mocks.stop).toHaveBeenCalledOnce();
});
