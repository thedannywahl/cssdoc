import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

import { CssDocConfigFile } from "@cssdoc/config";
import * as configApi from "@cssdoc/config";
import { CSSDOC_MODEL_SCHEMA_VERSION } from "@cssdoc/core";
import { expect, test, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
  type Connection,
  type MessageConnection,
} from "vscode-languageserver/node";

import { lintFiles } from "../../../packages/cli/src/index.ts";
import { startLanguageServer } from "../src/server.ts";
import type { LspDiagnostic } from "../src/service.ts";

const transport = vi.hoisted(() => ({
  streams: null as null | {
    input: PassThrough;
    output: PassThrough;
  },
  server: null as null | Connection,
}));

function expectDiagnosticPresence(
  diagnostics: ReadonlyArray<{ code?: string }> | undefined,
  code: string,
  expected: boolean,
): void {
  expect(diagnostics?.some((diagnostic) => diagnostic.code === code) ?? false).toBe(expected);
}

function expectProviderDiagnosticState(
  diagnostics: ReadonlyArray<{ code?: string }> | undefined,
  providerLoaded: boolean,
): void {
  expectDiagnosticPresence(diagnostics, "structure-unknown-selector", providerLoaded);
  expectDiagnosticPresence(diagnostics, "reference-not-found", providerLoaded);
  expectDiagnosticPresence(diagnostics, "missing-membership-reciprocity", providerLoaded);
}

function expectMatchingCliReference(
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
  await expect(
    client.sendRequest("textDocument/codeAction", {
      textDocument: { uri },
      range,
      context: { diagnostics: [{ range, message: "Invalid replacement", data: { replace: 3 } }] },
    }),
  ).rejects.toThrow("cssdoc diagnostic replacement must be a string");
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

test("loads each governing config once per rebuild and reloads after a watched change", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const config = join(dir, "cssdoc.json");
  writeFileSync(config, '{"configVersion": 1}');
  for (const name of ["first", "second"]) {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, "style.css"), `/** @component ${name} */ .${name} {}`);
  }
  const loadFile = vi.spyOn(CssDocConfigFile, "loadFile");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    expect(loadFile).toHaveBeenCalledOnce();
    await client.sendNotification("initialized", {});
    writeFileSync(config, '{"configVersion": 1, "rules": {"missing-summary": "warn"}}');
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(config).href, type: 2 }],
    });
    await vi.waitFor(() => expect(loadFile).toHaveBeenCalledTimes(2));
    await client.sendRequest("shutdown");
  } finally {
    loadFile.mockRestore();
    disposeServer(client, dir);
  }
});

test("project diagnostics resolve source-qualified references against unsaved sibling documents", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-lsp-"));
  const child = join(dir, "child.css");
  const base = join(dir, "base.css");
  const childUri = pathToFileURL(child).href;
  const baseUri = pathToFileURL(base).href;
  const childText =
    '/** @component child\n * @extends source("base.css")::component:base\n */\n.child {}';
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.css"]}');
  writeFileSync(child, childText);
  writeFileSync(base, "/** @component base */\n.base {}");
  const projectLoader = configApi.createProjectLoader();
  const forget = vi.spyOn(projectLoader, "forgetOverride");
  const createLoader = vi.spyOn(configApi, "createProjectLoader").mockReturnValue(projectLoader);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const publications: LspDiagnostic[][] = [];
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: (typeof publications)[number] }) => {
      if (params.uri === childUri) publications.push(params.diagnostics);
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
      textDocument: { uri: childUri, languageId: "css", version: 1, text: childText },
    });
    await vi.waitFor(() => expect(publications.length).toBeGreaterThan(0));
    expectDiagnosticPresence(publications.at(-1), "reference-not-found", false);
    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: baseUri,
        languageId: "css",
        version: 1,
        text: "/** @component renamed */\n.renamed {}",
      },
    });
    await vi.waitFor(() =>
      expectDiagnosticPresence(publications.at(-1), "reference-not-found", true),
    );
    writeFileSync(base, "/** @component renamed */\n.renamed {}");
    expectMatchingCliReference(publications.at(-1), dir);
    writeFileSync(base, "/** @component base */\n.base {}");
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: baseUri } });
    await vi.waitFor(() =>
      expectDiagnosticPresence(publications.at(-1), "reference-not-found", false),
    );
    expect(forget).toHaveBeenCalledWith(base);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: childUri } });
    await client.sendRequest("shutdown");
  } finally {
    createLoader.mockRestore();
    forget.mockRestore();
    disposeServer(client, dir);
  }
});

