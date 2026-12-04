/// <reference path="./postcss-less.d.ts" />

/**
 * `@cssdoc/dialects` — resolve a PostCSS parser for a stylesheet dialect, so cssdoc can document
 * `.scss` and `.less` sources (including embedded style blocks) the same way it documents plain CSS.
 * Files labeled `.sass` can contain SCSS syntax; indented Sass isn't supported. Pass the resolved
 * parser as the `parse` option to `parseCssDocs`, `createIndex`, `cssValueSites`, or `lintCssDocs`.
 *
 * Dialect-only constructs (`$vars`, `@mixin`, `@include`, `//` comments) are parsed but ignored by
 * cssdoc; the doc comments, class selectors, `@property` at-rules, and custom properties still read.
 *
 * @example
 * ```ts
 * import { resolveParser, dialectForFilename } from "@cssdoc/dialects";
 * import { parseCssDocs } from "@cssdoc/core";
 *
 * const parse = resolveParser(dialectForFilename("theme.scss"));
 * const records = parseCssDocs(scssSource, { parse });
 * ```
 *
 * @module \@cssdoc/dialects
 */

import { FILE_EXTENSION } from "@cssdoc/regex";
import { CssSyntaxError, parse as parseCss, type Root } from "postcss";
import { parse as parseLess } from "postcss-less";
import { parse as parseScss } from "postcss-scss";

/** A stylesheet dialect cssdoc can parse. */
export type CssDialect = "css" | "scss" | "sass" | "less";

/** A PostCSS parse function — turns a source string into a PostCSS `Root`. */
export type CssParse = (css: string) => Root;

/**
 * Select a PostCSS-compatible stylesheet parser for the requested dialect.
 *
 * The returned parser reads syntax without compiling mixins, variables, or preprocessor features.
 * Sass-labeled inputs use the SCSS parser; indented Sass errors receive an explanatory message.
 * The default CSS parser is used for css. This function performs no I/O.
 *
 * @param dialect - css, scss, sass, or less.
 * @returns A parse callback suitable for core, index, and lint parse options.
 * @throws When the returned callback encounters invalid syntax; selecting a parser itself does not parse.
 */
export function resolveParser(dialect: CssDialect): CssParse {
  if (dialect === "scss") return (css) => parseScss(css);
  if (dialect === "sass") {
    return (css) => {
      try {
        return parseScss(css);
      } catch (error) {
        if (!(error instanceof CssSyntaxError)) throw error;
        const explanation = " Indented Sass syntax isn't supported; use SCSS instead.";
        error.reason += explanation;
        error.message += explanation;
        throw error;
      }
    };
  }
  if (dialect === "less") return (css) => parseLess(css);
  return (css) => parseCss(css);
}

/**
 * Infer a supported stylesheet dialect from a case-insensitive filename extension.
 *
 * @param filename - Source filename, or undefined when the caller has no filename.
 * @returns scss, sass, or less for those extensions; css for missing/unrecognized extensions.
 * Embedded host detection is separate and belongs to `@cssdoc/embedded`.
 */
export function dialectForFilename(filename?: string): CssDialect {
  const ext = filename?.toLowerCase().match(FILE_EXTENSION)?.[1];
  if (ext === "scss" || ext === "sass") return ext;
  if (ext === "less") return "less";
  return "css";
}
