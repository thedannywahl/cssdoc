import {
  type ChildProcessWithoutNullStreams,
  execFileSync,
  fork,
  spawn,
  spawnSync,
} from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, test } from "vite-plus/test";

// Guards against the whole "the bundled server crashes on load" class of bug (e.g. an ESM dependency
// using `createRequire(import.meta.url)` or a UMD dynamic `require` that esbuild can't follow). Those
// pass every unit test — the server package's tests exercise the source, not the shipped bundle — yet
// the extension is dead in the editor. Here we spawn the *actual* `dist/server.mjs`, speak LSP to it,
// and assert it answers, so a broken bundle fails the gate instead of shipping.

const root = fileURLToPath(new URL("..", import.meta.url));
const serverBundle = join(root, "dist", "server.mjs");
const CONTENT_LENGTH = /Content-Length: (\d+)\r\n\r\n/;
const INTERPOLATED_SOURCE =
  'const size = "wide"; const style = css`/** @component card\n * @modifier .card--wide - Wide.\n */ .card {} .card--${size} {}`;';

/** LSP framing: `Content-Length` header + JSON body. */
const frame = (msg: unknown): string => {
  const body = JSON.stringify(msg);
  return `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`;
};

function diagnosticCodes(params: unknown): string[] | undefined {
  if (
    typeof params !== "object" ||
    params === null ||
    !("diagnostics" in params) ||
    !Array.isArray(params.diagnostics) ||
    !params.diagnostics.every(
      (diagnostic: unknown): diagnostic is { code: string } =>
        typeof diagnostic === "object" &&
        diagnostic !== null &&
        "code" in diagnostic &&
        typeof diagnostic.code === "string",
    )
  ) {
    return undefined;
  }
  return params.diagnostics.map((diagnostic) => diagnostic.code);
}

function initializeSmokeDocument(send: (message: unknown) => void): void {
  send({ jsonrpc: "2.0", method: "initialized", params: {} });
  send({
    jsonrpc: "2.0",
    method: "textDocument/didOpen",
    params: {
      textDocument: {
        uri: "file:///smoke.css",
        languageId: "css",
        version: 1,
        text: '/**\n * @component smoke - Smoke.\n * @property --track - Track.\n */\n@property --track { syntax: "<length>"; inherits: false; initial-value: red; }\n.smoke {}',
      },
    },
  });
}

function resolveSmokeDiagnostics(
  params: unknown,
  resolve: (codes: string[]) => void,
  reject: (error: Error) => void,
): void {
  const codes = diagnosticCodes(params);
  if (codes === undefined) {
    reject(new Error("Expected LSP diagnostics with string codes"));
    return;
  }
  resolve(codes);
}

function processSmokeMessage(
  message: unknown,
  send: (message: unknown) => void,
  resolve: (codes: string[]) => void,
  reject: (error: Error) => void,
): void {
  if (!isRecord(message)) {
    reject(new Error("Expected an LSP message object"));
    return;
  }
  if (message.id === 1) initializeSmokeDocument(send);
  if (message.id === 2) send({ jsonrpc: "2.0", method: "exit" });
  if (message.method === "textDocument/publishDiagnostics") {
    resolveSmokeDiagnostics(message.params, resolve, reject);
  }
}

function consumeFrames(buffer: Buffer, receive: (message: unknown) => void): Buffer {
  let remaining = buffer;
  for (;;) {
    const header = CONTENT_LENGTH.exec(remaining.toString("latin1"));
    if (!header) break;
    const start = header.index + header[0].length;
    const length = Number(header[1]);
    if (remaining.length < start + length) break;
    const message: unknown = JSON.parse(remaining.subarray(start, start + length).toString("utf8"));
    remaining = remaining.subarray(start + length);
    receive(message);
  }
  return remaining;
}

