import { rmSync } from "node:fs";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { pathToFileURL } from "node:url";

import { expect, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-languageserver/node";
import type { ClientCapabilities, Connection, MessageConnection } from "vscode-languageserver/node";

import { lintFiles } from "../../../packages/cli/src/index.ts";
import type { startLanguageServer as StartLanguageServer } from "../src/server.ts";
import type { LspDiagnostic } from "../src/service.ts";

const transport: {
  streams: { input: PassThrough; output: PassThrough } | null;
  server: Connection | null;
} = vi.hoisted(() => ({
  streams: null as null | {
    input: PassThrough;
    output: PassThrough;
  },
  server: null as null | Connection,
}));
export { transport };

export function expectDiagnosticPresence(
  diagnostics: ReadonlyArray<{ code?: string }> | undefined,
  code: string,
  expected: boolean,
): void {
  expect(diagnostics?.some((diagnostic) => diagnostic.code === code) ?? false).toBe(expected);
}

export function expectProviderDiagnosticState(
  diagnostics: ReadonlyArray<{ code?: string }> | undefined,
  providerLoaded: boolean,
): void {
  expectDiagnosticPresence(diagnostics, "structure-unknown-selector", providerLoaded);
  expectDiagnosticPresence(diagnostics, "reference-not-found", providerLoaded);
  expectDiagnosticPresence(diagnostics, "missing-membership-reciprocity", providerLoaded);
}

export function expectMatchingCliReference(
  diagnostics: readonly LspDiagnostic[] | undefined,
  dir: string,
): void {
  const cli = lintFiles(["child.css"], dir)[0].violations.find(
    (violation) => violation.rule === "reference-not-found",
  );
  if (!cli?.span) throw new Error("Missing CLI reference diagnostic span");

  expect(diagnostics?.find((diagnostic) => diagnostic.code === cli.rule)).toMatchObject({
    message: cli.message,
    severity: cli.severity === "error" ? 1 : 2,
    range: {
      start: { line: cli.span.start.line - 1, character: cli.span.start.column - 1 },
      end: { line: cli.span.end.line - 1, character: cli.span.end.column - 1 },
    },
  });
}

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

/* oxlint-disable node/no-top-level-await -- The server must load after the transport mock is installed. */
const startLanguageServer: typeof StartLanguageServer = (await import("../src/server.ts"))
  .startLanguageServer;
/* oxlint-enable node/no-top-level-await */

export function createTestClient(
  ...args: Parameters<typeof StartLanguageServer>
): MessageConnection {
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer(...args);
  return createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
}

export async function initializeTestWorkspace(
  client: MessageConnection,
  dir: string,
  options: { capabilities?: ClientCapabilities; initializationOptions?: unknown } = {},
): Promise<void> {
  await client.sendRequest("initialize", {
    processId: null,
    rootUri: pathToFileURL(dir).href,
    capabilities: {},
    ...options,
  });
}

export function watchedFileChange(path: string): { changes: [{ uri: string; type: 2 }] } {
  return { changes: [{ uri: pathToFileURL(path).href, type: 2 }] };
}

export async function openTestCssDocument(
  client: MessageConnection,
  uri: string,
  text: string,
): Promise<void> {
  await client.sendNotification("textDocument/didOpen", {
    textDocument: { uri, languageId: "css", version: 1, text },
  });
}

export async function closeDocumentAndShutdown(
  client: MessageConnection,
  uri: string,
): Promise<void> {
  await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
  await client.sendRequest("shutdown");
}

export async function checkMissingDocument(client: MessageConnection): Promise<void> {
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

export async function checkCompletion(client: MessageConnection, dir: string): Promise<void> {
  const uri = pathToFileURL(join(dir, "completion.css")).href;
  await openTestCssDocument(client, uri, "/**\n * @pa\n */\n.button {}");
  const completions = await client.sendRequest<Array<{ label: string }>>(
    "textDocument/completion",
    { textDocument: { uri }, position: { line: 1, character: 6 } },
  );

  expect(completions.map((item) => item.label)).toContain("@part");

  await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
}

export async function checkHintsAndActions(client: MessageConnection, uri: string): Promise<void> {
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
  await expect(
    client.sendRequest("textDocument/codeAction", {
      textDocument: { uri },
      range,
      context: { diagnostics: [{ range, message: "Invalid replacement", data: { replace: 3 } }] },
    }),
  ).rejects.toThrow("cssdoc diagnostic replacement must be a string");
}

export function disposeServer(client: MessageConnection, dir: string): void {
  client.dispose();
  transport.server?.dispose();
  transport.streams?.input.destroy();
  transport.streams?.output.destroy();
  transport.server = null;
  transport.streams = null;
  rmSync(dir, { recursive: true, force: true });
}