test("content refresh skips discovery while a queued watched change still discovers", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-refresh-discovery-"));
  const base = join(dir, "base.css");
  const child = join(dir, "child.css");
  const baseUri = pathToFileURL(base).href;
  const childUri = pathToFileURL(child).href;
  const baseText = "/** @component base */\n.base {}";
  const childText =
    '/** @component child\n * @extends source("base.css")::component:base\n */\n.child {}';
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.css"]}');
  writeFileSync(base, baseText);
  writeFileSync(child, childText);
  const discover = vi.spyOn(configApi, "discoverProjectSources");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const publications: LspDiagnostic[][] = [];
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: LspDiagnostic[] }) => {
      if (params.uri === childUri) publications.push(params.diagnostics);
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
      textDocument: { uri: childUri, languageId: "css", version: 1, text: childText },
    });
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri: baseUri, languageId: "css", version: 1, text: baseText },
    });
    await vi.waitFor(() => expect(publications.length).toBeGreaterThanOrEqual(2));
    discover.mockClear();
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri: baseUri, version: 2 },
      contentChanges: [{ text: "/** @component renamed */\n.renamed {}" }],
    });
    await vi.waitFor(() =>
      expectDiagnosticPresence(publications.at(-1), "reference-not-found", true),
    );
    expect(discover).not.toHaveBeenCalled();

    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: baseUri, type: 2 }],
    });
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri: baseUri, version: 3 },
      contentChanges: [{ text: baseText }],
    });
    await vi.waitFor(() =>
      expect(discover).toHaveBeenCalledWith(
        expect.objectContaining({ filePath: join(dir, "cssdoc.json") }),
      ),
    );
    await vi.waitFor(() =>
      expectDiagnosticPresence(publications.at(-1), "reference-not-found", false),
    );
    await client.sendRequest("shutdown");
  } finally {
    discover.mockRestore();
    disposeServer(client, dir);
  }
});

test("saving unrelated documents skips discovery but sources and providers refresh", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-save-discovery-"));
  const configPath = join(dir, "cssdoc.json");
  const unrelated = pathToFileURL(join(dir, "page.js")).href;
  const newPath = join(dir, "new.css");
  const newUri = pathToFileURL(newPath).href;
  const providerUri = pathToFileURL(join(dir, "vendor.css")).href;
  writeFileSync(
    configPath,
    '{"configVersion": 1, "sources": ["new*.css"], "providers": [{"id": "ui", "path": "./vendor.css"}]}',
  );
  writeFileSync(join(dir, "vendor.css"), "/** @component widget */ .widget {}");
  const discover = vi.spyOn(configApi, "discoverProjectSources");
  const resolve = vi.spyOn(configApi, "resolveProviders");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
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
      textDocument: { uri: unrelated, languageId: "javascript", version: 1, text: "const x = 1;" },
    });
    await delay(400);
    discover.mockClear();
    await client.sendNotification("textDocument/didSave", { textDocument: { uri: unrelated } });
    await delay(400);
    expect(discover).not.toHaveBeenCalled();

    const text = "/** @component card */ .card {}";
    writeFileSync(newPath, text);
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri: newUri, languageId: "css", version: 1, text },
    });
    await delay(400);
    discover.mockClear();
    await client.sendNotification("textDocument/didSave", { textDocument: { uri: newUri } });
    await vi.waitFor(() =>
      expect(discover).toHaveBeenCalledWith(expect.objectContaining({ filePath: configPath })),
    );

    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: providerUri,
        languageId: "css",
        version: 1,
        text: "/** @component widget */ .widget {}",
      },
    });
    await delay(400);
    discover.mockClear();
    await client.sendNotification("textDocument/didSave", { textDocument: { uri: providerUri } });
    await vi.waitFor(() =>
      expect(discover).toHaveBeenCalledWith(expect.objectContaining({ filePath: configPath })),
    );
    resolve.mockClear();
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: providerUri, type: 2 }],
    });
    await vi.waitFor(() =>
      expect(resolve).toHaveBeenCalledWith(
        expect.objectContaining({ filePath: configPath }),
        expect.anything(),
      ),
    );
    await client.sendRequest("shutdown");
  } finally {
    discover.mockRestore();
    resolve.mockRestore();
    disposeServer(client, dir);
  }
});

test("saving unrelated JSON skips discovery but saving an extended config reloads it", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-json-save-"));
  const configPath = join(dir, "cssdoc.json");
  const basePath = join(dir, "base.json");
  const unrelatedUri = pathToFileURL(join(dir, "data.json")).href;
  const baseUri = pathToFileURL(basePath).href;
  writeFileSync(configPath, '{"configVersion": 1, "extends": ["./base.json"]}');
  writeFileSync(basePath, '{"configVersion": 1}');
  const discover = vi.spyOn(configApi, "discoverProjectSources");
  const loadFile = vi.spyOn(CssDocConfigFile, "loadFile");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await Promise.all(
      [unrelatedUri, baseUri].map((uri) =>
        client.sendNotification("textDocument/didOpen", {
          textDocument: { uri, languageId: "json", version: 1, text: "{}" },
        }),
      ),
    );
    await delay(400);
    discover.mockClear();
    loadFile.mockClear();
    await client.sendNotification("textDocument/didSave", { textDocument: { uri: unrelatedUri } });
    await delay(400);
    expect(discover).not.toHaveBeenCalled();
    expect(loadFile).not.toHaveBeenCalled();

    await client.sendNotification("textDocument/didSave", { textDocument: { uri: baseUri } });
    await vi.waitFor(() => expect(loadFile).toHaveBeenCalledWith(configPath));
    expect(discover).toHaveBeenCalledWith(expect.objectContaining({ filePath: configPath }));
    await client.sendRequest("shutdown");
  } finally {
    discover.mockRestore();
    loadFile.mockRestore();
    disposeServer(client, dir);
  }
});

