import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative } from "node:path";
import { env } from "node:process";

import {
  commands,
  extensions,
  Range,
  workspace,
  Uri,
  MarkdownString,
  version as vscodeVersion,
  type Hover,
  type SemanticTokens,
  type TextDocument,
  WorkspaceEdit,
} from "vscode";

import { VsixManifest, VsixTestEnvironment, VSIX_PROBE_CSS } from "./contract.mts";

/** Extracts token text by legend index from VS Code's line-relative five-integer encoding. */
function semanticTokenTexts(
  document: TextDocument,
  tokens: SemanticTokens,
  tokenType: number,
): string[] {
  const { data } = tokens;
  assert.equal(data.length % 5, 0, "Semantic-token data must contain complete token tuples.");
  const lines = document.getText().split(/\r?\n/u);
  const tags: string[] = [];
  let line = 0;
  let character = 0;

  for (let index = 0; index < data.length; index += 5) {
    const deltaLine = data[index];
    const deltaStart = data[index + 1];
    const length = data[index + 2];
    const actualTokenType = data[index + 3];
    assert.notEqual(deltaLine, undefined);
    assert.notEqual(deltaStart, undefined);
    assert.notEqual(length, undefined);
    assert.notEqual(actualTokenType, undefined);
    line += deltaLine;
    character = deltaLine === 0 ? character + deltaStart : deltaStart;
    if (actualTokenType !== tokenType) continue;
    const lineText = lines[line];
    assert.notEqual(lineText, undefined, "A semantic token must stay within the document.");
    assert.ok(character + length <= lineText.length, "A semantic token must stay within its line.");
    tags.push(lineText.slice(character, character + length));
  }
  return tags;
}

/** Requests semantic token text of one type from the active VS Code provider. */
async function getSemanticTokenTexts(document: TextDocument, tokenType: number): Promise<string[]> {
  const tokens = await commands.executeCommand<SemanticTokens>(
    "vscode.provideDocumentSemanticTokens",
    document.uri,
  );
  assert.notEqual(
    tokens,
    undefined,
    "The installed language server didn't provide semantic tokens.",
  );
  return semanticTokenTexts(document, tokens, tokenType);
}

/** Requests decorator token text from the active VS Code provider. */
const getSemanticTagTexts = (document: TextDocument) => getSemanticTokenTexts(document, 4);

/** Checks installed semantic spans for valid header values and a prose divider. */
async function assertHeaderSemanticSpans(document: TextDocument): Promise<void> {
  const values = await getSemanticTokenTexts(document, 1);
  assert.ok(values.includes("beta"), "The packaged server omitted an undivided argument.");
  assert.ok(
    values.includes("Form Controls"),
    "The packaged server omitted a space-containing header argument.",
  );
  assert.ok(values.includes("phrasing"), "The packaged server omitted a metadata value.");
  assert.ok(
    (await getSemanticTokenTexts(document, 0)).includes("—"),
    "The packaged server omitted the one-character prose divider.",
  );
}

/** Install through VS Code's URI-based API and wait for its extension registry update. */
async function installCandidate(path: string): Promise<void> {
  assert.equal(extensions.getExtension("cssdoc.cssdoc-vscode"), undefined);
  const registered = Promise.withResolvers<undefined>();
  const listener = extensions.onDidChange(() => {
    if (extensions.getExtension("cssdoc.cssdoc-vscode")) registered.resolve(undefined);
  });
  try {
    await commands.executeCommand("workbench.extensions.installExtension", Uri.file(path));
    if (!extensions.getExtension("cssdoc.cssdoc-vscode")) await registered.promise;
  } finally {
    listener.dispose();
  }
}

/** Exercise the installed artifact, not a development copy or machine-installed extension. */
export async function run(): Promise<void> {
  const input = VsixTestEnvironment.assert(env);
  assert.equal(vscodeVersion, input.CSSDOC_VSCODE_VERSION);
  await installCandidate(input.CSSDOC_VSIX_PACKAGE);
  const extension = extensions.getExtension("cssdoc.cssdoc-vscode");
  assert.ok(extension, "The candidate VSIX wasn't installed.");
  const path = relative(input.CSSDOC_VSIX_EXTENSIONS, extension.extensionPath);
  assert.ok(
    path && !path.startsWith("..") && !isAbsolute(path),
    "Extension escaped the isolated install.",
  );
  const manifest = VsixManifest.assert(extension.packageJSON);
  assert.equal(manifest.version, input.CSSDOC_VSIX_VERSION);
  assert.equal(manifest.cssdoc.serverVersion, input.CSSDOC_SERVER_VERSION);
  const document = await workspace.openTextDocument(Uri.file(input.CSSDOC_VSIX_DOCUMENT));
  assert.equal(document.getText(), VSIX_PROBE_CSS);
  await extension.activate();
  const hovers = await commands.executeCommand<Hover[]>(
    "vscode.executeHoverProvider",
    document.uri,
    document.positionAt(VSIX_PROBE_CSS.indexOf(".artifact-button") + 2),
  );
  assert.ok(
    hovers?.some((hover) =>
      hover.contents.some(
        (content) =>
          content instanceof MarkdownString &&
          content.value.includes("Verified packaged language server."),
      ),
    ),
    "The installed bundled server didn't supply CSSDoc hover.",
  );

  const expectedTags = [
    "@component",
    "@stage",
    "@group",
    "@element",
    "@profile",
    "@remarks",
    "@link",
  ];
  const firstTags = await getSemanticTagTexts(document);
  assert.deepEqual(firstTags, expectedTags, "The packaged server returned unexpected tag spans.");
  await assertHeaderSemanticSpans(document);

  const secondPath = join(dirname(input.CSSDOC_VSIX_DOCUMENT), "second.css");
  writeFileSync(secondPath, "/** @component second-button */\n.second-button {}\n", { flag: "wx" });
  const secondDocument = await workspace.openTextDocument(Uri.file(secondPath));
  assert.deepEqual(await getSemanticTagTexts(secondDocument), ["@component"]);
  assert.deepEqual(
    await getSemanticTagTexts(document),
    firstTags,
    "Opening another document changed the first document's semantic spans.",
  );

  const tagStart = document.positionAt(VSIX_PROBE_CSS.indexOf("@component"));
  const tagEnd = document.positionAt(VSIX_PROBE_CSS.indexOf("@component") + "@component".length);
  const edit = new WorkspaceEdit();
  edit.replace(document.uri, new Range(tagStart, tagEnd), "@utility");
  assert.equal(await workspace.applyEdit(edit), true, "The test document edit wasn't applied.");
  assert.deepEqual(
    await getSemanticTagTexts(document),
    ["@utility", "@stage", "@group", "@element", "@profile", "@remarks", "@link"],
    "The packaged server didn't refresh semantic spans after a document change.",
  );

  writeFileSync(
    input.CSSDOC_VSIX_REPORT,
    JSON.stringify({
      vscodeVersion,
      version: manifest.version,
      serverVersion: manifest.cssdoc.serverVersion,
      target: input.CSSDOC_VSIX_TARGET,
      installed: true,
      hover: true,
      semanticTokens: true,
    }),
    { flag: "wx" },
  );
}
