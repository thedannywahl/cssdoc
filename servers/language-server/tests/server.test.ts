import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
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
} from "vscode-languageserver/node";

import type { LspDiagnostic } from "../src/service.ts";
import {
  startLanguageServer,
  transport,
  disposeServer,
  expectDiagnosticPresence,
  expectMatchingCliReference,
} from "./server-fixture.ts";

const waitForPublications = (actual: string[], expected: string[]) =>
  vi.waitFor(() => expect(actual).toEqual(expect.arrayContaining(expected)), { timeout: 10_000 });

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

test("initialization warns about removed source options and starts", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-legacy-initialize-"));
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const warnings: string[] = [];
  client.onNotification("window/logMessage", (message: { message: string }) => {
    warnings.push(message.message);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      initializationOptions: { css: [], include: [], exclude: [] },
      capabilities: {},
    });
    await vi.waitFor(() => expect(warnings).toHaveLength(3));

    expect(warnings.every((message) => message.includes("use sources in cssdoc.json"))).toBe(true);

    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test.each([
  [{ providerDiscovery: false }, false, false],
  [{ providerScanDepth: 0 }, false, false],
  [{ providerScanDepth: 1 }, true, false],
  [{ providerScanDepth: 2 }, true, true],
] as const)(
  "project source discovery respects %j",
  async (initializationOptions, expectNested, expectDeep) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-discovery-settings-"));
    const nested = join(dir, "nested");
    const deep = join(nested, "deep");
    mkdirSync(deep, { recursive: true });
    for (const folder of [dir, nested, deep]) {
      writeFileSync(join(folder, "cssdoc.json"), '{"configVersion": 1, "sources": []}');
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
        initializationOptions,
        capabilities: {},
      });
      const loaded = new Set(loadFile.mock.calls.map(([path]) => path));

      expect(loaded.has(join(nested, "cssdoc.json"))).toBe(expectNested);
      expect(loaded.has(join(deep, "cssdoc.json"))).toBe(expectDeep);

      await client.sendRequest("shutdown");
    } finally {
      loadFile.mockRestore();
      disposeServer(client, dir);
    }
  },
);

test("waits for workspace exclusions before discovery but reports configs of open files", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-discovery-exclude-"));
  const excluded = join(dir, "fixtures", "migration");
  const active = join(dir, "active");
  mkdirSync(active);
  for (const version of ["0.18", "0.19", "0.20"]) {
    const folder = join(excluded, version);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "cssdoc.json"), "{}");
  }
  writeFileSync(join(active, "cssdoc.json"), '{"configVersion": 1, "sources": []}');
  const loadFile = vi.spyOn(CssDocConfigFile, "loadFile");
  const settings = Promise.withResolvers<unknown[]>();
  const requests = vi.fn<() => Promise<unknown[]>>(() => settings.promise);
  const messages: string[] = [];
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.onRequest("workspace/configuration", requests);
  client.onNotification("window/showMessage", (message: { message: string }) => {
    messages.push(message.message);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { workspace: { configuration: true } },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() => expect(requests).toHaveBeenCalledOnce());
    await delay(300);

    expect(loadFile.mock.calls).toEqual([]);
    expect(messages).toEqual([]);

    settings.resolve([{ editor: { providerScanExclude: ["fixtures/migration"] } }]);
    await vi.waitFor(() => expect(loadFile).toHaveBeenCalledWith(join(active, "cssdoc.json")));

    expect(loadFile.mock.calls.some(([path]) => path.startsWith(excluded))).toBe(false);
    expect(messages).toEqual([]);

    const uri = pathToFileURL(join(excluded, "0.18", "example.css")).href;
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "css", version: 1, text: ".example {}" },
    });
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("Missing required configVersion"))).toBe(
        true,
      ),
    );
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    loadFile.mockRestore();
    disposeServer(client, dir);
  }
});

test("continues discovery and reports errors when workspace settings fail", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-discovery-settings-error-"));
  const nested = join(dir, "nested");
  mkdirSync(nested);
  writeFileSync(join(nested, "cssdoc.json"), "{}");
  const warnings: string[] = [];
  const messages: string[] = [];
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  client.onRequest("workspace/configuration", () => {
    throw new Error("settings unavailable");
  });
  client.onNotification("window/logMessage", (message: { message: string }) => {
    warnings.push(message.message);
  });
  client.onNotification("window/showMessage", (message: { message: string }) => {
    messages.push(message.message);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { workspace: { configuration: true } },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("Missing required configVersion"))).toBe(
        true,
      ),
    );

    expect(warnings.some((message) => message.includes("Cannot load cssdoc client settings"))).toBe(
      true,
    );

    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test("rescans nested configs when workspace exclusions change", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-discovery-exclude-change-"));
  const nested = join(dir, "nested");
  mkdirSync(nested);
  writeFileSync(join(nested, "cssdoc.json"), "{}");
  let excluded = true;
  const messages: string[] = [];
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const requests = vi.fn<() => unknown[]>(() => [
    { editor: { providerScanExclude: excluded ? ["nested"] : [] } },
  ]);
  client.onRequest("workspace/configuration", requests);
  client.onNotification("window/showMessage", (message: { message: string }) => {
    messages.push(message.message);
  });
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { workspace: { configuration: true } },
    });
    await client.sendNotification("initialized", {});
    await vi.waitFor(() => expect(requests).toHaveBeenCalledOnce());
    await delay(350);

    expect(messages).toEqual([]);

    excluded = false;
    await client.sendNotification("workspace/didChangeConfiguration", { settings: null });
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("Missing required configVersion"))).toBe(
        true,
      ),
    );
    await client.sendRequest("shutdown");
  } finally {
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
    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri: baseUri, version: 2 },
      contentChanges: [{ text: "/** @component base */\n.base {}" }],
    });
    await vi.waitFor(() =>
      expectDiagnosticPresence(publications.at(-1), "reference-not-found", false),
    );
    writeFileSync(base, "/** @component base */\n.base {}");
    publications.length = 0;
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: baseUri } });
    await vi.waitFor(() => {
      expect(publications.length).toBeGreaterThan(0);

      expectDiagnosticPresence(publications.at(-1), "reference-not-found", false);
    });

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
    await vi.waitFor(() => expect(publications.length).toBeGreaterThanOrEqual(1));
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