test("content refresh rebuilds only the affected project scope", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-refresh-scope-"));
  const alphaDir = join(dir, "alpha");
  const betaDir = join(dir, "beta");
  mkdirSync(alphaDir);
  mkdirSync(betaDir);
  const alphaConfig = join(alphaDir, "cssdoc.json");
  const betaConfig = join(betaDir, "cssdoc.json");
  const alpha = join(alphaDir, "style.css");
  const beta = join(betaDir, "style.css");
  const alphaUri = pathToFileURL(alpha).href;
  const betaUri = pathToFileURL(beta).href;
  const alphaText = "/** @component alpha */\n.alpha {}";
  const betaText = "/** @component beta */\n.beta {}";
  writeFileSync(alphaConfig, '{"configVersion": 1, "sources": ["*.css"]}');
  writeFileSync(betaConfig, '{"configVersion": 1, "sources": ["*.css"]}');
  writeFileSync(alpha, alphaText);
  writeFileSync(beta, betaText);
  const resolve = vi.spyOn(configApi, "resolveProviders");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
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
      textDocument: { uri: alphaUri, languageId: "css", version: 1, text: alphaText },
    });
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri: betaUri, languageId: "css", version: 1, text: betaText },
    });
    await vi.waitFor(() =>
      expect(resolve).toHaveBeenCalledWith(expect.anything(), expect.anything()),
    );
    await delay(250);
    resolve.mockClear();

    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri: alphaUri, version: 2 },
      contentChanges: [{ text: "/** @component alpha-updated */\n.alpha-updated {}" }],
    });
    await vi.waitFor(() =>
      expect(resolve).toHaveBeenCalledWith(
        expect.objectContaining({ filePath: alphaConfig }),
        expect.anything(),
      ),
    );
    expect(resolve.mock.calls.map(([config]) => config.filePath)).toEqual([alphaConfig]);
    await client.sendRequest("shutdown");
  } finally {
    resolve.mockRestore();
    disposeServer(client, dir);
  }
});

test.each(["save", "watch"])(
  "known config %s rebuilds only dependent project scopes",
  async (event) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-scope-"));
    const alphaDir = join(dir, "alpha");
    const betaDir = join(dir, "beta");
    mkdirSync(alphaDir);
    mkdirSync(betaDir);
    const base = join(dir, "base.json");
    const alphaConfig = join(alphaDir, "cssdoc.json");
    const betaConfig = join(betaDir, "cssdoc.json");
    writeFileSync(base, '{"configVersion": 1}');
    writeFileSync(alphaConfig, '{"configVersion": 1, "extends": ["../base.json"], "sources": []}');
    writeFileSync(betaConfig, '{"configVersion": 1, "sources": []}');
    const resolve = vi.spyOn(configApi, "resolveProviders");
    transport.streams = { input: new PassThrough(), output: new PassThrough() };
    startLanguageServer();
    const client = createMessageConnection(
      new StreamMessageReader(transport.streams.output),
      new StreamMessageWriter(transport.streams.input),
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
        textDocument: {
          uri: pathToFileURL(base).href,
          languageId: "json",
          version: 1,
          text: '{"configVersion": 1}',
        },
      });
      await delay(400);
      resolve.mockClear();
      writeFileSync(base, '{"configVersion": 1, "rules": {"missing-summary": "warn"}}');
      if (event === "save") {
        await client.sendNotification("textDocument/didSave", {
          textDocument: { uri: pathToFileURL(base).href },
        });
      } else {
        await client.sendNotification("workspace/didChangeWatchedFiles", {
          changes: [{ uri: pathToFileURL(base).href, type: 2 }],
        });
      }
      await vi.waitFor(() =>
        expect(resolve).toHaveBeenCalledWith(
          expect.objectContaining({ filePath: alphaConfig }),
          expect.anything(),
        ),
      );
      expect(resolve.mock.calls.map(([config]) => config.filePath)).not.toContain(betaConfig);

      resolve.mockClear();
      const newConfig = join(dir, "cssdoc.json");
      writeFileSync(newConfig, '{"configVersion": 1, "sources": []}');
      await client.sendNotification("workspace/didChangeWatchedFiles", {
        changes: [{ uri: pathToFileURL(newConfig).href, type: 1 }],
      });
      await vi.waitFor(() =>
        expect(resolve).toHaveBeenCalledWith(
          expect.objectContaining({ filePath: betaConfig }),
          expect.anything(),
        ),
      );
      await client.sendRequest("shutdown");
    } finally {
      resolve.mockRestore();
      disposeServer(client, dir);
    }
  },
);