test("the bundled server.mjs starts and answers LSP diagnostics", async () => {
  // Always rebuild so we test the current source, not a stale artifact: a broken esbuild config throws
  // here (build failure), and a bundle that builds but crashes on load is caught by the process below.
  const build = spawnSync("node", ["scripts/build.mts", "--sourcemap"], {
    cwd: root,
    encoding: "utf8",
  });
  if (build.error) throw build.error;
  if (build.status !== 0) throw new Error(`Extension build failed: ${build.stderr}`);

  expect(build.stderr).not.toContain('Unrecognized target environment "es2026"');

  const bundle = readFileSync(serverBundle, "utf8");

  expect(bundle).toContain(
    'import { createRequire as __cssdocCreateRequire } from "node:module"; const require = __cssdocCreateRequire(import.meta.url);',
  );
  expect(bundle).not.toContain("patch.json");

  const map: unknown = JSON.parse(readFileSync(`${serverBundle}.map`, "utf8"));
  if (
    !isRecord(map) ||
    !Array.isArray(map.sources) ||
    !map.sources.every((source: unknown) => typeof source === "string")
  ) {
    throw new TypeError("Expected a source map with source paths");
  }

  expect(map.sources.some((source) => source.includes("css-tree/dist/csstree.esm.js"))).toBe(true);
  expect(map.sources.some((source) => source.includes("css-tree/lib/data.js"))).toBe(false);
  expect(map.sources.some((source) => source.includes("jsonc-parser/lib/umd/"))).toBe(false);
  expect(map.sources.some((source) => source.includes("jsonc-parser/lib/esm/"))).toBe(true);

  const server: ChildProcessWithoutNullStreams = spawn("node", [serverBundle, "--stdio"]);
  let stderr = "";
  server.stderr.setEncoding("utf8");
  server.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  const send = (msg: unknown): void => {
    server.stdin.write(frame(msg));
  };

  const { resolve, reject, promise } = Promise.withResolvers<string[]>();
  const stopped = Promise.withResolvers<undefined>();
  const deadline = Promise.withResolvers<never>();
  const timer = setTimeout(
    () =>
      deadline.reject(
        new Error(`server diagnostics or shutdown didn't finish within 10s:\n${stderr}`),
      ),
    10_000,
  );
  server.on("error", reject);
  server.on("exit", (code) => reject(new Error(`server exited early (code ${String(code)})`)));
  server.on("exit", () => stopped.resolve(undefined));

  let buf: Buffer = Buffer.alloc(0);
  server.stdout.on("data", (chunk: Buffer) => {
    buf = Buffer.concat([buf, chunk]);
    buf = consumeFrames(buf, (message) => processSmokeMessage(message, send, resolve, reject));
  });

  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      processId: process.pid,
      rootUri: null,
      capabilities: {},
    },
  });

  try {
    const codes = await Promise.race([promise, deadline.promise]);

    expect(codes).toContain("invalid-default-value");

    send({ jsonrpc: "2.0", id: 2, method: "shutdown" });
    await Promise.race([stopped.promise, deadline.promise]);
  } finally {
    clearTimeout(timer);
    if (server.exitCode === null) server.kill();
  }
}, 20_000);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hoverText(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (!isRecord(value) || !isRecord(value.contents) || typeof value.contents.value !== "string") {
    throw new TypeError("Expected an LSP hover result");
  }
  return value.contents.value;
}

/** Checks a workspace/configuration request item array. */
function configurationItems(
  value: unknown,
): Array<{ scopeUri?: string; section: string }> | undefined {
  if (!isRecord(value) || !Array.isArray(value.items)) return undefined;
  const items = value.items.filter(
    (item: unknown): item is { scopeUri?: string; section: string } =>
      isRecord(item) &&
      typeof item.section === "string" &&
      (item.scopeUri === undefined || typeof item.scopeUri === "string"),
  );
  return items.length === value.items.length ? items : undefined;
}

function respondToServerRequest(
  server: ReturnType<typeof fork>,
  message: Record<string, unknown>,
  configuration?: (items: Array<{ scopeUri?: string; section: string }>) => unknown[],
): boolean {
  if (message.method === "workspace/configuration" && configuration) {
    const items = configurationItems(message.params);
    if (!items) throw new TypeError("Expected workspace configuration request items");
    server.send({ jsonrpc: "2.0", id: message.id, result: configuration(items) });
    return true;
  }
  if (
    message.method === "client/registerCapability" ||
    message.method === "client/unregisterCapability"
  ) {
    server.send({ jsonrpc: "2.0", id: message.id, result: null });
    return true;
  }
  return false;
}

function ipcServer(
  configuration?: (items: Array<{ scopeUri?: string; section: string }>) => unknown[],
  entry = serverBundle,
) {
  const server = fork(entry, ["--node-ipc"], { silent: true });
  server.stderr?.pipe(process.stderr);
  type Reply = { id: number; result?: unknown; method?: string; params?: unknown };
  const pending = new Map<number, (reply: Reply) => void>();
  let id = 0;
  server.on("message", (message: unknown) => {
    if (!isRecord(message)) throw new TypeError("Expected an LSP message object");
    if (respondToServerRequest(server, message, configuration)) return;
    if (typeof message.id !== "number") return;
    const reply: Reply = {
      id: message.id,
      result: message.result,
      method: typeof message.method === "string" ? message.method : undefined,
      params: message.params,
    };
    pending.get(reply.id)?.(reply);
    pending.delete(reply.id);
  });
  const request = (method: string, params: unknown): Promise<Reply> => {
    const { resolve, reject, promise } = Promise.withResolvers<Reply>();
    const next = ++id;
    const timer = setTimeout(() => reject(new Error(`No reply to ${method}`)), 10_000);
    pending.set(next, (reply) => {
      clearTimeout(timer);
      resolve(reply);
    });
    server.send({ jsonrpc: "2.0", id: next, method, params });
    return promise;
  };
  return { server, request };
}

