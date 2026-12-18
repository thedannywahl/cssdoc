/**
 * `@cssdoc/codemirror` — a CodeMirror 6 extension that highlights cssdoc doc-comment tags inside CSS
 * comments, the way TSDoc highlights JSDoc tags inside `/** … *\/` comments. It's the CodeMirror
 * counterpart to the TextMate grammar in `@cssdoc/tmlanguage`, using the shared provider highlights.
 *
 * The extension scans CSS comment nodes in the visible syntax tree. Colours ship as a base theme and
 * can be overridden.
 *
 * @example
 * ```ts
 * import { cssdocHighlight } from "@cssdoc/codemirror";
 * import { css } from "@codemirror/lang-css";
 * import { EditorView } from "@codemirror/view";
 *
 * new EditorView({ extensions: [css(), cssdocHighlight()], parent: document.body });
 * ```
 *
 * @module \@cssdoc/codemirror
 */
import { syntaxTree } from "@codemirror/language";
import type { Extension, Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import type { CssDocConfiguration } from "@cssdoc/core/lite";
import {
  highlightDirectives,
  highlightDocComment,
  highlightDocComments,
} from "@cssdoc/providers/highlighting";
import { cssdocTagNamesByArgument, cssdocTagNamesByKind } from "@cssdoc/spec";

/** Semantic token kind a doc-comment span maps to. Each becomes a `cm-cssdoc-<kind>` class. */
export type CssdocTokenType =
  | "tag"
  | "modifier"
  | "part"
  | "property"
  | "link"
  | "punct"
  | "ref"
  | "record"
  | "keyword"
  | "rule"
  | "markdown"
  | "markdown-emphasis"
  | "markdown-strong"
  | "markdown-heading"
  | "markdown-link";

/** A highlighted span within a comment. `from`/`to` are offsets into the scanned comment text. */
export interface CssdocToken {
  /** Inclusive start offset in the scanned comment. */
  from: number;
  /** Exclusive end offset in the scanned comment. */
  to: number;
  /** Highlight category for the span. */
  type: CssdocTokenType;
}

/** Stores the canonical record tag vocabulary. */
const RECORD_TAGS = cssdocTagNamesByKind("record");
/** Stores tags whose argument names a part or selector. */
const PART_TAGS = new Set([...cssdocTagNamesByArgument("part-name"), "selector", "pseudo"]);
/** Stores tags whose argument names a custom property. */
const PROPERTY_TAGS = new Set([
  ...cssdocTagNamesByArgument("custom-property"),
  ...cssdocTagNamesByArgument("custom-property-list"),
]);
/** Aliases the source-mapped highlight type from the shared provider. */
type DocHighlight = ReturnType<typeof highlightDocComment>[number];

/** Selects the editor token category for a block-tag argument. */
function argumentTokenType(tag: string): CssdocTokenType {
  if (RECORD_TAGS.includes(tag) || tag === "member" || tag === "memberOf") return "record";
  if (tag === "modifier") return "modifier";
  if (PART_TAGS.has(tag)) return "part";
  if (PROPERTY_TAGS.has(tag)) return "property";
  if (tag === "ref") return "ref";
  return "keyword";
}

/** Maps structure highlight roles to editor token categories. */
function structureTokenType(role: DocHighlight["role"]): CssdocTokenType {
  if (role === "structureSelector") return "part";
  if (role === "structureAtRule") return "tag";
  return "punct";
}

/** Maps Markdown syntax kinds to editor token categories. */
function markdownTokenType(kind: DocHighlight["markdownKind"]): CssdocTokenType {
  switch (kind) {
    case "emphasis":
      return "markdown-emphasis";
    case "strong":
      return "markdown-strong";
    case "heading":
      return "markdown-heading";
    case "link":
      return "markdown-link";
    default:
      return "markdown";
  }
}

/** Keeps inline metadata payloads out of the link category. */
function inlineContentTokenType(highlight: DocHighlight): CssdocTokenType {
  return highlight.tag === "link" ? "link" : "keyword";
}

/** Maps a shared doc-comment highlight to an editor token category. */
function highlightTokenType(highlight: DocHighlight): CssdocTokenType | undefined {
  if (highlight.role.startsWith("structure")) {
    return structureTokenType(highlight.role);
  }
  if (highlight.role === "markdown") return markdownTokenType(highlight.markdownKind);
  switch (highlight.role) {
    case "inlineTag":
    case "blockTag":
      return "tag";
    case "inlinePunctuation":
    case "divider":
      return "punct";
    case "inlineContent":
      return inlineContentTokenType(highlight);
    case "property":
      return "property";
    default:
      return undefined;
  }
}

/**
 * Tokenize one CSS comment into doc-tag spans.
 *
 * @param text - Comment or unframed doc text.
 * @param configuration - Optional tag vocabulary.
 * @returns Spans relative to the supplied text.
 */
export const tokenizeComment = (
  text: string,
  configuration?: CssDocConfiguration,
): CssdocToken[] => {
  const directives = highlightDirectives(text, true);
  const highlights =
    directives.length > 0 || (text.startsWith("/*") && !text.startsWith("/**"))
      ? highlightDocComments(text, configuration)
      : highlightDocComment(text, configuration);
  const out: CssdocToken[] = directives.map((range) => ({
    from: range.start,
    to: range.end,
    type: range.role === "directive" ? "keyword" : range.role === "directiveTag" ? "tag" : "rule",
  }));
  for (const highlight of highlights) {
    const type =
      highlight.role === "argument"
        ? argumentTokenType(highlight.tag)
        : highlightTokenType(highlight);
    if (type) out.push({ from: highlight.start, to: highlight.end, type });
  }
  return out.toSorted((a, b) => a.from - b.from);
};

/**
 * CodeMirror extension plugin that walks the syntax tree and highlights cssdoc doc-comment tags.
 * Returns decorations for each highlighted tag.
 */
const cssdocPlugin = (configuration?: CssDocConfiguration) =>
  ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.generateDecorations(view);
      }

      update(update: ViewUpdate) {
        if (
          update.docChanged ||
          update.viewportChanged ||
          syntaxTree(update.startState) !== syntaxTree(update.state)
        ) {
          this.decorations = this.generateDecorations(update.view);
        }
      }

      private generateDecorations(view: EditorView): DecorationSet {
        const decorations: Array<Range<Decoration>> = [];
        const seen = new Set<number>();
        for (const { from, to } of view.visibleRanges) {
          syntaxTree(view.state).iterate({
            from,
            to,
            enter(node) {
              if (node.name !== "Comment" || seen.has(node.from)) return;
              seen.add(node.from);
              const text = view.state.doc.sliceString(node.from, node.to);
              for (const token of tokenizeComment(text, configuration)) {
                const decoration = Decoration.mark({ class: `cm-cssdoc-${token.type}` });
                decorations.push(decoration.range(node.from + token.from, node.from + token.to));
              }
            },
          });
        }
        return Decoration.set(decorations, true);
      }
    },
    {
      decorations: (v) => v.decorations,
    },
  );

