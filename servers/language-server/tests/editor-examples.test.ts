import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { expect, test, vi } from "vite-plus/test";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-languageserver/node";

import type { LspDiagnostic } from "../src/service.ts";
import { startLanguageServer, transport } from "./server-fixture.ts";

const root = fileURLToPath(new URL("../../vscode/examples/", import.meta.url));
const examples = [
  ["components.css", "css"],
  ["index.html", "html"],
  ["App.jsx", "javascriptreact"],
  ["styles.ts", "typescript"],
  ["interpolation.ts", "typescript"],
  ["switch.ts", "typescript"],
  ["multi-example.ts", "typescript"],
  ["rscss/rscss-convention.ts", "typescript"],
  ["styleguide.md", "markdown"],
] as const;
type Client = ReturnType<typeof createMessageConnection>;
type Publications = Map<string, LspDiagnostic[]>;
const uri = (name: string) => pathToFileURL(join(root, name)).href;
const source = (name: string) => readFileSync(join(root, name), "utf8");

function positionOf(text: string, snippet: string, token: string) {
  const start = text.indexOf(snippet);
  const tokenStart = snippet.indexOf(token);
  if (start === -1 || tokenStart === -1) throw new Error(`Missing example token: ${token}`);
  const prefix = text.slice(0, start + tokenStart);
  const lines = prefix.split("\n");
  return { line: lines.length - 1, character: (lines.at(-1)?.length ?? 0) + 1 };
}

async function change(
  client: Client,
  publications: Publications,
  name: string,
  version: number,
  text: string,
  code: string,
): Promise<void> {
  await client.sendNotification("textDocument/didChange", {
    textDocument: { uri: uri(name), version },
    contentChanges: [{ text }],
  });
  await vi.waitFor(() => {
    expect(publications.get(uri(name))).toContainEqual(expect.objectContaining({ code }));
  });
}

async function checkNavigation(client: Client): Promise<void> {
  const html = source("index.html");
  const button = positionOf(
    html,
    '<button class="button button--secondary">Save</button>',
    "button--secondary",
  );
  const tile = positionOf(html, '<div class="tile tile--size-compact">', "tile--size-compact");
  const request = (position: typeof button) => ({
    textDocument: { uri: uri("index.html") },
    position,
  });
  const hover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    request(button),
  );

  expect(hover.contents.value).toContain("lower-emphasis action");
  await expect(
    client.sendRequest("textDocument/definition", request(button)),
  ).resolves.toMatchObject({
    uri: uri("components.css"),
  });

  const completions = await client.sendRequest<Array<{ label: string }>>(
    "textDocument/completion",
    request(button),
  );

  expect(completions.map(({ label }) => label)).toContain("button--secondary");

  const tileHover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    request(tile),
  );

  expect(tileHover.contents.value).toContain("runtime-selected tile size");
  await expect(client.sendRequest("textDocument/definition", request(tile))).resolves.toMatchObject(
    {
      uri: uri("interpolation.ts"),
    },
  );
}

async function checkConsumerEdits(client: Client, publications: Publications): Promise<void> {
  const html = source("index.html");
  const htmlUri = uri("index.html");
  const deprecated = html.replace(
    'class="button button--secondary"',
    'class="button button--ghost"',
  );
  await change(client, publications, "index.html", 2, deprecated, "deprecated-modifier");
  const diagnostic = publications.get(htmlUri)?.find((item) => item.code === "deprecated-modifier");
  if (!diagnostic) throw new Error("Missing deprecated modifier diagnostic");

  expect(diagnostic.data).toEqual({ replace: "button--secondary" });

  const actions = await client.sendRequest("textDocument/codeAction", {
    textDocument: { uri: htmlUri },
    range: diagnostic.range,
    context: { diagnostics: [diagnostic] },
  });

  expect(actions).toMatchObject([
    { edit: { changes: { [htmlUri]: [{ newText: "button--secondary" }] } } },
  ]);

  await change(
    client,
    publications,
    "index.html",
    3,
    html.replace("tile--size-compact", "tile--color-red"),
    "unknown-modifier",
  );
  await change(
    client,
    publications,
    "index.html",
    4,
    html.replace(
      '<button class="button button--secondary">Save</button>',
      '<div class="button button--secondary">Save</div>',
    ),
    "disallowed-element",
  );
  await change(
    client,
    publications,
    "App.jsx",
    2,
    source("App.jsx").replace('featured && "card--featured"', 'featured && "card--nope"'),
    "unknown-modifier",
  );
}