test.each(["css", "json"])(
  "%s provider changes rebuild dependent scopes without rebuilding unrelated projects",
  async (extension) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-scope-"));
    const alphaDir = join(dir, "alpha");
    const betaDir = join(dir, "beta");
    mkdirSync(alphaDir);
    mkdirSync(betaDir);
    const alphaConfig = join(alphaDir, "cssdoc.json");
    const betaConfig = join(betaDir, "cssdoc.json");
    const provider = join(alphaDir, `vendor.${extension}`);
    const providerUri = pathToFileURL(provider).href;
    const providerText =
      extension === "css"
        ? "/** @component widget */ .widget {}"
        : JSON.stringify({ modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries: [] });
    writeFileSync(
      alphaConfig,
      JSON.stringify({
        configVersion: 1,
        sources: [],
        providers: [{ id: "ui", path: `./vendor.${extension}` }],
      }),
    );
    writeFileSync(betaConfig, '{"configVersion": 1, "sources": []}');
    writeFileSync(provider, providerText);
    const resolve = vi.spyOn(configApi, "resolveProviders");
    transport.streams = { input: new PassThrough(), output: new PassThrough() };
    startLanguageServer();
    const client = createMessageConnection(
      new StreamMessageReader(transport.streams.output),
      new StreamMessageWriter(transport.streams.input),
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
        textDocument: { uri: providerUri, languageId: extension, version: 1, text: providerText },
      });
      await delay(400);
      const expectRefresh = async (method: string, params: object): Promise<void> => {
        resolve.mockClear();
        await client.sendNotification(method, params);
        await vi.waitFor(() =>
          expect(resolve).toHaveBeenCalledWith(
            expect.objectContaining({ filePath: alphaConfig }),
            expect.anything(),
          ),
        );
        expect(resolve.mock.calls.map(([config]) => config.filePath)).not.toContain(betaConfig);
      };
      await expectRefresh("textDocument/didSave", { textDocument: { uri: providerUri } });
      await expectRefresh("workspace/didChangeWatchedFiles", {
        changes: [{ uri: providerUri, type: 2 }],
      });
      await client.sendRequest("shutdown");
    } finally {
      resolve.mockRestore();
      disposeServer(client, dir);
    }
  },
);

test("package provider changes refresh only consumers and register the resolved input", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-package-provider-scope-"));
  const alphaDir = join(dir, "alpha");
  const betaDir = join(dir, "beta");
  const packageDir = join(dir, "node_modules", "vendor");
  mkdirSync(alphaDir);
  mkdirSync(betaDir);
  mkdirSync(packageDir, { recursive: true });
  const provider = join(packageDir, "model.css");
  writeFileSync(join(packageDir, "package.json"), '{"name":"vendor","main":"model.css"}');
  writeFileSync(provider, "/** @component widget */ .widget {}");
  const alphaConfig = join(alphaDir, "cssdoc.json");
  const betaConfig = join(betaDir, "cssdoc.json");
  writeFileSync(alphaConfig, '{"configVersion":1,"sources":[],"providers":[{"path":"vendor"}]}');
  writeFileSync(betaConfig, '{"configVersion":1,"sources":[]}');
  const resolve = vi.spyOn(configApi, "resolveProviders");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const registrations: unknown[] = [];
  client.onRequest("client/registerCapability", (params) => {
    registrations.push(params);
    return null;
  });
  client.onRequest("client/unregisterCapability", () => null);
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {
        workspace: {
          didChangeWatchedFiles: { dynamicRegistration: true, relativePatternSupport: true },
        },
      },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() =>
      expect(JSON.stringify(registrations)).toContain(pathToFileURL(realpathSync(packageDir)).href),
    );
    expect(JSON.stringify(registrations)).toContain("model.css");
    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: pathToFileURL(provider).href,
        languageId: "css",
        version: 1,
        text: "/** @component widget */ .widget {}",
      },
    });
    await delay(250);
    const expectRefresh = async (method: string, params: object): Promise<void> => {
      resolve.mockClear();
      await client.sendNotification(method, params);
      await vi.waitFor(() =>
        expect(resolve).toHaveBeenCalledWith(
          expect.objectContaining({ filePath: alphaConfig }),
          expect.anything(),
        ),
      );
      expect(resolve.mock.calls.map(([config]) => config.filePath)).not.toContain(betaConfig);
    };
    writeFileSync(provider, "/** @component updated */ .updated {}");
    await expectRefresh("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(provider).href, type: 2 }],
    });
    await expectRefresh("textDocument/didSave", {
      textDocument: { uri: pathToFileURL(provider).href },
    });
    await client.sendRequest("shutdown");
  } finally {
    resolve.mockRestore();
    disposeServer(client, dir);
  }
});