type Diagnostic = { code: string; severity: number };
type IpcServer = ReturnType<typeof ipcServer>["server"];

async function nextDiagnostics(server: IpcServer, uri: string): Promise<Diagnostic[]> {
  const { promise, resolve, reject } = Promise.withResolvers<Diagnostic[]>();
  const timer = setTimeout(() => {
    server.off("message", onMessage);
    reject(new Error(`No diagnostics for ${uri}`));
  }, 10_000);
  function onMessage(message: unknown): void {
    if (
      !isRecord(message) ||
      message.method !== "textDocument/publishDiagnostics" ||
      !("params" in message)
    ) {
      return;
    }
    const { params } = message;
    if (!isRecord(params)) {
      reject(new TypeError("Expected diagnostic parameters"));
      return;
    }
    if (params.uri !== uri) return;
    if (
      !Array.isArray(params.diagnostics) ||
      !params.diagnostics.every(
        (diagnostic: unknown): diagnostic is Diagnostic =>
          isRecord(diagnostic) &&
          typeof diagnostic.code === "string" &&
          typeof diagnostic.severity === "number",
      )
    ) {
      reject(new TypeError("Expected diagnostics with codes and severities"));
      return;
    }
    clearTimeout(timer);
    server.off("message", onMessage);
    resolve(params.diagnostics);
  }
  server.on("message", onMessage);
  const diagnostics = await promise;
  return diagnostics;
}

function openDocument(server: IpcServer, uri: string, languageId: string, text: string): void {
  server.send({
    jsonrpc: "2.0",
    method: "textDocument/didOpen",
    params: { textDocument: { uri, languageId, version: 1, text } },
  });
}

async function diagnosticsForDocument(
  server: IpcServer,
  uri: string,
  languageId: string,
  text: string,
): Promise<Diagnostic[]> {
  const diagnostics = nextDiagnostics(server, uri);
  openDocument(server, uri, languageId, text);
  const result = await diagnostics;
  return result;
}

async function getOverrideScopeDiagnostics(
  server: IpcServer,
  fixture: string,
  source: string,
): Promise<{ source: Diagnostic[]; docs: Diagnostic[]; embedded: Diagnostic[] }> {
  const srcUri = pathToFileURL(join(fixture, "src", "widget.css")).href;
  const docsUri = pathToFileURL(join(fixture, "docs", "widget.css")).href;
  const embeddedUri = pathToFileURL(join(fixture, "docs", "widget.vue")).href;
  const sourceDiagnostics = await diagnosticsForDocument(server, srcUri, "css", source);
  const docsDiagnostics = await diagnosticsForDocument(server, docsUri, "css", source);
  const embedded = await diagnosticsForDocument(
    server,
    embeddedUri,
    "vue",
    `<style>\n${source}\n</style>`,
  );
  return { source: sourceDiagnostics, docs: docsDiagnostics, embedded };
}

async function reloadOverrideDiagnostics(
  server: IpcServer,
  docsUri: string,
  configPath: string,
  writeConfig: (severity: "off" | "warn") => void,
): Promise<Diagnostic[]> {
  const reloadedDiagnostics = nextDiagnostics(server, docsUri);
  writeConfig("warn");
  server.send({
    jsonrpc: "2.0",
    method: "workspace/didChangeWatchedFiles",
    params: { changes: [{ uri: pathToFileURL(configPath).href, type: 2 }] },
  });
  const diagnostics = await reloadedDiagnostics;
  return diagnostics;
}

type Hover = () => Promise<string | undefined>;

async function waitForHoverContaining(hover: Hover, expected: string): Promise<void> {
  const deadline = Date.now() + 5000;
  let matched = false;
  while (Date.now() < deadline && !matched) {
    matched = Boolean((await hover())?.includes(expected));
    if (!matched) await delay(50);
  }

  await expect(hover()).resolves.toContain(expected);
}

function notifyWatchedFile(server: IpcServer, uri: string, type: 1 | 2 | 3): void {
  server.send({
    jsonrpc: "2.0",
    method: "workspace/didChangeWatchedFiles",
    params: { changes: [{ uri, type }] },
  });
}

async function assertDiskStylesheetLoaded(
  server: IpcServer,
  css: string,
  cssUri: string,
  hover: Hover,
  text: (summary: string) => string,
): Promise<void> {
  writeFileSync(css, text("Disk"));
  notifyWatchedFile(server, cssUri, 1);
  await waitForHoverContaining(hover, "Disk");
}

