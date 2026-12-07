import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";
import { TextDocument } from "vscode-languageserver-textdocument";

import { documentOverrides, fsPathOf, workspacePaths } from "../../src/server/paths.ts";

test("resolves workspace folders and reports unsupported URIs", () => {
  const uri = "file:///workspace";
  const warn = vi.fn<(message: string) => void>();

  expect(workspacePaths([{ uri }, { uri: "https://example.test/workspace" }], null, warn)).toEqual([
    fileURLToPath(uri),
  ]);
  expect(warn).toHaveBeenCalledWith(
    "Cannot discover CSS in non-file workspace https://example.test/workspace",
  );
  expect(workspacePaths(null, uri, warn)).toEqual([fileURLToPath(uri)]);
  expect(workspacePaths(undefined, undefined, warn)).toEqual([]);
  expect(workspacePaths([], uri, warn)).toEqual([]);
});

test("collects live file documents while ignoring non-file URIs", () => {
  const document = TextDocument.create("file:///workspace/card.css", "css", 1, ".card {}");
  const virtual = TextDocument.create("untitled:card.css", "css", 1, ".virtual {}");

  expect(fsPathOf(virtual.uri)).toBeUndefined();
  expect(documentOverrides([document, virtual])).toEqual(
    new Map([[fileURLToPath(document.uri), ".card {}"]]),
  );
  expect(documentOverrides([])).toEqual(new Map());
});