test("unselected documents use an incomplete reference scope", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-lsp-unselected-"));
  const file = join(dir, "outside.css");
  const uri = pathToFileURL(file).href;
  const text = "/** @component child\n * @extends missing\n */\n.child {}";
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "sources": []}');
  writeFileSync(file, text);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  let diagnostics: Array<{ code?: string }> | undefined;
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string }> }) => {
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
      textDocument: { uri, languageId: "css", version: 1, text },
    });
    await vi.waitFor(() => expect(diagnostics).toBeDefined());
    expectDiagnosticPresence(diagnostics, "reference-not-found", false);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("hover links inherited provider prose using the consumer's configured prefix", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-hover-reference-"));
  const uri = pathToFileURL(join(dir, "page.html")).href;
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({
      configVersion: 1,
      sources: ["consumer.css"],
      providers: [{ id: "ui", path: "./provider.css", baseHref: "https://example.test/docs/" }],
    }),
  );
  writeFileSync(
    join(dir, "consumer.css"),
    "/** @component child\n * @extends provider(ui)::component:base\n */ .child {}",
  );
  writeFileSync(
    join(dir, "provider.css"),
    "/** @component base - See {@link component:button | Button}. */ .base {}\n/** @component button */ .button {}",
  );
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "html", version: 1, text: '<div class="child"></div>' },
    });
    const hover = await client.sendRequest<{ contents: { value: string } }>("textDocument/hover", {
      textDocument: { uri },
      position: { line: 0, character: 13 },
    });
    expect(hover.contents.value).toContain("[Button](https://example.test/docs/button.md)");
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("editor indexes follow configured source globs and retain per-file definitions", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-lsp-discovery-"));
  const source = join(dir, "card.scss");
  const embedded = join(dir, "panel.vue");
  const hostUri = pathToFileURL(join(dir, "example.html")).href;
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.scss", "*.vue"]}');
  writeFileSync(source, "$tone: red;\n/** @component card - Card. */\n.card { color: $tone; }");
  writeFileSync(
    embedded,
    '<template><div /></template>\n<style lang="scss">\n$tone: red;\n/** @component panel - Panel. */\n.panel { color: $tone; }\n</style>',
  );
  writeFileSync(join(dir, "excluded.css"), "/** @component excluded - Excluded. */ .excluded {}");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: hostUri,
        languageId: "html",
        version: 1,
        text: '<div class="card"></div>\n<div class="excluded"></div>\n<div class="panel"></div>',
      },
    });
    const position = { line: 0, character: 13 };
    const request = { textDocument: { uri: hostUri }, position };
    const hover = await client.sendRequest<{ contents: { value: string } }>(
      "textDocument/hover",
      request,
    );
    expect(hover.contents.value).toContain("Card.");
    const definition = await client.sendRequest<{ uri: string }>(
      "textDocument/definition",
      request,
    );
    expect(definition.uri).toBe(pathToFileURL(source).href);
    const excluded = await client.sendRequest("textDocument/hover", {
      textDocument: { uri: hostUri },
      position: { line: 1, character: 14 },
    });
    expect(excluded).toBeNull();
    const embeddedDefinition = await client.sendRequest<{
      uri: string;
      range: { start: { line: number } };
    }>("textDocument/definition", {
      textDocument: { uri: hostUri },
      position: { line: 2, character: 14 },
    });
    expect(embeddedDefinition).toMatchObject({
      uri: pathToFileURL(embedded).href,
      range: { start: { line: 4 } },
    });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: hostUri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("documents without a governing config do not acquire a workspace-wide index", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-unconfigured-lsp-"));
  writeFileSync(join(dir, "card.css"), "/** @component card - Card. */ .card {}");
  const uri = pathToFileURL(join(dir, "example.html")).href;
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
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
      textDocument: { uri, languageId: "html", version: 1, text: '<div class="card"></div>' },
    });
    await expect(
      client.sendRequest("textDocument/hover", {
        textDocument: { uri },
        position: { line: 0, character: 13 },
      }),
    ).resolves.toBeNull();
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("nested projects do not resolve records from their parent project", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-nested-lsp-"));
  const nested = join(dir, "nested");
  const empty = join(nested, "empty");
  mkdirSync(empty, { recursive: true });
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(join(dir, "outer.css"), "/** @component outer - Outer. */ .outer {}");
  writeFileSync(join(nested, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(join(empty, "cssdoc.json"), '{"configVersion": 1, "sources": []}');
  writeFileSync(join(nested, "inner.css"), "/** @component inner - Inner. */ .inner {}");
  const uri = pathToFileURL(join(nested, "example.html")).href;
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      initializationOptions: { providerDiscovery: false },
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri,
        languageId: "html",
        version: 1,
        text: '<div class="outer"></div>\n<div class="inner"></div>',
      },
    });
    const request = (line: number) => ({
      textDocument: { uri },
      position: { line, character: 13 },
    });
    await expect(client.sendRequest("textDocument/hover", request(0))).resolves.toBeNull();
    const hover = await client.sendRequest<{ contents: { value: string } }>(
      "textDocument/hover",
      request(1),
    );
    expect(hover.contents.value).toContain("Inner.");
    const emptyUri = pathToFileURL(join(empty, "example.html")).href;
    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: emptyUri,
        languageId: "html",
        version: 1,
        text: '<div class="inner"></div>',
      },
    });
    await expect(
      client.sendRequest("textDocument/hover", {
        textDocument: { uri: emptyUri },
        position: { line: 0, character: 13 },
      }),
    ).resolves.toBeNull();
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: emptyUri } });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test.each(["workspace", "no workspace"] as const)(
  "open files outside %s use their governing project",
  async (mode) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-external-project-"));
    const workspace = join(dir, "workspace");
    const external = join(dir, "external");
    mkdirSync(workspace);
    mkdirSync(external);
    writeFileSync(join(external, "cssdoc.json"), '{"configVersion": 1}');
    writeFileSync(join(external, "card.css"), "/** @component card - External card. */ .card {}");
    const uri = pathToFileURL(join(external, "example.html")).href;
    transport.streams = { input: new PassThrough(), output: new PassThrough() };
    startLanguageServer();
    const client = createMessageConnection(
      new StreamMessageReader(transport.streams.output),
      new StreamMessageWriter(transport.streams.input),
    );
    client.listen();
    try {
      await client.sendRequest("initialize", {
        processId: null,
        rootUri: mode === "workspace" ? pathToFileURL(workspace).href : null,
        capabilities: {},
      });
      await client.sendNotification("initialized", {});
      await client.sendNotification("textDocument/didOpen", {
        textDocument: { uri, languageId: "html", version: 1, text: '<div class="card"></div>' },
      });
      const hover = await client.sendRequest<{ contents: { value: string } }>(
        "textDocument/hover",
        {
          textDocument: { uri },
          position: { line: 0, character: 13 },
        },
      );
      expect(hover.contents.value).toContain("External card.");
      const sourceUri = pathToFileURL(join(external, "card.css")).href;
      await client.sendNotification("textDocument/didOpen", {
        textDocument: {
          uri: sourceUri,
          languageId: "css",
          version: 1,
          text: "/** @component card - Unsaved external card. */ .card {}",
        },
      });
      await vi.waitFor(async () => {
        const updated = await client.sendRequest<{ contents: { value: string } }>(
          "textDocument/hover",
          { textDocument: { uri }, position: { line: 0, character: 13 } },
        );
        expect(updated.contents.value).toContain("Unsaved external card.");
      });
      await client.sendNotification("textDocument/didClose", { textDocument: { uri: sourceUri } });
      await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
      await client.sendRequest("shutdown");
    } finally {
      disposeServer(client, dir);
    }
  },
);

