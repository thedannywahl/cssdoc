import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";
import { TextDocument } from "vscode-languageserver-textdocument";

import { documentOverrides, fsPathOf } from "../../src/server/paths.ts";

test("collects live file documents while ignoring non-file URIs", () => {
  const document = TextDocument.create("file:///workspace/card.css", "css", 1, ".card {}");
  const virtual = TextDocument.create("untitled:card.css", "css", 1, ".virtual {}");

  expect(fsPathOf(virtual.uri)).toBeUndefined();
  expect(documentOverrides([document, virtual])).toEqual(
    new Map([[fileURLToPath(document.uri), ".card {}"]]),
  );
  expect(documentOverrides([])).toEqual(new Map());
});
