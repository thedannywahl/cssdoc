import type { CssDocConfiguration } from "@cssdoc/core";
import { resolveParser, type CssDialect } from "@cssdoc/dialects";
import { projectCss, projectionDialect, type EmbeddedHost } from "@cssdoc/embedded";
import type { CssDocIndex, createIndex } from "@cssdoc/index";

/** Reuses embedded indexes only while their document remains open. */
export class EmbeddedIndexCache {
  private readonly build: typeof createIndex;
  private readonly documents = new Map<
    string,
    | {
        text: string;
        host: EmbeddedHost;
        configuration: CssDocConfiguration | undefined;
        projection: string;
        dialect: CssDialect;
        index: CssDocIndex;
      }
    | undefined
  >();

  constructor(build: typeof createIndex) {
    this.build = build;
  }

  /** Starts tracking an open document. */
  open(path: string): void {
    this.documents.set(path, undefined);
  }

  /** Releases a closed document's projection and index. */
  close(path: string): void {
    this.documents.delete(path);
  }

  /** Builds or reuses the index for a host document. */
  index(
    text: string,
    path: string | undefined,
    host: EmbeddedHost,
    configuration: CssDocConfiguration | undefined,
  ): CssDocIndex {
    const cached = path === undefined ? undefined : this.documents.get(path);
    if (cached?.text === text && cached.host === host && cached.configuration === configuration) {
      return cached.index;
    }
    const projection = projectCss(text, { host });
    const dialect = projectionDialect(text, { host });
    const index =
      cached?.projection === projection &&
      cached.dialect === dialect &&
      cached.configuration === configuration
        ? cached.index
        : this.build(projection, { file: path, configuration, parse: resolveParser(dialect) });
    if (path !== undefined && this.documents.has(path)) {
      this.documents.set(path, { text, host, configuration, projection, dialect, index });
    }
    return index;
  }
}
