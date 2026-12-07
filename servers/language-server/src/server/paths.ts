import { fileURLToPath } from "node:url";

import type { TextDocument } from "vscode-languageserver-textdocument";

/** The absolute file path for a document URI, or `undefined` for non-file URIs. */
export const fsPathOf = (uri: string): string | undefined => {
  try {
    return fileURLToPath(uri);
  } catch {
    return undefined;
  }
};

/** Resolve file workspace folders and report unsupported URI schemes. */
export function workspacePaths(
  folders: ReadonlyArray<{ uri: string }> | null | undefined,
  rootUri: string | null | undefined,
  warn: (message: string) => void,
): string[] {
  const uris = folders?.map((folder) => folder.uri) ?? (rootUri ? [rootUri] : []);
  return uris.flatMap((uri) => {
    const path = fsPathOf(uri);
    if (!path) warn(`Cannot discover CSS in non-file workspace ${uri}`);
    return path ? [path] : [];
  });
}

/** Collects live source text without retaining closed documents. */
export function documentOverrides(documents: Iterable<TextDocument>): Map<string, string> {
  const overrides = new Map<string, string>();
  for (const document of documents) {
    const file = fsPathOf(document.uri);
    if (file) overrides.set(file, document.getText());
  }
  return overrides;
}
