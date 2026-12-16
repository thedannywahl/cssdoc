import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { pathToFileURL } from "node:url";

import { CssDocConfigFile } from "@cssdoc/config";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { createOxcEmbeddedOptions } from "@cssdoc/embedded-estree/oxc";
import { ruleDocsUrl } from "@cssdoc/rules/docs";
import { expect, test, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-languageserver/node";

import {
  startLanguageServer,
  transport,
  disposeServer,
  expectProviderDiagnosticState,
  checkMissingDocument,
  checkCompletion,
  checkHintsAndActions,
} from "./server-fixture.ts";

const waitForDiagnostics = (uris: string[], previous: number) =>
  vi.waitFor(() => expect(uris.length).toBeGreaterThan(previous), { timeout: 10_000 });

test("refreshes checker-backed diagnostics when an imported type changes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-checker-server-"));
  const host = join(dir, "card.ts");
  const types = join(dir, "types.ts");
  const source = [
    'import type { Size } from "./types";',
    "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
    "const sheet = css`/** @component card",
    " * @modifier .card--wide - Wide.",
    " */ .card {} .card--${(p: { size: Size }) => p.size} {}`;",
  ].join("\n");
  writeFileSync(join(dir, "tsconfig.json"), '{"compilerOptions":{"strict":true}}');
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
  writeFileSync(host, source);
  writeFileSync(types, "export type Size = 'wide';");
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer(createBabelEmbeddedOptions);
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const uri = pathToFileURL(host).href;
  const typeUri = pathToFileURL(types).href;
  const publications: Array<{ uri: string; diagnostics: Array<{ code?: string }> }> = [];
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: Array<{ code?: string }> }) => {
      publications.push(params);
    },
  );
  const diagnostics = () => publications.findLast((item) => item.uri === uri)?.diagnostics;
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "typescript", version: 1, text: source },
    });
    await vi.waitFor(() => expect(publications.some((item) => item.uri === uri)).toBe(true), {
      timeout: 10_000,
    });

    expect(diagnostics()).not.toContainEqual(
      expect.objectContaining({ code: "surface-not-found" }),
    );

    await client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: typeUri,
        languageId: "typescript",
        version: 1,
        text: "export type Size = 'small';",
      },
    });
    await vi.waitFor(
      () =>
        expect(diagnostics()).toContainEqual(
          expect.objectContaining({ code: "surface-not-found" }),
        ),
      { timeout: 10_000 },
    );
    await client.sendNotification("textDocument/didClose", { textDocument: { uri: typeUri } });
    await vi.waitFor(
      () =>
        expect(diagnostics()).not.toContainEqual(
          expect.objectContaining({ code: "surface-not-found" }),
        ),
      { timeout: 10_000 },
    );
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

async function openUnsavedButton(
  client: ReturnType<typeof createMessageConnection>,
  uri: string,
  text: string,
): Promise<void> {
  await client.sendNotification("textDocument/didOpen", {
    textDocument: {
      uri,
      languageId: "typescript",
      version: 1,
      text: text.replace("Primary action.", "Unsaved action."),
    },
  });
}

test.each([
  ["Oxc", createOxcEmbeddedOptions],
  ["Babel", createBabelEmbeddedOptions],
])(
  "selector interpolation navigation uses live linked host records with %s",
  async (_name, adapter) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-selector-navigation-"));
    const button = join(dir, "button.ts");
    const card = join(dir, "card.ts");
    const buttonText =
      "/** @component button - Primary action. */\nexport const Button = styled.button`.button {}`;";
    const cardText = [
      'import { Button } from "./button";',
      "/** @component local {@private} - Local secret. */",
      "const Local = styled.div`.local {}`;",
      "/** @component card */",
      "const Card = styled.div`${Button}:hover .card {} ${Local}:focus .card {}`;",
    ].join("\n");
    writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
    writeFileSync(button, buttonText);
    writeFileSync(card, cardText);
    transport.streams = { input: new PassThrough(), output: new PassThrough() };
    startLanguageServer(adapter);
    const client = createMessageConnection(
      new StreamMessageReader(transport.streams.output),
      new StreamMessageWriter(transport.streams.input),
    );
    const diagnosticUris: string[] = [];
    client.onNotification("textDocument/publishDiagnostics", (params: { uri: string }) => {
      diagnosticUris.push(params.uri);
    });
    client.listen();
    const uri = pathToFileURL(card).href;
    const buttonUri = pathToFileURL(button).href;
    try {
      await client.sendRequest("initialize", {
        processId: null,
        rootUri: pathToFileURL(dir).href,
        capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
      });
      await client.sendNotification("initialized", {});
      await client.sendNotification("textDocument/didOpen", {
        textDocument: { uri, languageId: "typescript", version: 1, text: cardText },
      });
      await waitForDiagnostics(diagnosticUris, 0);
      const line = cardText.split("\n")[4];
      const imported = { line: 4, character: line.indexOf("${Button}") + 3 };
      const local = { line: 4, character: line.indexOf("${Local}") + 3 };
      const hover = (position: typeof imported) =>
        client.sendRequest<{ contents: { value: string } } | null>("textDocument/hover", {
          textDocument: { uri },
          position,
        });
      const definition = (position: typeof imported) =>
        client.sendRequest<{ uri: string; range: { start: { line: number } } } | null>(
          "textDocument/definition",
          { textDocument: { uri }, position },
        );

      expect((await hover(imported))?.contents.value).toContain("Primary action.");
      await expect(definition(imported)).resolves.toMatchObject({
        uri: buttonUri,
        range: { start: { line: 0 } },
      });
      expect((await hover(local))?.contents.value).toContain("Local secret.");
      await expect(definition(local)).resolves.toMatchObject({
        uri,
        range: { start: { line: 1 } },
      });

      const beforeOpen = diagnosticUris.length;
      await openUnsavedButton(client, buttonUri, buttonText);
      await waitForDiagnostics(diagnosticUris, beforeOpen);

      expect((await hover(imported))?.contents.value).toContain("Unsaved action.");

      const before = diagnosticUris.length;
      await client.sendNotification("textDocument/didChange", {
        textDocument: { uri, version: 2 },
        contentChanges: [{ text: cardText.replace("${Button}", "${Missing}") }],
      });
      await waitForDiagnostics(diagnosticUris, before);

      await expect(definition(imported)).resolves.toBeNull();
    } finally {
      disposeServer(client, dir);
    }
  },
);