async function assertUnsavedStylesheetLoaded(
  server: IpcServer,
  cssUri: string,
  hover: Hover,
  text: (summary: string) => string,
): Promise<void> {
  openDocument(server, cssUri, "css", text("Unsaved"));
  await waitForHoverContaining(hover, "Unsaved");
}

async function removeStylesheet(
  server: IpcServer,
  css: string,
  cssUri: string,
  hover: Hover,
): Promise<void> {
  server.send({
    jsonrpc: "2.0",
    method: "textDocument/didClose",
    params: { textDocument: { uri: cssUri } },
  });
  unlinkSync(css);
  notifyWatchedFile(server, cssUri, 3);
  const deadline = Date.now() + 5000;
  while ((await hover()) !== undefined && Date.now() < deadline) {
    await delay(50);
  }

  await expect(hover()).resolves.toBeUndefined();
}

async function assertConfiguredStylesheetLoaded(
  server: IpcServer,
  fixture: string,
  hover: Hover,
  text: (summary: string) => string,
): Promise<void> {
  writeFileSync(join(fixture, "widget.scss"), text("Pushed settings"));
  const config = join(fixture, "cssdoc.json");
  writeFileSync(config, JSON.stringify({ configVersion: 1, sources: ["**/*.scss"] }));
  notifyWatchedFile(server, pathToFileURL(config).href, 2);
  await waitForHoverContaining(hover, "Pushed settings");
}

test("the bundled ESM server handles IPC, CSS syntax, and JSONC workspace configuration", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-esm-server-"));
  const configured = join(fixture, "configured");
  mkdirSync(configured);
  writeFileSync(
    join(configured, "cssdoc.jsonc"),
    '{\n  // Disable just this rule.\n  "configVersion": 1,\n  "rules": { "surface-not-found": "off", },\n}\n',
  );
  const source = `
/**
 * @component slider - A slider.
 * @modifier -missing - Missing.
 * @property --track - Track.
 */
@property --track { syntax: "<length>"; inherits: false; initial-value: red; }
.slider {}
`;
  const { server, request } = ipcServer();
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    const defaultDiagnostics = await diagnosticsForDocument(
      server,
      pathToFileURL(join(fixture, "default.css")).href,
      "css",
      source,
    );
    const configuredDiagnostics = await diagnosticsForDocument(
      server,
      pathToFileURL(join(configured, "configured.css")).href,
      "css",
      source,
    );

    expect(defaultDiagnostics.map((diagnostic) => diagnostic.code)).toContain("surface-not-found");
    expect(defaultDiagnostics.map((diagnostic) => diagnostic.code)).toContain(
      "invalid-default-value",
    );
    expect(configuredDiagnostics.map((diagnostic) => diagnostic.code)).not.toContain(
      "surface-not-found",
    );
    expect(configuredDiagnostics.map((diagnostic) => diagnostic.code)).toContain(
      "invalid-default-value",
    );

    const interpolated = await diagnosticsForDocument(
      server,
      pathToFileURL(join(fixture, "card.ts")).href,
      "typescript",
      INTERPOLATED_SOURCE,
    );

    expect(interpolated.map((diagnostic) => diagnostic.code)).not.toContain("surface-not-found");

    const missingInterpolation = await diagnosticsForDocument(
      server,
      pathToFileURL(join(fixture, "missing-card.ts")).href,
      "typescript",
      INTERPOLATED_SOURCE.replace('"wide"', '"small"'),
    );

    expect(missingInterpolation.map((diagnostic) => diagnostic.code)).toContain(
      "surface-not-found",
    );

    const incomplete = await diagnosticsForDocument(
      server,
      pathToFileURL(join(fixture, "incomplete.ts")).href,
      "typescript",
      "const = ; const style = css`/** @component card */ .card {}`;",
    );

    expect(incomplete.map((diagnostic) => diagnostic.code)).toContain("cssdoc-host-parser");

    await request("shutdown", null);
    server.send({ jsonrpc: "2.0", method: "exit" });
  } finally {
    if (server.exitCode === null) server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 20_000);