/**
 * CodeMirror extension that highlights cssdoc doc-comment tags and provides a base theme.
 * @param configuration - Optional tag vocabulary.
 * @returns A CodeMirror extension combining the highlighting plugin and theme.
 */
export const cssdocHighlight = (configuration?: CssDocConfiguration): Extension => [
  cssdocPlugin(configuration),
  EditorView.baseTheme({
    ".cm-cssdoc-tag": { color: "#d73a49" },
    ".cm-cssdoc-modifier": { color: "#6f42c1" },
    ".cm-cssdoc-part": { color: "#005cc5" },
    ".cm-cssdoc-property": { color: "#24292e" },
    ".cm-cssdoc-link": { color: "#0366d6", textDecoration: "underline" },
    ".cm-cssdoc-punct": { color: "#6a737d" },
    ".cm-cssdoc-ref": { color: "#032f62" },
    ".cm-cssdoc-record": { color: "#24292e", fontWeight: "bold" },
    ".cm-cssdoc-keyword": { color: "#d73a49" },
    ".cm-cssdoc-rule": { color: "#6f42c1" },
    ".cm-cssdoc-markdown": { color: "#6a737d" },
    ".cm-cssdoc-markdown-emphasis": { fontStyle: "italic" },
    ".cm-cssdoc-markdown-strong": { fontWeight: "bold" },
    ".cm-cssdoc-markdown-heading": { fontWeight: "bold" },
    ".cm-cssdoc-markdown-link": { color: "#0366d6", textDecoration: "underline" },
  }),
];
