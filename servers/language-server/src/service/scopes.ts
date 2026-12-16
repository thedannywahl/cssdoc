import { isAbsolute, relative, sep } from "node:path";

import type { ConfigScope } from "./types.ts";

/** Checks whether a path resolves within a workspace root. */
export function containsPath(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !isAbsolute(rel) && rel.split(sep)[0] !== "..";
}

/** Selects the governing configuration within the deepest matching workspace. */
export function workspaceScopes(
  scopes: ConfigScope[],
  outsideWorkspace: ConfigScope,
  path?: string,
): ConfigScope[] {
  if (!path) return scopes;
  const roots = scopes
    .map((scope) => scope.workspaceRoot)
    .filter((root): root is string => root !== undefined && root !== "" && containsPath(root, path))
    .toSorted((a, b) => b.length - a.length);
  const candidates =
    roots.length > 0
      ? scopes.filter((scope) => !scope.workspaceRoot || scope.workspaceRoot === roots[0])
      : scopes.filter((scope) => !scope.workspaceRoot);
  const governing = candidates
    .filter((scope) => scope.dir !== "" && containsPath(scope.dir, path))
    .toSorted((a, b) => b.dir.length - a.dir.length)
    .at(0);
  if (governing !== undefined) return [governing];
  const shared = candidates.filter((scope) => !scope.dir);
  return shared.length > 0 ? shared : [outsideWorkspace];
}
