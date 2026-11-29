import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { pathToFileURL } from "node:url";

import { expect, test, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
  type Connection,
  type MessageConnection,
} from "vscode-languageserver/node";

import { startLanguageServer } from "../src/server.ts";

const transport = vi.hoisted(() => ({
  streams: null as null | {
    input: PassThrough;
    output: PassThrough;
  },
  server: null as null | Connection,
}));

vi.mock(import("vscode-languageserver/node"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createConnection: () => {
      if (!transport.streams) throw new Error("Missing test transport");
      const { input, output } = transport.streams;
      const server = actual.createConnection(
        actual.ProposedFeatures.all,
        new actual.StreamMessageReader(input),
        new actual.StreamMessageWriter(output),
      );
      transport.server = server;
      return server;
    },
  };
});

async function checkMissingDocument(client: MessageConnection): Promise<void> {
  const missing = {
    textDocument: { uri: "file:///missing.css" },
    position: { line: 0, character: 0 },
  };
  await expect(client.sendRequest("textDocument/hover", missing)).resolves.toBeNull();
  await expect(client.sendRequest("textDocument/completion", missing)).resolves.toEqual([]);
  await expect(client.sendRequest("textDocument/definition", missing)).resolves.toBeNull();
  await expect(client.sendRequest("textDocument/semanticTokens/full", missing)).resolves.toEqual({
    data: [],
  });
  await expect(
    client.sendRequest("textDocument/inlayHint", {
      ...missing,
      range: { start: missing.position, end: missing.position },
    }),
  ).resolves.toEqual([]);
}

async function checkCompletion(client: MessageConnection, dir: string): Promise<void> {
  const uri = pathToFileURL(join(dir, "completion.css")).href;
  await client.sendNotification("textDocument/didOpen", {
    textDocument: {
      uri,
      languageId: "css",
      version: 1,
      text: "/**\n * @pa\n */\n.button {}",
    },
  });
  const completions = await client.sendRequest<Array<{ label: string }>>(
    "textDocument/completion",
    { textDocument: { uri }, position: { line: 1, character: 6 } },
  );
  expect(completions.map((item) => item.label)).toContain("@part");
  await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
}

async function checkHintsAndActions(client: MessageConnection, uri: string): Promise<void> {
  const range = { start: { line: 0, character: 0 }, end: { line: 5, character: 0 } };
  const hints = await client.sendRequest<Array<{ label: string }>>("textDocument/inlayHint", {
    textDocument: { uri },
    range,
  });
  expect(hints.length).toBeGreaterThan(0);
  await expect(
    client.sendRequest("textDocument/inlayHint", {
      textDocument: { uri },
      range: { start: { line: 0, character: 0 }, end: { line: 1, character: 0 } },
    }),
  ).resolves.toEqual([]);
  await expect(
    client.sendRequest("textDocument/codeAction", {
      textDocument: { uri },
      range,
      context: { diagnostics: [] },
    }),
  ).resolves.toEqual([]);
  await expect(
    client.sendRequest("textDocument/codeAction", {
      textDocument: { uri },
      range,
      context: {
        diagnostics: [
          {
            range,
            message: "Deprecated",
            code: "deprecated-modifier",
            data: { replace: "button--new" },
          },
        ],
      },
    }),
  ).resolves.toMatchObject([
    { kind: "quickfix", edit: { changes: { [uri]: [{ range, newText: "button--new" }] } } },
  ]);
}

function disposeServer(client: MessageConnection, dir: string): void {
  client.dispose();
  transport.server?.dispose();
  transport.streams?.input.destroy();
  transport.streams?.output.destroy();
  transport.server = null;
  transport.streams = null;
  rmSync(dir, { recursive: true, force: true });
}

test("the source server handles LSP requests and document lifecycle over streams", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const file = join(dir, "button.css");
  const css =
    "/** @component button\n * @summary Primary action.\n * @cssproperty --button-color - Color.\n */\n.button { color: var(--button-color); }";
  writeFileSync(file, css);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const diagnosticUris: string[] = [];
  client.onNotification("textDocument/publishDiagnostics", (params: { uri: string }) => {
    diagnosticUris.push(params.uri);
  });
  client.listen();
  const uri = pathToFileURL(file).href;
  try {
    const initialized = await client.sendRequest<{ capabilities: { hoverProvider: boolean } }>(
      "initialize",
      {
        processId: null,
        rootUri: pathToFileURL(dir).href,
        capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
      },
    );
    expect(initialized.capabilities.hoverProvider).toBe(true);
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "css", version: 1, text: css },
    });

    const hover = await client.sendRequest<{ contents: { value: string } }>("textDocument/hover", {
      textDocument: { uri },
      position: { line: 4, character: 2 },
    });
    expect(hover.contents.value).toContain("Primary action.");
    const definition = await client.sendRequest<{ uri: string }>("textDocument/definition", {
      textDocument: { uri },
      position: { line: 4, character: 2 },
    });
    expect(definition.uri).toBe(uri);
    const tokens = await client.sendRequest<{ data: number[] }>(
      "textDocument/semanticTokens/full",
      {
        textDocument: { uri },
      },
    );
    expect(tokens.data.length).toBeGreaterThan(0);
    await checkHintsAndActions(client, uri);

    const diagnosticsBeforeChange = diagnosticUris.length;
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri, version: 2 },
      contentChanges: [{ text: css.replace("Primary action.", "Updated action.") }],
    });
    const updated = await client.sendRequest<{ contents: { value: string } }>(
      "textDocument/hover",
      {
        textDocument: { uri },
        position: { line: 4, character: 2 },
      },
    );
    expect(updated.contents.value).toContain("Updated action.");
    await vi.waitFor(() => expect(diagnosticUris.length).toBeGreaterThan(diagnosticsBeforeChange));
    const diagnosticsBeforeRefresh = diagnosticUris.length;
    await client.sendNotification("textDocument/didSave", { textDocument: { uri } });
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri, type: 2 }],
    });
    await vi.waitFor(() => expect(diagnosticUris.length).toBeGreaterThan(diagnosticsBeforeRefresh));

    await checkCompletion(client, dir);
    await checkMissingDocument(client);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server applies workspace settings and registers watchers", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-settings-"));
  const uri = pathToFileURL(dir).href;
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const configurations: unknown[] = [];
  const registrations: unknown[] = [];
  client.onRequest("workspace/configuration", (params) => {
    configurations.push(params);
    return [{ include: ["**/*.css"], editor: { providerDiscovery: false } }];
  });
  client.onRequest("client/registerCapability", (params) => {
    registrations.push(params);
    return null;
  });
  client.onRequest("client/unregisterCapability", () => null);
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: uri,
      capabilities: {
        workspace: {
          configuration: true,
          workspaceFolders: true,
          didChangeWatchedFiles: { dynamicRegistration: true },
        },
      },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() => {
      expect(configurations.length).toBeGreaterThan(0);
      expect(registrations.length).toBeGreaterThan(0);
    });
    await client.sendNotification("workspace/didChangeConfiguration", { settings: {} });
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(1));
    await client.sendNotification("workspace/didChangeWorkspaceFolders", {
      event: { removed: [{ uri, name: "root" }], added: [{ uri, name: "root" }] },
    });
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(2));
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});