async function checkEmbeddedExamples(client: Client, publications: Publications): Promise<void> {
  const rscss = source("rscss/rscss-convention.ts");
  const rscssHover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    {
      textDocument: { uri: uri("rscss/rscss-convention.ts") },
      position: positionOf(rscss, "  .form-field.-size-large {", "-size-large"),
    },
  );

  expect(rscssHover.contents.value).toContain("Spacious form field");

  await change(
    client,
    publications,
    "rscss/rscss-convention.ts",
    2,
    rscss.replace(
      "@modifier -size-large — Spacious form field for prominence",
      "@modifier -size-large",
    ),
    "undocumented-surface",
  );

  const interpolation = source("interpolation.ts");
  const dynamicHover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    {
      textDocument: { uri: uri("interpolation.ts") },
      position: positionOf(interpolation, ".tile--size-${size} {", ".tile--size-"),
    },
  );

  expect(dynamicHover.contents.value).toContain("runtime-selected tile size");

  await change(
    client,
    publications,
    "interpolation.ts",
    2,
    interpolation.replace("    .tile__item-${size} {\n      min-width: 0;\n    }\n", ""),
    "surface-not-found",
  );
}

async function checkAuthoring(client: Client, publications: Publications): Promise<void> {
  const css = source("components.css");
  const partHover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    {
      textDocument: { uri: uri("components.css") },
      position: positionOf(css, ".card__body--compact {", ".card__body--compact"),
    },
  );

  expect(partHover.contents.value).toContain("Reduces spacing in the card body");

  const pseudoHover = await client.sendRequest<{ contents: { value: string } }>(
    "textDocument/hover",
    {
      textDocument: { uri: uri("components.css") },
      position: positionOf(css, "@pseudo .card__body::before - A decorative line", "::before"),
    },
  );

  expect(pseudoHover.contents.value).toContain("decorative line above the body");

  const refHover = await client.sendRequest<{ contents: { value: string } }>("textDocument/hover", {
    textDocument: { uri: uri("components.css") },
    position: positionOf(css, " * @ref 2\n", "ref 2"),
  });

  expect(refHover.contents.value).toContain("Overflow must be hidden");

  await change(
    client,
    publications,
    "components.css",
    2,
    css.replace("@component button - The primary action control.", "@component button"),
    "missing-summary",
  );
}

test("the VS Code examples demonstrate diagnostics and editor features", async () => {
  transport.streams = { input: new PassThrough(), output: new PassThrough() };
  startLanguageServer(createBabelEmbeddedOptions);
  const client = createMessageConnection(
    new StreamMessageReader(transport.streams.output),
    new StreamMessageWriter(transport.streams.input),
  );
  const publications: Publications = new Map();
  client.onNotification(
    "textDocument/publishDiagnostics",
    (params: { uri: string; diagnostics: LspDiagnostic[] }) => {
      publications.set(params.uri, params.diagnostics);
    },
  );
  client.listen();
  try {
    await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(root).href,
      capabilities: {},
    });
    await client.sendNotification("initialized", {});
    await Promise.all(
      examples.map(([name, languageId]) =>
        client.sendNotification("textDocument/didOpen", {
          textDocument: { uri: uri(name), languageId, version: 1, text: source(name) },
        }),
      ),
    );
    await vi.waitFor(() => expect(publications.size).toBe(examples.length), { timeout: 10_000 });

    expect(examples.map(([name]) => [name, publications.get(uri(name))])).toEqual(
      examples.map(([name]) => [name, []]),
    );

    await checkNavigation(client);
    await checkConsumerEdits(client, publications);
    await checkEmbeddedExamples(client, publications);
    await checkAuthoring(client, publications);
    await client.sendRequest("shutdown");
  } finally {
    client.dispose();
    transport.server?.dispose();
    transport.streams?.input.destroy();
    transport.streams?.output.destroy();
    transport.server = null;
    transport.streams = null;
  }
}, 20_000);
