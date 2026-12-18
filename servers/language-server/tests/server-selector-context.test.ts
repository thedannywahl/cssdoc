import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { pathToFileURL } from "node:url";

import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { expect, test, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-languageserver/node";

import { disposeServer, startLanguageServer, transport } from "./server-fixture.ts";

test("language server publishes configured undocumented selector diagnostics", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-selector-diagnostic-"));
  const file = join(dir, "card.ts");
  const text =
    "const Button = styled.button`color:red;`;\nconst Card = styled.div`${Button}:hover .card {}`;";
  writeFileSync(file, text);
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({ configVersion: 1, rules: { "undocumented-template-selector": "error" } }),
  );
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer(createBabelEmbeddedOptions);
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const uri = pathToFileURL(file).href;
  let diagnostics: Array<{ code?: string; severity: number }> | undefined;
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string; severity: number }> }) => {
      if (params.uri === uri) diagnostics = params.diagnostics;
    },
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "typescript", version: 1, text },
    });
    await vi.waitFor(() =>
      expect(diagnostics).toContainEqual(
        expect.objectContaining({ code: "undocumented-template-selector", severity: 1 }),
      ),
    );
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("standalone language server navigates local selector interpolations", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-standalone-selector-"));
  const file = join(dir, "card.ts");
  const text = [
    "/** @component button - Local action. */",
    "const Button = styled.button`.button {}`;",
    "/** @component card */",
    "const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\n");
  writeFileSync(file, text);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer(createBabelEmbeddedOptions);
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  const uri = pathToFileURL(file).href;
  const position = { line: 3, character: text.split("\n")[3].indexOf("${Button}") + 3 };
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "typescript", version: 1, text },
    });
    const hover = await client.sendRequest<{ contents: { value: string } } | null>(
      "textDocument/hover",
      { textDocument: { uri }, position },
    );
    const definition = await client.sendRequest<{ uri: string } | null>("textDocument/definition", {
      textDocument: { uri },
      position,
    });

    expect(hover?.contents.value).toContain("Local action.");
    expect(definition?.uri).toBe(uri);

    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});