async function waitForSettingsRegistration(
  configurations: unknown[],
  registrations: unknown[],
  uri: string,
): Promise<void> {
  await vi.waitFor(() => {
    expect(configurations.length).toBeGreaterThan(0);
    expect(JSON.stringify(registrations)).toContain(
      '"method":"workspace/didChangeConfiguration","registerOptions":{}',
    );
  });

  expect(configurations[0]).toEqual({ items: [{ scopeUri: uri, section: "cssdoc" }] });
}

function addNestedConfig(dir: string): void {
  mkdirSync(join(dir, "nested"));
  writeFileSync(
    join(dir, "nested", "cssdoc.json"),
    '{"configVersion": 1, "sources": ["nested-only/**/*.scss"]}',
  );
}

async function changeWorkspaceFolders(
  client: ReturnType<typeof createMessageConnection>,
  uri: string,
): Promise<void> {
  await client.sendNotification("workspace/didChangeWorkspaceFolders", {
    event: {
      removed: [{ uri, name: "root" }],
      added: [
        { uri, name: "root" },
        { uri: "https://example.test/workspace", name: "remote" },
      ],
    },
  });
}

test("the source server handles LSP requests and document lifecycle over streams", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-server-"));
  const file = join(dir, "button.css");
  const css =
    "/** @component button - Primary action.\n * @property --button-color - Color.\n */\n.button { color: var(--button-color); }";
  writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.css"]}');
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
    const initialized = await client.sendRequest<{
      capabilities: { hoverProvider: boolean; completionProvider: { triggerCharacters: string[] } };
    }>("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: { textDocument: { hover: { contentFormat: ["markdown"] } } },
    });

    expect(initialized.capabilities.hoverProvider).toBe(true);
    expect(initialized.capabilities.completionProvider.triggerCharacters).not.toContain(" ");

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

    await waitForDiagnostics(diagnosticUris, 0);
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

    await waitForDiagnostics(diagnosticUris, diagnosticsBeforeChange);
    const diagnosticsBeforeRefresh = diagnosticUris.length;
    await client.sendNotification("textDocument/didSave", { textDocument: { uri } });
    await client.sendNotification("workspace/didChangeWatchedFiles", {
      changes: [{ uri, type: 2 }],
    });
    await waitForDiagnostics(diagnosticUris, diagnosticsBeforeRefresh);

    await checkCompletion(client, dir);
    await checkMissingDocument(client);
    await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
}, 30_000);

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
  const watcherRegistrations: string[] = [];
  const messages: string[] = [];
  let providerDiscovery = false;
  client.onNotification("window/logMessage", (params: { message: string }) => {
    messages.push(params.message);
  });
  client.onRequest("workspace/configuration", (params) => {
    configurations.push(params);
    return [{ editor: { providerDiscovery } }];
  });
  client.onRequest("client/registerCapability", (params) => {
    registrations.push(params);
    const text = JSON.stringify(params);
    if (text.includes('"method":"workspace/didChangeWatchedFiles"')) {
      watcherRegistrations.push(text);
    }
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
          didChangeConfiguration: { dynamicRegistration: true },
          workspaceFolders: true,
          didChangeWatchedFiles: {
            dynamicRegistration: true,
            relativePatternSupport: true,
          },
        },
      },
    });
    await client.sendNotification("initialized", {});
    await waitForSettingsRegistration(configurations, registrations, uri);
    await vi.waitFor(() => {
      expect(watcherRegistrations.length).toBeGreaterThan(1);
      expect(watcherRegistrations.at(-1)).not.toContain("nested-only/**/*.scss");
    });
    const watcherRegistration = watcherRegistrations.at(-1);

    expect(watcherRegistration).toContain("components/**/*.vue");
    expect(watcherRegistration).toContain("**/cssdoc.json");

    addNestedConfig(dir);
    providerDiscovery = true;
    await client.sendNotification("workspace/didChangeConfiguration", { settings: null });
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(1));
    await vi.waitFor(
      () => expect(watcherRegistrations.at(-1)).toContain("nested/nested-only/**/*.scss"),
      { timeout: 10_000 },
    );
    await changeWorkspaceFolders(client, uri);
    await vi.waitFor(() => expect(configurations.length).toBeGreaterThan(2));
    await vi.waitFor(() =>
      expect(messages.some((message) => message.includes("non-file workspace"))).toBe(true),
    );
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
}, 15_000);

