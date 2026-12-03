import type { CssDocConfiguration } from "@cssdoc/core";
import { projectCss, projectionParserKey, type EmbeddedHost } from "@cssdoc/embedded";
import type { CssDocIndex, createIndex } from "@cssdoc/index";

import { embeddedAuthoringParser } from "./embedded-authoring.ts";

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
        parserKey: string;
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
    const previous = path === undefined ? undefined : this.documents.get(path);
    const cached =
      previous?.host === host && previous.configuration === configuration ? previous : undefined;
    if (cached?.text === text) {
      return cached.index;
    }
    const projection = projectCss(text, { host });
    const parserKey = projectionParserKey(text, { host });
    const index =
      cached?.projection === projection && cached.parserKey === parserKey
        ? cached.index
        : this.build(projection, {
            file: path,
            configuration,
            parse: embeddedAuthoringParser(text, host, projection),
          });
    if (path !== undefined && this.documents.has(path)) {
      this.documents.set(path, { text, host, configuration, projection, parserKey, index });
    }
    return index;
  }
}
