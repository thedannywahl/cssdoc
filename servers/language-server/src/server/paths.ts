import { isAbsolute, relative, sep } from "node:path";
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

/** Finds the most specific workspace containing a path. */
export function workspaceRootFor(roots: readonly string[], path: string): string | undefined {
  return roots
    .filter((root) => isWithinWorkspace(root, path))
    .toSorted((a, b) => b.length - a.length)[0];
}

/** Checks a path without permitting it to escape its workspace root. */
export function isWithinWorkspace(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel);
}

/** Removes workspace paths for folders removed by the client. */
export function removeWorkspacePaths(
  roots: readonly string[],
  folders: ReadonlyArray<{ uri: string }>,
): string[] {
  const removed = new Set(folders.map((folder) => fsPathOf(folder.uri)));
  return roots.filter((root) => !removed.has(root));
}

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
