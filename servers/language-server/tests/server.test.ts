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

test("the source server handles LSP requests and document lifecycle over streams", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const file = join(dir, "button.css");
  const css = "/** @component button\n * @summary Primary action.\n */\n.button {}";
  writeFileSync(file, css);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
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
      position: { line: 3, character: 2 },
    });
    expect(hover.contents.value).toContain("Primary action.");
    const definition = await client.sendRequest<{ uri: string }>("textDocument/definition", {
      textDocument: { uri },
      position: { line: 3, character: 2 },
    });
    expect(definition.uri).toBe(uri);
    const tokens = await client.sendRequest<{ data: number[] }>(
      "textDocument/semanticTokens/full",
      {
        textDocument: { uri },
      },
    );
    expect(tokens.data.length).toBeGreaterThan(0);
    const range = { start: { line: 0, character: 0 }, end: { line: 4, character: 0 } };
    await expect(
      client.sendRequest("textDocument/inlayHint", { textDocument: { uri }, range }),
    ).resolves.toEqual([]);
    await expect(
      client.sendRequest("textDocument/codeAction", {
        textDocument: { uri },
        range,
        context: { diagnostics: [] },
      }),
    ).resolves.toEqual([]);

    await checkCompletion(client, dir);
    await checkMissingDocument(client);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    client.dispose();
    transport.server?.dispose();
    transport.streams.input.destroy();
    transport.streams.output.destroy();
    transport.server = null;
    transport.streams = null;
    rmSync(dir, { recursive: true, force: true });
  }
});