test.each([
  ["bundled", serverBundle],
  ["standalone", join(root, "../language-server/bin/cssdoc-language-server.mjs")],
])(
  "the %s server resolves imported TypeScript literal types",
  async (_kind, entry) => {
    if (entry === serverBundle) {
      execFileSync("node", ["scripts/build.mts"], { cwd: root });
      execFileSync("node", ["scripts/package.mts"], { cwd: root });
    }
    const fixture = mkdtempSync(join(tmpdir(), "cssdoc-checker-bundle-"));
    const host = join(fixture, "card.ts");
    const uri = pathToFileURL(host).href;
    const source = [
      'import type { Size } from "./types";',
      "declare const css: (parts: TemplateStringsArray, ...values: unknown[]) => unknown;",
      "const sheet = css`/** @component card",
      " * @modifier .card--wide - Wide.",
      " */ .card {} .card--${(p: { size: Size }) => p.size} {}`;",
    ].join("\n");
    writeFileSync(join(fixture, "tsconfig.json"), '{"compilerOptions":{"strict":true}}');
    writeFileSync(join(fixture, "types.ts"), "export type Size = 'wide';");
    writeFileSync(host, source);
    const { server, request } = ipcServer(undefined, entry);
    try {
      await request("initialize", {
        processId: process.pid,
        rootUri: pathToFileURL(fixture).href,
        capabilities: {},
      });
      server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
      const diagnostics = await diagnosticsForDocument(server, uri, "typescript", source);

      expect(diagnostics.map(({ code }) => code)).not.toContain("surface-not-found");

      writeFileSync(join(fixture, "types.ts"), "export type Size = 'small';");
      notifyWatchedFile(server, pathToFileURL(join(fixture, "types.ts")).href, 2);
      const updatedDiagnostics = nextDiagnostics(server, uri);
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didChange",
        params: {
          textDocument: { uri, version: 2 },
          contentChanges: [{ text: source }],
        },
      });

      expect((await updatedDiagnostics).map(({ code }) => code)).toContain("surface-not-found");

      await request("shutdown", null);
      server.send({ jsonrpc: "2.0", method: "exit" });
    } finally {
      if (server.exitCode === null) server.kill();
      rmSync(fixture, { recursive: true, force: true });
    }
  },
  20_000,
);

test("the standalone server resolves local host interpolations", async () => {
  const entry = join(root, "../language-server/bin/cssdoc-language-server.mjs");
  const { server, request } = ipcServer(undefined, entry);
  try {
    await request("initialize", { processId: process.pid, rootUri: null, capabilities: {} });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    const diagnostics = await diagnosticsForDocument(
      server,
      "file:///standalone-card.ts",
      "typescript",
      INTERPOLATED_SOURCE,
    );

    expect(diagnostics.map(({ code }) => code)).not.toContain("surface-not-found");

    const missing = await diagnosticsForDocument(
      server,
      "file:///standalone-missing.ts",
      "typescript",
      INTERPOLATED_SOURCE.replace('"wide"', '"small"'),
    );

    expect(missing.map(({ code }) => code)).toContain("surface-not-found");

    await request("shutdown", null);
    server.send({ jsonrpc: "2.0", method: "exit" });
  } finally {
    if (server.exitCode === null) server.kill();
  }
}, 20_000);

test("the bundled server applies file overrides and reloads them for open documents", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-rule-overrides-"));
  const configPath = join(fixture, "cssdoc.json");
  const writeConfig = (severity: "off" | "warn") =>
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        rules: { "missing-summary": "error", "cssdoc-directive": "error" },
        overrides: [
          {
            files: ["docs/*.css", "docs/*.vue"],
            rules: { "missing-summary": severity, "cssdoc-directive": "warn" },
          },
        ],
      }),
    );
  writeConfig("off");
  const { server, request } = ipcServer();
  const source =
    "/* cssdoc-expect-error unknown-annotation-ref */\n/**\n * @component widget\n */\n.widget {}";
  const docsUri = pathToFileURL(join(fixture, "docs", "widget.css")).href;
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    const scoped = await getOverrideScopeDiagnostics(server, fixture, source);

    expect(scoped.source).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "missing-summary", severity: 1 }),
        expect.objectContaining({ code: "cssdoc-directive", severity: 1 }),
      ]),
    );
    expect(scoped.docs.find((diagnostic) => diagnostic.code === "missing-summary")).toBeUndefined();
    expect(scoped.docs.find((diagnostic) => diagnostic.code === "cssdoc-directive")?.severity).toBe(
      2,
    );
    expect(
      scoped.embedded.find((diagnostic) => diagnostic.code === "missing-summary"),
    ).toBeUndefined();
    expect(
      scoped.embedded.find((diagnostic) => diagnostic.code === "cssdoc-directive")?.severity,
    ).toBe(2);

    const reloaded = await reloadOverrideDiagnostics(server, docsUri, configPath, writeConfig);

    expect(reloaded.find((diagnostic) => diagnostic.code === "missing-summary")?.severity).toBe(2);
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 20_000);

