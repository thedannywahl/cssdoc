import {
  AT,
  BRACE_CLOSE,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN,
  PIPE,
  PIPE_CHAR,
  WORD_BOUNDARY,
} from "@cssdoc/regex";
import { CSSDOC_TAGS } from "@cssdoc/spec";

/** A TextMate capture assignment (`{ "1": { name } }`). */
type Captures = Record<string, { name: string }>;

/** A TextMate pattern rule — a match rule, a begin/end rule, or a `#repository` reference. */
export interface TmRule {
  name?: string;
  match?: string;
  begin?: string;
  end?: string;
  beginCaptures?: Captures;
  endCaptures?: Captures;
  captures?: Captures;
  patterns?: TmRule[];
  include?: string;
}

/** TextMate scope assigned to recognized cssdoc tag names. */
export const TAG_SCOPE = "storage.type.class.cssdoc";

/** Joins tag names into a regex alternation source. */
const alt = (names: readonly string[]): string => names.join("|");
/** Creates the tag-name prefix shared by brace-delimited TextMate contexts. */
const createTagAlternation = (tags: readonly string[]): string => `@(?:${alt(tags)})`;

/** Builds the brace-delimited header-metadata rule from the canonical vocabulary. */
export function headerMetadataRule(): TmRule {
  const names = CSSDOC_TAGS.filter(
    (tag) => tag.headerOnly || tag.headerMetadata || tag.name === "private",
  ).map((tag) => tag.name);
  return braceDelimitedTagRule(
    "meta.header-metadata.cssdoc",
    names,
    [
      {
        match: String.raw`[ \t]*([^\s}](?:[^}]*[^\s}])?)[ \t]*`,
        captures: { "1": { name: "variable.parameter.cssdoc" } },
      },
    ],
    `(${BRACE_CLOSE.source})|(?=\\*/)|${nextBlockTagBoundary()}`,
  );
}

/** Builds the brace-delimited prose inline-tag rule from the canonical vocabulary. */
export function inlineTagRule(): TmRule {
  const names = CSSDOC_TAGS.filter((tag) => tag.kind === "inline" && !tag.headerOnly).map(
    (tag) => tag.name,
  );
  return braceDelimitedTagRule(
    "meta.inline-tag.cssdoc",
    names,
    [
      { match: PIPE.source, name: "punctuation.separator.cssdoc" },
      { match: `[^${BRACE_CLOSE_CHAR}${PIPE_CHAR}]+`, name: "markup.underline.link.cssdoc" },
    ],
    `(${BRACE_CLOSE.source})|(?=\\*/)`,
  );
}

/** Builds a brace-delimited tag context with shared punctuation and tag captures. */
function braceDelimitedTagRule(
  name: string,
  names: readonly string[],
  patterns: TmRule[],
  end = `(${BRACE_CLOSE.source})`,
): TmRule {
  return {
    name,
    begin: `(${BRACE_OPEN.source})(${createTagAlternation(names)})${WORD_BOUNDARY.source}`,
    beginCaptures: {
      "1": { name: "punctuation.definition.tag.begin.cssdoc" },
      "2": { name: TAG_SCOPE },
    },
    end,
    endCaptures: { "1": { name: "punctuation.definition.tag.end.cssdoc" } },
    patterns,
  };
}

/** Ends malformed header contexts before a following block tag can be consumed as its value. */
export function nextBlockTagBoundary(): string {
  const blockTags = alt(CSSDOC_TAGS.filter((tag) => tag.kind !== "inline").map((tag) => tag.name));
  return String.raw`(?=^[ \t]*(?:\*[ \t]?)?${AT.source}(?:${blockTags})${WORD_BOUNDARY.source})`;
}
