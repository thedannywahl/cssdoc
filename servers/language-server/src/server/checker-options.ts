import { detectEmbeddedHost } from "@cssdoc/embedded";
import type { TextDocument } from "vscode-languageserver-textdocument";

import type { CssDocLanguageService } from "../service.ts";
import type { EmbeddedOptionsProvider } from "../service/embedded-options.ts";
import type { CheckerProjects } from "./checker-projects.ts";
import { fsPathOf } from "./paths.ts";

/** Clears authoring caches affected by a changed checker project. */
export function invalidateCheckerOptions(
  projects: CheckerProjects,
  configChanged: boolean,
  documents: Iterable<TextDocument>,
  service: CssDocLanguageService,
  forgetOverride: (path: string) => void,
): void {
  projects.invalidate(configChanged);
  for (const document of documents) {
    const path = fsPathOf(document.uri);
    if (!path || detectEmbeddedHost(path) !== "js") continue;
    service.closeDocument(path);
    service.openDocument(path);
    forgetOverride(path);
  }
}

/** Adds checker-backed values to parser evidence for open embedded documents. */
export function withCheckerOptions(
  embedded: EmbeddedOptionsProvider,
  projects: CheckerProjects,
  overlays: () => ReadonlyMap<string, string>,
): EmbeddedOptionsProvider {
  return (path) => {
    const options = embedded(path);
    const syntactic = options.resolveInterpolations;
    if (!syntactic) return options;
    return {
      ...options,
      resolveInterpolations: (source, projection) => {
        const resolved = syntactic(source, projection);
        const open = overlays();
        if (!open.has(path) || projection.interpolations.length === 0) return resolved;
        const claimed = new Set(resolved.map(({ start, end }) => `${start}:${end}`));
        return [
          ...resolved,
          ...projects
            .resolve(path, source, projection, open)
            .filter(({ start, end }) => !claimed.has(`${start}:${end}`)),
        ].sort((a, b) => a.start - b.start);
      },
    };
  };
}