test("the bundled server returns an explicit replacement for doc-tag completions", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const { server, request } = ipcServer();
  const uri = "file:///completion.css";
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: null,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri,
          languageId: "css",
          version: 1,
          text: "/**\n * \n */\n.button {}",
        },
      },
    });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didChange",
      params: {
        textDocument: { uri, version: 2 },
        contentChanges: [
          {
            range: { start: { line: 1, character: 3 }, end: { line: 1, character: 3 } },
            text: "@pa",
          },
        ],
      },
    });
    const reply = await request("textDocument/completion", {
      textDocument: { uri },
      position: { line: 1, character: 6 },
      context: { triggerKind: 1 },
    });
    if (!Array.isArray(reply.result)) throw new TypeError("Expected completion items");
    const part: unknown = reply.result.find(
      (item: unknown) => isRecord(item) && item.label === "@part",
    );

    expect(part).toHaveProperty("kind", 14);
    expect(part).toHaveProperty("textEdit", {
      range: { start: { line: 1, character: 3 }, end: { line: 1, character: 6 } },
      newText: "@part",
    });
  } finally {
    server.kill();
  }
}, 20_000);

test("hover presentation follows client format and VS Code opt-in", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  for (const [format, presentation] of [
    ["markdown", undefined],
    ["markdown", "vscode"],
    ["plaintext", "vscode"],
  ] as const) {
    const { server, request } = ipcServer();
    const uri = "file:///hover.css";
    try {
      await request("initialize", {
        processId: process.pid,
        rootUri: null,
        capabilities: { textDocument: { hover: { contentFormat: [format] } } },
        initializationOptions: { hoverPresentation: presentation },
      });
      server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: {
          textDocument: {
            uri,
            languageId: "css",
            version: 1,
            text: '/** @component widget - A widget.\n * @example -\n * ```html\n * <button class="widget">Save</button>\n * ```\n */\n.widget {}',
          },
        },
      });
      const reply = await request("textDocument/hover", {
        textDocument: { uri },
        position: { line: 6, character: 2 },
      });
      const { result } = reply;
      const contents = hoverText(result);

      expect(result).toHaveProperty("contents.kind", format);
      expect(contents).toContain("A widget.");
      expect(contents).toContain('<button class="widget">Save</button>');
      expect(contents?.includes("$(symbol-class)")).toBe(
        format === "markdown" && presentation === "vscode",
      );
      expect(contents?.includes("```")).toBe(format === "markdown");
      expect(contents?.includes("**")).toBe(format === "markdown");
    } finally {
      server.kill();
    }
  }
}, 30_000);

