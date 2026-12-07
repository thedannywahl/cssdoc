import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { isAbsolute, relative } from "node:path";
import { env } from "node:process";

import {
  commands,
  extensions,
  workspace,
  Uri,
  MarkdownString,
  version as vscodeVersion,
  type Hover,
} from "vscode";

import { VsixManifest, VsixTestEnvironment, VSIX_PROBE_CSS } from "./contract.mts";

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
  writeFileSync(
    input.CSSDOC_VSIX_REPORT,
    JSON.stringify({
      vscodeVersion,
      version: manifest.version,
      serverVersion: manifest.cssdoc.serverVersion,
      installed: true,
      hover: true,
    }),
    { flag: "wx" },
  );
}
