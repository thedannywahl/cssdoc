import type { NamedRegExp } from "@cssdoc/regex";

import { collectDocCommentBlocks, type DocCommentBlock } from "./blocks.ts";
import { CssDocConfiguration, type CssDocTagDefinition } from "./configuration.ts";
import type { CaptureNames } from "./generated/regex-capture-names.ts";
import { removeHeaderMetadata, splitQuery } from "./grammar-headers.ts";
import { scanInlineMetadata } from "./inline.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses a block tag name and its remaining text. */
const BLOCK_HEADER = /^@(?<tag>[A-Za-z][\w-]*)(?![\w-])(?<text>[\s\S]*)$/u as NamedRegExp<
  CaptureNames["grammar-record.BLOCK_HEADER"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches whitespace separating a record name from trailing text. */
const WHITESPACE: RegExp = /\s/u;

/** Stores a recognized tag header and its configuration definition. */
export interface SupportedBlockTag {
  tagName: string;
  text: string;
  rest: string;
  definition: CssDocTagDefinition;
}

/** Parses a block header and checks whether its tag is enabled. */
export function supportedBlockTag(
  block: DocCommentBlock,
  configuration: CssDocConfiguration,
): SupportedBlockTag | undefined {
  const match = BLOCK_HEADER.exec(block.text);
  if (!match) return undefined;
  const { tag: tagName, text } = match.groups;
  if (tagName === undefined || text === undefined) {
    throw new Error("Doc block header is missing its tag or text capture");
  }
  const definition = configuration.tryGetTagDefinition(tagName);
  if (!definition || !configuration.isTagSupported(definition)) return undefined;
  return { tagName, text, rest: text.trim(), definition };
}

/** Removes record metadata before reading the record name from its header. */
export function recordNameFromHeader(rest: string, configuration: CssDocConfiguration): string {
  const { query } = splitQuery(rest);
  const metadata = scanInlineMetadata(query, configuration).filter(
    (tag) => tag.tag === "private" && tag.closed,
  );
  return removeHeaderMetadata(query, metadata).trim().split(WHITESPACE)[0] ?? "";
}

/** Returns the first record name in a comment. */
export function recordNameOf(
  commentText: string,
  configuration?: CssDocConfiguration,
): string | undefined {
  const activeConfiguration = configuration ?? new CssDocConfiguration();
  return recordNameOfBlocks(
    collectDocCommentBlocks(commentText, activeConfiguration),
    activeConfiguration,
  );
}

/** Reads the first configured record name from previously collected blocks. */
export function recordNameOfBlocks(
  blocks: readonly DocCommentBlock[],
  activeConfiguration: CssDocConfiguration,
): string | undefined {
  for (const block of blocks) {
    const tag = supportedBlockTag(block, activeConfiguration);
    if (tag?.definition.syntaxKind === "record") {
      const name = recordNameFromHeader(tag.rest, activeConfiguration);
      if (name) return name;
    }
  }
  return undefined;
}