async function notifyWatchedChange(
  client: ReturnType<typeof createMessageConnection>,
  uri: string,
): Promise<void> {
  await client.sendNotification("workspace/didChangeWatchedFiles", { changes: [{ uri, type: 2 }] });
  await delay(400);
}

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

    resolve.mockClear();
    await notifyWatchedChange(client, unrelated);

    expect(discover).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();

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
    await notifyWatchedChange(client, providerUri);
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
  const alpha = join(alphaDir, "style.css");
  const beta = join(betaDir, "style.css");
  const alphaUri = pathToFileURL(alpha).href;
  const betaUri = pathToFileURL(beta).href;
  const alphaText = "/** @component alpha */\n.alpha {}";
  const betaText = "/** @component beta */\n.beta {}";
  writeFileSync(join(alphaDir, "vendor.scss"), "/** @component shared */\n.shared {}");
  writeFileSync(
    join(alphaDir, "cssdoc.json"),
    '{"configVersion":1,"sources":["*.css"],"providers":[{"id":"vendor","path":"./vendor.scss"}]}',
  );
  writeFileSync(join(betaDir, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.css"]}');
  writeFileSync(alpha, alphaText);
  writeFileSync(beta, betaText);
  const resolve = vi.spyOn(configApi, "resolveProviders");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer();
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const publications: string[] = [];
  client.onNotification("textDocument/publishDiagnostics", (params: { uri: string }) => {
    publications.push(params.uri);
  });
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
    await waitForPublications(publications, [alphaUri, betaUri]);

    expect(resolve).toHaveBeenCalledWith(expect.anything(), expect.anything());

    resolve.mockClear();
    publications.length = 0;

    await client.sendNotification("textDocument/didChange", {
      textDocument: { uri: alphaUri, version: 2 },
      contentChanges: [{ text: "/** @component alpha-updated */\n.alpha-updated {}" }],
    });
    await vi.waitFor(() => expect(publications).toContain(alphaUri), { timeout: 10_000 });

    expect(resolve).not.toHaveBeenCalled();

    await delay(200);

    expect(publications.filter((uri) => uri === alphaUri)).toHaveLength(1);
    expect(publications.filter((uri) => uri === betaUri)).toHaveLength(0);

    publications.length = 0;
    const change = (version: number) =>
      client.sendNotification("textDocument/didChange", {
        textDocument: { uri: alphaUri, version },
        contentChanges: [{ text: `/** @component alpha-${version} */\n.alpha-${version} {}` }],
      });
    await change(3);
    await delay(110);
    await change(4);
    await delay(110);
    await change(5);
    await delay(110);

    expect(publications.filter((uri) => uri === alphaUri).length).toBeGreaterThan(0);

    await client.sendRequest("shutdown");
  } finally {
    resolve.mockRestore();
    disposeServer(client, dir);
  }
}, 30_000);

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

test("closing external documents leaves unrelated workspace scopes intact", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-close-external-"));
  const workspace = join(dir, "workspace");
  const external = join(dir, "external");
  const unrelated = join(dir, "unrelated");
  for (const folder of [workspace, external, unrelated]) mkdirSync(folder);
  for (const folder of [workspace, external]) {
    writeFileSync(join(folder, "cssdoc.json"), '{"configVersion": 1}');
    writeFileSync(join(folder, "card.css"), "/** @component card */ .card {}");
  }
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
      rootUri: pathToFileURL(workspace).href,
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    const openAndClose = async (folder: string): Promise<number> => {
      const uri = pathToFileURL(join(folder, "example.html")).href;
      await client.sendNotification("textDocument/didOpen", {
        textDocument: { uri, languageId: "html", version: 1, text: '<div class="card"></div>' },
      });
      await delay(400);
      discover.mockClear();
      resolve.mockClear();
      await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
      await delay(400);

      expect(resolve).not.toHaveBeenCalled();

      return discover.mock.calls.length;
    };

    await expect(openAndClose(unrelated)).resolves.toBe(0);
    await expect(openAndClose(external)).resolves.toBeGreaterThan(0);

    const externalUris = ["first.html", "second.html"].map(
      (file) => pathToFileURL(join(external, file)).href,
    );
    await Promise.all(
      externalUris.map((uri) =>
        client.sendNotification("textDocument/didOpen", {
          textDocument: { uri, languageId: "html", version: 1, text: '<div class="card"></div>' },
        }),
      ),
    );
    await delay(400);
    discover.mockClear();
    await client.sendNotification("textDocument/didClose", {
      textDocument: { uri: externalUris[0] },
    });
    await delay(400);

    expect(discover).not.toHaveBeenCalled();

    await client.sendNotification("textDocument/didClose", {
      textDocument: { uri: externalUris[1] },
    });
    await delay(400);

    expect(discover.mock.calls.length).toBeGreaterThan(0);

    await client.sendRequest("shutdown");
  } finally {
    discover.mockRestore();
    resolve.mockRestore();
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