test("the server applies per-folder project sources and reloads them on change", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-settings-"));
  const first = join(fixture, "first");
  const second = join(fixture, "second");
  mkdirSync(first);
  mkdirSync(second);
  for (const dir of [first, second]) {
    writeFileSync(
      join(dir, "widget.scss"),
      "/**\n * @component widget - Scoped settings\n */\n.widget {}\n",
    );
  }
  const config = (dir: string, glob: string): void =>
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify({ configVersion: 1, sources: [glob] }));
  config(first, "**/*.scss");
  config(second, "**/*.css");
  const { server, request } = ipcServer();
  const hover = async (dir: string): Promise<string | undefined> =>
    hoverText(
      (
        await request("textDocument/hover", {
          textDocument: { uri: pathToFileURL(join(dir, "page.html")).href },
          position: { line: 0, character: 13 },
        })
      ).result,
    );
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(first).href,
      workspaceFolders: [first, second].map((dir) => ({
        uri: pathToFileURL(dir).href,
        name: dir,
      })),
      capabilities: {
        workspace: { didChangeWatchedFiles: { dynamicRegistration: true } },
      },
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    for (const dir of [first, second]) {
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: {
          textDocument: {
            uri: pathToFileURL(join(dir, "page.html")).href,
            languageId: "html",
            version: 1,
            text: '<div class="widget"></div>',
          },
        },
      });
    }
    const deadline = Date.now() + 5000;
    while (!(await hover(first))?.includes("Scoped settings") && Date.now() < deadline) {
      await delay(50);
    }

    await expect(hover(first)).resolves.toContain("Scoped settings");
    await expect(hover(second)).resolves.toBeUndefined();

    config(first, "**/*.css");
    config(second, "**/*.scss");
    notifyWatchedFile(server, pathToFileURL(join(first, "cssdoc.json")).href, 2);
    notifyWatchedFile(server, pathToFileURL(join(second, "cssdoc.json")).href, 2);
    const changedDeadline = Date.now() + 5000;
    while (!(await hover(second))?.includes("Scoped settings") && Date.now() < changedDeadline) {
      await delay(50);
    }

    await expect(hover(first)).resolves.toBeUndefined();
    await expect(hover(second)).resolves.toContain("Scoped settings");
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("the server discovers CSS and keeps workspace folders independent", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-workspaces-"));
  const first = join(fixture, "first");
  const second = join(fixture, "second");
  mkdirSync(first);
  mkdirSync(second);
  for (const [dir, summary] of [
    [first, "First workspace"],
    [second, "Second workspace"],
  ]) {
    writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1}');
    writeFileSync(
      join(dir, "widget.css"),
      `/**\n * @component widget - ${summary}\n */\n.widget {}\n`,
    );
  }
  const { server, request } = ipcServer();
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(first).href,
      workspaceFolders: [first, second].map((dir) => ({
        uri: pathToFileURL(dir).href,
        name: dir,
      })),
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    for (const [dir, expected, other] of [
      [first, "First workspace", "Second workspace"],
      [second, "Second workspace", "First workspace"],
    ]) {
      const uri = pathToFileURL(join(dir, "page.html")).href;
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: {
          textDocument: { uri, languageId: "html", version: 1, text: '<div class="widget"></div>' },
        },
      });
      const reply = await request("textDocument/hover", {
        textDocument: { uri },
        position: { line: 0, character: 13 },
      });

      expect(hoverText(reply.result)).toContain(expected);
      expect(hoverText(reply.result)).not.toContain(other);
    }
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("the server refreshes discovered files and unsaved stylesheet changes", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-refresh-"));
  writeFileSync(join(fixture, "cssdoc.json"), '{"configVersion": 1}');
  const css = join(fixture, "widget.css");
  const cssUri = pathToFileURL(css).href;
  const htmlUri = pathToFileURL(join(fixture, "page.html")).href;
  const text = (summary: string): string =>
    `/**\n * @component widget - ${summary}\n */\n.widget {}\n`;
  const { server, request } = ipcServer();
  const hover = async (): Promise<string | undefined> =>
    hoverText(
      (
        await request("textDocument/hover", {
          textDocument: { uri: htmlUri },
          position: { line: 0, character: 13 },
        })
      ).result,
    );
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri: htmlUri,
          languageId: "html",
          version: 1,
          text: '<div class="widget"></div>',
        },
      },
    });

    await expect(hover()).resolves.toBeUndefined();

    await assertDiskStylesheetLoaded(server, css, cssUri, hover, text);
    await assertUnsavedStylesheetLoaded(server, cssUri, hover, text);
    await removeStylesheet(server, css, cssUri, hover);
    await assertConfiguredStylesheetLoaded(server, fixture, hover, text);
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("the server retains an open document's project as workspace folders change", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-folders-"));
  const added = join(fixture, "added");
  const other = join(fixture, "other");
  mkdirSync(added);
  mkdirSync(other);
  writeFileSync(join(added, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(join(other, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(
    join(added, "widget.css"),
    "/**\n * @component widget - Added workspace\n */\n.widget {}\n",
  );
  writeFileSync(
    join(other, "widget.css"),
    "/**\n * @component widget - Other workspace\n */\n.widget {}\n",
  );
  const { server, request } = ipcServer();
  const uri = pathToFileURL(join(added, "page.html")).href;
  const hover = async (): Promise<string | undefined> =>
    hoverText(
      (
        await request("textDocument/hover", {
          textDocument: { uri },
          position: { line: 0, character: 13 },
        })
      ).result,
    );
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(other).href,
      workspaceFolders: [{ uri: pathToFileURL(other).href, name: "other" }],
      capabilities: { workspace: { workspaceFolders: true } },
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: { uri, languageId: "html", version: 1, text: '<div class="widget"></div>' },
      },
    });

    await expect(hover()).resolves.toContain("Added workspace");

    server.send({
      jsonrpc: "2.0",
      method: "workspace/didChangeWorkspaceFolders",
      params: {
        event: { added: [{ uri: pathToFileURL(added).href, name: "added" }], removed: [] },
      },
    });
    const deadline = Date.now() + 5000;
    while (!(await hover())?.includes("Added workspace") && Date.now() < deadline) {
      await delay(50);
    }

    await expect(hover()).resolves.toContain("Added workspace");

    server.send({
      jsonrpc: "2.0",
      method: "workspace/didChangeWorkspaceFolders",
      params: {
        event: { added: [], removed: [{ uri: pathToFileURL(added).href, name: "added" }] },
      },
    });
    await delay(250);

    await expect(hover()).resolves.toContain("Added workspace");
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("the server loads a nested document's provider config without a local stylesheet", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-provider-scope-"));
  const consumer = join(fixture, "consumer");
  const vendor = join(fixture, "vendor");
  mkdirSync(consumer);
  mkdirSync(vendor);
  writeFileSync(
    join(vendor, "widget.css"),
    "/**\n * @component widget - Provider widget\n */\n.widget {}\n",
  );
  writeFileSync(
    join(consumer, "cssdoc.json"),
    JSON.stringify({ configVersion: 1, providers: [{ path: "../vendor/*.css" }] }),
  );
  const { server, request } = ipcServer();
  const uri = pathToFileURL(join(consumer, "page.html")).href;
  const hover = async (): Promise<string | undefined> =>
    hoverText(
      (
        await request("textDocument/hover", {
          textDocument: { uri },
          position: { line: 0, character: 13 },
        })
      ).result,
    );
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
      initializationOptions: { providerScanDepth: 0 },
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: { uri, languageId: "html", version: 1, text: '<div class="widget"></div>' },
      },
    });

    await expect(hover()).resolves.toContain("Provider widget");
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("inlay hint requests return only hints within the requested range", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-inlay-range-"));
  writeFileSync(join(fixture, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(
    join(fixture, "button.css"),
    "/**\n * @component button\n * @property --button-color Button color.\n */\n.button { color: var(--button-color); }\n",
  );
  const uri = pathToFileURL(join(fixture, "page.html")).href;
  const { server, request } = ipcServer();
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    server.send({
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri,
          languageId: "html",
          version: 1,
          text: "<style>\n.a { color: var(--button-color); }\n.b { color: var(--button-color); }\n</style>",
        },
      },
    });
    const reply = await request("textDocument/inlayHint", {
      textDocument: { uri },
      range: { start: { line: 2, character: 0 }, end: { line: 3, character: 0 } },
    });

    expect(reply.result).toMatchObject([{ position: { line: 2 } }]);
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("definitions from a multi-file index retain their source URI and local line", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-definitions-"));
  const alpha = join(fixture, "alpha.css");
  const beta = join(fixture, "beta.css");
  writeFileSync(join(fixture, "cssdoc.json"), '{"configVersion": 1}');
  writeFileSync(
    alpha,
    "/**\n * @component alpha - First component.\n */\n.alpha { color: red; }\n",
  );
  writeFileSync(beta, "/**\n * @component beta - Second component.\n */\n.beta { color: blue; }\n");
  const { server, request } = ipcServer();
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    for (const [name, file] of [
      ["alpha", alpha],
      ["beta", beta],
    ]) {
      const uri = pathToFileURL(join(fixture, `${name}.html`)).href;
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: {
          textDocument: {
            uri,
            languageId: "html",
            version: 1,
            text: `<div class="${name}"></div>`,
          },
        },
      });
      const reply = await request("textDocument/definition", {
        textDocument: { uri },
        position: { line: 0, character: 13 },
      });

      expect(reply.result).toMatchObject({
        uri: pathToFileURL(file).href,
        range: { start: { line: 3 } },
      });
    }
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);