test("the source server warns about invalid pushed settings", async () => {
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
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-invalid-settings-"));
  try {
    await client.sendRequest("initialize", { processId: null, rootUri: null, capabilities: {} });
    await client.sendNotification("initialized", {});
    await client.sendNotification("workspace/didChangeConfiguration", { settings: "invalid" });
    await vi.waitFor(() =>
      expect(
        messages.some((message) => message.includes("Client settings must be an object")),
      ).toBe(true),
    );
    await client.sendRequest("shutdown");
  } finally {
    disposeServer(client, dir);
  }
});

test.each(["untitled:card.css", "vscode-remote://ssh-remote+host/project/card.css"])(
  "the source server handles open %s documents with pushed settings",
  async (uri) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-source-plaintext-"));
    const file = join(dir, "card.css");
    const css = "/** @component card - A card.\n * @remarks - Full-only remarks.\n */\n.card {}";
    writeFileSync(file, css);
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
        rootUri: null,
        initializationOptions: { hoverDetail: "compact" },
        capabilities: {},
      });
      await client.sendNotification("initialized", {});
      await client.sendNotification("workspace/didChangeConfiguration", {
        settings: { cssdoc: { hover: { detail: "full" } } },
      });
      await client.sendNotification("textDocument/didOpen", {
        textDocument: { uri, languageId: "css", version: 1, text: css },
      });
      const hover = await client.sendRequest<{ contents: { kind: string; value: string } }>(
        "textDocument/hover",
        { textDocument: { uri }, position: { line: 3, character: 2 } },
      );

      expect(hover.contents.kind).toBe("plaintext");
      expect(hover.contents.value).toContain("A card.");
      expect(hover.contents.value).toContain("Full-only remarks.");

      await client.sendNotification("textDocument/didClose", { textDocument: { uri } });
      await client.sendRequest("shutdown");
    } finally {
      disposeServer(client, dir);
    }
  },
);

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
 * @member provider(vendor)::component:vendor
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

async function openRefreshDocument(
  client: ReturnType<typeof createMessageConnection>,
  dir: string,
  uri: string,
  refreshSupport: boolean,
): Promise<void> {
  await client.sendRequest("initialize", {
    processId: null,
    rootUri: pathToFileURL(dir).href,
    capabilities: {
      workspace: {
        semanticTokens: { refreshSupport },
        inlayHint: { refreshSupport },
      },
    },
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
}

test.each([true, false])(
  "the source server refreshes open documents after config changes (client refresh support: %s)",
  async (refreshSupport) => {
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
    let latest:
      | { uri: string; diagnostics: Array<{ code?: string; severity: number }> }
      | undefined;
    const refreshes: string[] = [];
    client.onRequest("workspace/semanticTokens/refresh", () => {
      refreshes.push("semantic");
      return null;
    });
    client.onRequest("workspace/inlayHint/refresh", () => {
      refreshes.push("inlay");
      return null;
    });
    client.onNotification(
      "textDocument/publishDiagnostics",
      (params: { uri: string; diagnostics: Array<{ code?: string; severity: number }> }) => {
        if (params.uri === uri) latest = params;
      },
    );
    client.listen();
    try {
      await openRefreshDocument(client, dir, uri, refreshSupport);
      await vi.waitFor(() => expect(latest).toBeDefined());

      expect(latest?.diagnostics.some(({ code }) => code === "missing-summary")).toBe(false);

      await vi.waitFor(() => {
        expect(refreshes.includes("semantic")).toBe(refreshSupport);
        expect(refreshes.includes("inlay")).toBe(refreshSupport);
      });
      refreshes.length = 0;

      writeFileSync(configPath, config("error"));
      await client.sendNotification("workspace/didChangeWatchedFiles", {
        changes: [{ uri: pathToFileURL(configPath).href, type: 2 }],
      });
      await vi.waitFor(() => {
        expect(latest?.diagnostics).toContainEqual(
          expect.objectContaining({
            code: "missing-summary",
            severity: 1,
            codeDescription: { href: ruleDocsUrl("missing-summary") },
          }),
        );
      });
      await vi.waitFor(() => {
        expect(refreshes.includes("semantic")).toBe(refreshSupport);
        expect(refreshes.includes("inlay")).toBe(refreshSupport);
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
  },
);