test("debounces document diagnostics and cancels pending validation on close", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const uri = pathToFileURL(join(dir, "unsaved.css")).href;
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const published: Array<{ uri: string; diagnostics: Array<{ code?: string }> }> = [];
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string }> }) => {
      published.push(params);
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
      textDocument: { uri, languageId: "css", version: 1, text: "/** @component a */ .a {}" },
    });
    await vi.waitFor(() => expect(published).toHaveLength(1));
    published.length = 0;
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri, version: 2 },
      contentChanges: [{ text: "/** @component a\n * @unknown foo\n */ .a {}" }],
    });
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri, version: 3 },
      contentChanges: [{ text: "/** @component a */ .a {}" }],
    });
    await vi.waitFor(() => expect(published).toHaveLength(1));
    expect(published[0].diagnostics.some(({ code }) => code === "unknown-block-tag")).toBe(false);
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri, version: 4 },
      contentChanges: [{ text: "/** @component a\n * @unknown foo\n */ .a {}" }],
    });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await vi.waitFor(() => expect(published).toHaveLength(2));
    expect(published[1].diagnostics).toEqual([]);
    await delay(200);
    expect(published).toHaveLength(2);
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server handles LSP requests and document lifecycle over streams", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const file = join(dir, "button.css");
  const css =
    "/** @component button - Primary action.\n * @property --button-color - Color.\n */\n.button { color: var(--button-color); }";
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
        position: { line: 3, character: 2 },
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
  writeFileSync(
    join(dir, "cssdoc.json"),
    '{"configVersion": 1, "sources": ["components/**/*.vue"]}',
  );
  const uri = pathToFileURL(dir).href;
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const configurations: unknown[] = [];
  const registrations: unknown[] = [];
  const messages: string[] = [];
  client.onNotification("window/logMessage", (params: { message: string }) => {
    messages.push(params.message);
  });
  client.onRequest("workspace/configuration", (params) => {
    configurations.push(params);
    return [{ editor: { providerDiscovery: false } }];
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
          didChangeWatchedFiles: {
            dynamicRegistration: true,
            relativePatternSupport: true,
          },
        },
      },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() => {
      expect(configurations.length).toBeGreaterThan(0);
      expect(registrations.length).toBeGreaterThan(0);
    });
    const watcherRegistration = JSON.stringify(registrations);
    expect(watcherRegistration).toContain("components/**/*.vue");
    expect(watcherRegistration).toContain("**/cssdoc.json");
    expect(watcherRegistration).not.toContain("**/*.{css,scss,less,vue");
    await client.sendNotification("workspace/didChangeConfiguration", { settings: {} });
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(1));
    await client.sendNotification("workspace/didChangeWorkspaceFolders", {
      event: {
        removed: [{ uri, name: "root" }],
        added: [
          { uri, name: "root" },
          { uri: "https://example.test/workspace", name: "remote" },
        ],
      },
    });
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(2));
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("non-file workspace"))).toBe(true),
    );
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server handles non-file documents and invalid pushed configuration", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-plaintext-"));
  const file = join(dir, "card.css");
  const css = "/** @component card - A card.\n */\n.card {}";
  writeFileSync(file, css);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const messages: string[] = [];
  client.onNotification("window/logMessage", (params: { message: string }) => {
    messages.push(params.message);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: null,
      initializationOptions: { hoverDetail: "compact" },
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("workspace/didChangeConfiguration", { settings: "invalid" });
    await vi.waitFor(() =>
      expect(
        messages.some((message) => message.includes("Client settings must be an object")),
      ).toBe(true),
    );
    await client.sendNotification("workspace/didChangeConfiguration", {
      settings: { cssdoc: { hover: { detail: "compact" } } },
    });
    const uri = "untitled:card.css";
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "css", version: 1, text: css },
    });
    const hover = await client.sendRequest<{ contents: { kind: string; value: string } }>(
      "textDocument/hover",
      { textDocument: { uri }, position: { line: 2, character: 2 } },
    );
    expect(hover.contents.kind).toBe("plaintext");
    expect(hover.contents.value).toContain("A card.");
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test.each([
  [
    "styles.scss",
    "/** @component card - From SCSS.\n */\n.card { &:hover { color: red; } }",
    "From SCSS.",
  ],
  [
    "styles.less",
    "/** @component card - From Less.\n */\n.card { &:hover { color: red; } }",
    "From Less.",
  ],
  [
    "component.vue",
    "<style>/** @component card - From Vue.\n */\n.card { color: red; }</style>",
    "From Vue.",
  ],
] as const)("indexes %s for host-document hover and definition", async (name, css, summary) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-dialect-"));
  const file = join(dir, name);
  writeFileSync(file, css);
  writeFileSync(join(dir, "cssdoc.json"), JSON.stringify({ configVersion: 1, sources: [name] }));
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.listen();
  const uri = pathToFileURL(join(dir, "host.html")).href;
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "html", version: 1, text: '<div class="card"></div>' },
    });
    const request = { textDocument: { uri }, position: { line: 0, character: 13 } };
    const hover = await client.sendRequest<{ contents: { value: string } }>(
      "textDocument/hover",
      request,
    );
    expect(hover.contents.value).toContain(summary);
    const definition = await client.sendRequest<{ uri: string }>(
      "textDocument/definition",
      request,
    );
    expect(definition.uri).toBe(pathToFileURL(file).href);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server reports invalid config and stylesheet indexing errors", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-errors-"));
  const file = join(dir, "broken.css");
  const config = join(dir, "cssdoc.json");
  writeFileSync(config, "{ invalid json");
  writeFileSync(file, "/** @component card */\n.card {");
  const loadFile = vi.spyOn(CssDocConfigFile, "loadFile");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const messages: string[] = [];
  const shown: Array<{ type: number; message: string }> = [];
  client.onNotification("window/logMessage", (params: { message: string }) => {
    messages.push(params.message);
  });
  client.onNotification("window/showMessage", (params: { type: number; message: string }) => {
    shown.push(params);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    await vi.waitFor(() => {
      expect(messages.some((message) => message.includes("cssdoc.json"))).toBe(true);
      expect(shown).toHaveLength(1);
    });
    expect(shown[0].type).toBe(1);
    expect(shown[0].message).toContain("partial settings");
    expect(shown[0].message).toContain("cssdoc.json");
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(config).href, type: 2 }],
    });
    await vi.waitFor(() => expect(loadFile).toHaveBeenCalledTimes(2));
    expect(shown).toHaveLength(1);
    writeFileSync(config, '{"configVersion": 1}');
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(config).href, type: 2 }],
    });
    await vi.waitFor(() => expect(loadFile).toHaveBeenCalledTimes(3));
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("Cannot load project source"))).toBe(true),
    );
    writeFileSync(config, "{ invalid json");
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(config).href, type: 2 }],
    });
    await vi.waitFor(() => expect(shown).toHaveLength(2));
    await client.sendRequest("shutdown");
  } finally {
    loadFile.mockRestore();
    disposeServer(client, dir);
  }
});

