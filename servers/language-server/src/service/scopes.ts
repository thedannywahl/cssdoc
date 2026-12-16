import { isAbsolute, relative, sep } from "node:path";

import type { HoverReferenceContext } from "@cssdoc/providers";

import type { ConfigScope } from "./types.ts";

/** Checks whether a path resolves within a workspace root. */
function containsPath(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !isAbsolute(rel) && rel.split(sep)[0] !== "..";
}

/** Returns the authoring view for references in a scope. */
export function authorHoverReferences(scope: ConfigScope): HoverReferenceContext {
  return scope.hoverReferences?.() ?? { baseHref: "/", extension: ".md", view: "author" };
}

/** Uses authoring views for project records and public views for provider records. */
export function completionReferences(
  scope: ConfigScope,
  scopes: ConfigScope[],
): HoverReferenceContext {
  const projectEntries = new Set(scopes.flatMap((item) => item.index.entries));
  const references = authorHoverReferences(scope);
  return {
    ...references,
    viewForEntry: (entry) => (projectEntries.has(entry) ? "author" : "public"),
    lookupFor: (context) => {
      if (!projectEntries.has(context.entry)) {
        return { workspace: { complete: false, sources: [] } };
      }
      return (
        references.lookupFor?.(context) ?? {
          workspace: { complete: true, sources: [{ index: scope.index }] },
        }
      );
    },
  };
}

/** Finds the scope that owns one of the supplied component classes. */
export function scopeForBase(tokens: string[], scopes: ConfigScope[]): ConfigScope | undefined {
  return scopes.find((scope) => tokens.some((token) => scope.index.componentForClass(token)));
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

/** Selects the deepest configuration governing a path. */
export function scopeForPath(
  scopes: ConfigScope[],
  outsideWorkspace: ConfigScope,
  path?: string,
): ConfigScope {
  const candidates = workspaceScopes(scopes, outsideWorkspace, path);
  let best: ConfigScope | undefined;
  if (path) {
    for (const candidate of candidates) {
      if (
        candidate.dir &&
        containsPath(candidate.dir, path) &&
        (!best || candidate.dir.length > best.dir.length)
      ) {
        best = candidate;
      }
    }
  }
  return best ?? candidates.find((candidate) => !candidate.dir) ?? candidates[0];
}
