import type { CssDocEntry, CssInterpolationRange } from "@cssdoc/core";
import { dialectForFilename, resolveParser, type CssParse } from "@cssdoc/dialects";
import type { CssDocIndex, RecordInfo } from "@cssdoc/index";
import {
  PART_SURFACE_TAGS,
  definitionForClass,
  definitionForCustomProperty,
  definitionForPartSurface,
  partSurfaceSubjectAt,
} from "@cssdoc/providers";

import { authoringRecordAt } from "./authoring-record.ts";
import { tryCreateAuthoringIndex } from "./embedded-index.ts";
import { cssClassTokenAt, propertyAt, resolveCssClass } from "./selectors.ts";
import type { ConfigScope, LspLocation } from "./types.ts";

/** Finds a class definition across a governing scope's source indexes. */
export function classDefinition(
  token: { token: string; base?: string },
  scope: ConfigScope,
): LspLocation | undefined {
  for (const index of scope.definitionIndexes?.() ?? [scope.index]) {
    const location = definitionForClass(token.base ?? token.token, token.token, index);
    if (location) return toLocation(location);
  }
  return undefined;
}

/** Finds a custom property definition across scopes. */
export function propertyDefinition(name: string, scopes: ConfigScope[]): LspLocation | undefined {
  for (const scope of scopes) {
    for (const index of scope.definitionIndexes?.() ?? [scope.index]) {
      const location = definitionForCustomProperty(name, index);
      if (location) return toLocation(location);
    }
  }
  return undefined;
}

/**
 * An authoring go-to-definition over CSS `text`: the rule for the property/selector under `offset`, in
 * the file's own model. `file: path` is set so the jump lands in this file (embedded offsets align).
 */
export function authoringDefinition(
  text: string,
  offset: number,
  path: string | undefined,
  parse: CssParse | undefined,
  scopeForPath: (path?: string) => ConfigScope,
  interpolations?: readonly CssInterpolationRange[],
  recordEndOffsets?: readonly number[],
  generatedRoots?: (entries: CssDocEntry[]) => readonly number[],
): LspLocation | undefined {
  const index = tryCreateAuthoringIndex(
    text,
    {
      file: path,
      configuration: scopeForPath(path).configuration,
      parse: parse ?? resolveParser(dialectForFilename(path)),
      interpolations,
      recordEndOffsets,
    },
    generatedRoots,
  );
  if (!index) return undefined;
  const surface = partSurfaceTarget(text, offset, index, scopeForPath(path).configuration);
  if (surface) {
    const location = definitionForPartSurface(surface.info, surface.subject, index, surface.tag);
    return toLocation(location);
  }
  const prop = propertyAt(text, offset);
  if (prop) {
    const loc = definitionForCustomProperty(prop.name, index);
    if (loc) return toLocation(loc);
  }
  const cls = cssClassTokenAt(text, offset);
  const resolved = cls ? resolveCssClass(cls, index) : undefined;
  if (resolved) return toLocation(definitionForClass(resolved.base, resolved.token, index));
  return undefined;
}

/** Finds a qualified part surface argument in the current record's documentation comment. */
export function partSurfaceTarget(
  text: string,
  offset: number,
  index: CssDocIndex,
  configuration: ConfigScope["configuration"],
): { info: RecordInfo; subject: string; tag: "pseudo" | "cssstate" | "modifier" } | undefined {
  const record = authoringRecordAt(text, offset, index);
  if (!record) return undefined;
  const { info, start, end } = record;
  for (const tag of PART_SURFACE_TAGS) {
    const subject = partSurfaceSubjectAt(
      text.slice(start, end),
      offset - start,
      configuration,
      tag,
    );
    if (subject) return { info, subject, tag };
  }
  return undefined;
}

/** Converts a one-based model span to an LSP location. */
export function toLocation(
  location:
    | {
        file?: string;
        span: { start: { line: number; column: number }; end: { line: number; column: number } };
      }
    | undefined,
): LspLocation | undefined {
  if (!location) return undefined;
  return {
    uri: location.file,
    range: {
      start: { line: location.span.start.line - 1, character: location.span.start.column - 1 },
      end: { line: location.span.end.line - 1, character: location.span.end.column - 1 },
    },
  };
}