const incompleteProviderSource = `/**
 * @component host - Host component.
 * @member vendor
 * @member ghost
 * @structure
 * .host {
 *   .vendor {}
 *   .typo {}
 *   @vendor {}
 *   @ghost {}
 * }
 */
.host {}`;

test("the source server treats failed provider lookups as incomplete", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-incomplete-provider-"));
  const providerPath = join(dir, "vendor.css");
  const file = join(dir, "host.css");
  const uri = pathToFileURL(file).href;
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({
      configVersion: 1,
      rules: {
        "missing-summary": "off",
        "structure-unknown-selector": "error",
        "missing-membership-reciprocity": "error",
      },
      sources: ["host.css"],
      membership: { reciprocity: "require" },
      providers: [{ id: "vendor", path: "./vendor.css" }],
    }),
  );
  const source = incompleteProviderSource;
  writeFileSync(file, source);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const messages: string[] = [];
  let latest: { uri: string; diagnostics: Array<{ code?: string }> } | undefined;
  client.onNotification("window/logMessage", (params: { message: string }) => {
    messages.push(params.message);
  });
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string }> }) => {
      if (params.uri === uri) latest = params;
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
      textDocument: { uri, languageId: "css", version: 1, text: source },
    });
    await vi.waitFor(() => {
      expect(latest).toBeDefined();
      expect(messages.some((message) => message.includes("Cannot load provider"))).toBe(true);
    });
    expectProviderDiagnosticState(latest?.diagnostics, false);

    writeFileSync(providerPath, "/** @component vendor */\n.vendor {}");
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(providerPath).href, type: 1 }],
    });
    await vi.waitFor(() => {
      expectProviderDiagnosticState(latest?.diagnostics, true);
    });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server applies file-specific lint policy", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-server-file-policy-"));
  const file = join(dir, "card.css");
  const uri = pathToFileURL(file).href;
  const source = "/** @component card - Card. */\n.card {}";
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({
      configVersion: 1,
      rules: { "component-name-case": "error" },
      overrides: [{ files: "card.css", naming: { component: "pascalCase" } }],
    }),
  );
  writeFileSync(file, source);
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  let latest: Array<{ code?: string; severity: number }> | undefined;
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string; severity: number }> }) => {
      if (params.uri === uri) latest = params.diagnostics;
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
      textDocument: { uri, languageId: "css", version: 1, text: source },
    });
    await vi.waitFor(() => {
      expect(
        latest?.find((diagnostic) => diagnostic.code === "component-name-case")?.severity,
      ).toBe(1);
    });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("the source server refreshes diagnostics after config changes with a document open", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-refresh-"));
  const configPath = join(dir, "cssdoc.json");
  const file = join(dir, "card.css");
  const uri = pathToFileURL(file).href;
  const config = (severity: "off" | "error"): string =>
    JSON.stringify({ configVersion: 1, rules: { "missing-summary": severity } });
  writeFileSync(configPath, config("off"));
  writeFileSync(file, "/** @component card */\n.card {}");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  let latest: { uri: string; diagnostics: Array<{ code?: string; severity: number }> } | undefined;
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string; severity: number }> }) => {
      if (params.uri === uri) latest = params;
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
      textDocument: {
        uri,
        languageId: "css",
        version: 1,
        text: "/** @component card */\n.card {}",
      },
    });
    await vi.waitFor(() => expect(latest).toBeDefined());
    expect(latest?.diagnostics.some(({ code }) => code === "missing-summary")).toBe(false);

    writeFileSync(configPath, config("error"));
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(configPath).href, type: 2 }],
    });
    await vi.waitFor(() => {
      expect(latest?.diagnostics).toContainEqual(
        expect.objectContaining({ code: "missing-summary", severity: 1 }),
      );
    });

    writeFileSync(configPath, config("off"));
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri: pathToFileURL(configPath).href, type: 2 }],
    });
    await vi.waitFor(() => {
      expect(latest?.diagnostics.some(({ code }) => code === "missing-summary")).toBe(false);
    });
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});