test("the bundled server uses the nearest config for example filtering in hover", async () => {
  execFileSync("node", ["scripts/build.mts"], { cwd: root });
  const fixture = mkdtempSync(join(tmpdir(), "cssdoc-hover-"));
  const nested = join(fixture, "nested");
  mkdirSync(nested);
  for (const [dir, filter] of [
    [fixture, { labels: ["docs"] }],
    [nested, "all"],
  ] as const) {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        render: { exampleFilters: { hover: filter } },
      }),
    );
  }
  const css = join(fixture, "widget.css");
  writeFileSync(
    css,
    `/** @component widget
 * @example docs, demo -
 * Shared example
 * @example demo -
 * Interactive example
 * @example a11y -
 * Audit fixture
 */
.widget {}
`,
  );
  writeFileSync(join(nested, "widget.css"), readFileSync(css, "utf8"));
  const { server, request } = ipcServer();
  try {
    await request("initialize", {
      processId: process.pid,
      rootUri: pathToFileURL(fixture).href,
      capabilities: {},
    });
    server.send({ jsonrpc: "2.0", method: "initialized", params: {} });
    for (const dir of [fixture, nested]) {
      const uri = pathToFileURL(join(dir, "page.html")).href;
      server.send({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: {
          textDocument: { uri, languageId: "html", version: 1, text: '<div class="widget"></div>' },
        },
      });
      const reply = await request("textDocument/hover", {
        textDocument: { uri },
        position: { line: 0, character: 13 },
      });
      const contents = hoverText(reply.result);

      expect(contents, `hover for ${dir}`).toContain("Shared example");
      expect(contents?.includes("Audit fixture")).toBe(dir === nested);
      expect(contents?.includes("Interactive example")).toBe(dir === nested);
    }
  } finally {
    server.kill();
    rmSync(fixture, { recursive: true, force: true });
  }
}, 30_000);
