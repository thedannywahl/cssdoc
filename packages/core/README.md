# @cssdoc/core

TSDoc, for CSS. A small, framework-agnostic documentation extractor: parse a doc-comment grammar plus
the CSS AST into a serializable model, then build whatever emitter you like on top (markdown, JSON, a
component gallery) — the way `typedoc-plugin-markdown` builds on TypeDoc's reflections.

There's no modern, maintained "TypeDoc for plain CSS" (CSSdoc is abandoned, KSS-node is dated, SassDoc
is Sass-only). This is the missing core: it reads structured comments and derives the machine facts from
the actual selectors, so the docs can't drift from the shipping CSS.

## Install

```sh
npm i -D @cssdoc/core
```

## Usage

```ts
import { readFileSync } from "node:fs";

import { parseCssDocs, toJson } from "@cssdoc/core";

const model = parseCssDocs(readFileSync("dist/components.css", "utf8"));
writeFileSync("css-docs.json", toJson(model));
```

`toJson` emits a versioned snapshot with `modelSchemaVersion` and `entries`. It omits private
examples, prose, legacy private remarks, and to-dos by default. Pass `{ includePrivate: true }` to
retain them. It doesn't resolve inline references or redact their targets; check authored public
prose before publishing it.

`cssDocSchema` describes the versioned snapshot, and `cssDocEntrySchema` describes one record. Both
are draft-07 JSON Schema objects, available from `@cssdoc/core` and the parse-free
`@cssdoc/core/lite` entry. `@cssdoc/json` re-exports them. These static exports don't load ArkType.

The runtime definitions live in `@cssdoc/core/schema`. `validateCssDocModel(value)` validates an
entry array; `validateCssDocModelSnapshot(value)` validates the published envelope.
`@cssdoc/config` rejects unversioned or unsupported provider snapshots with regeneration guidance.
The inferred schema shape must match the documented model interfaces at compile time, accounting for
readonly collections and JSON's string property keys.

Edit `src/schema.ts`, then run `vp run @cssdoc/core#sync:model-schema` to regenerate the static
schemas. The scope sets ArkType's JSON Schema target to draft-07. Recursive references, closed
objects, numeric bounds, label patterns, and uniqueness constraints retain their validation
semantics, including explicit `undefined` in declared optional fields. `vp run check` detects
generated-schema drift, and the core build regenerates the file.

Mark a record as internal with `@component name {@private}` in its opening tag. Emitters that
filter internal records omit it unless `includeInternal` is enabled.

Generate `@custom-media` declarations from `@structure` profile references:

```ts
import { buildCustomMediaDeclarations, parseCssDocs } from "@cssdoc/core";

const model = parseCssDocs(css);
const customMedia = buildCustomMediaDeclarations(model, {
  resolveValue: (profile) => {
    if (profile === "--top-nav") return "(width >= 64rem)";
    return true;
  },
});

// @custom-media --top-nav (width >= 64rem);
```

Or compile directly from CSS in one step:

```ts
import { compileCustomMediaDeclarations } from "@cssdoc/core";

const declarations = compileCustomMediaDeclarations(css, {
  resolveValue: (profile) => (profile === "--top-nav" ? "(width >= 64rem)" : true),
});
```

`parseCssDocs(css)` returns one `CssDocEntry` per record. It is **AST-first** — modifiers, sub-element
parts, consumed and declared custom properties, and deprecated-alias links are extracted from the
selectors, so they never drift. Authored doc comments supply only prose (summaries, descriptions) and
delimit one component from the next.

The full entry also exposes `containsStyleRule` and `readCssPropertyDescriptors` for adapters that
inspect a PostCSS tree. The parser and semantic index share these AST facts; descriptor values stay
raw until the model normalizes them. These helpers aren't part of the parse-free lite entry.

To inspect authored tag text without a CSS parser, use `parseDocComment` from `@cssdoc/core/lite`.
Its `blocks` include unknown and disabled tags as well as examples, with UTF-16 offsets relative to
the input comment. `blockSourceRange` maps a range in a block's framing-free text back to the input.
The mappings retain LF, CRLF, and CR line endings, trailing spaces, and blank lines. These blocks
contain authored text, including private content; filter it before publishing.

For Markdown-aware prose modes without a CSS parser, use `parseDocComment` from
`@cssdoc/core/prose`. The lite entry always interprets prose as plain text and doesn't load a
Markdown parser. For highlighting, `parseDocCommentProse` returns source-mapped blocks and prose
without interpreting semantic tag fields.

`scanInlineTags` finds enabled inline tags with offsets in the original text. For a scanned
`{@link ...}`, `parseInlineLink` decodes its plain-text label and validates external URLs. Reference
targets remain authored strings; this helper doesn't resolve them or determine their visibility.
`parseReference` validates record-reference framing, provider IDs, and decoded source keys, and
retains member subjects for CSS-aware matching. It doesn't resolve records or validate member CSS.
`resolveEntryDestination(entry, destinations)` shares output-slug selection between emitters. It
matches the record name and optional kind in authored reference keys, uses the first match, and
falls back to the record name.
`projectPrivateLinks` from `@cssdoc/core/prose` produces literal-label fragments for references
that a caller resolves as private, while preserving code and reporting unavailable lookups. Emitters
don't use it yet.

## The doc-comment grammar

A `/** … */` block above a component's rules. Records are delimited by `@component`/`@name`. The tag
vocabulary adopts the Custom Elements Manifest names (`@cssproperty`, `@csspart`, `@cssstate`) where
they exist, so it's standards-aligned:

```css
/**
 * @component button
 * @summary An accessible action control.
 * @modifier -color-secondary — A lower-emphasis action.
 * @part .icon — A leading glyph.
 * @cssproperty --ring <color> — The focus-ring colour.
 * @deprecated Use the button utility instead.
 */
.button {
  /* … */
}
.button .icon {
  /* … */
}
.button.-color-secondary {
  /* … */
}
```

| Tag                                        | Meaning                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| `@component` / `@name <id>`                | Names the record (required; marks a boundary).                                 |
| `@utility <id>`                            | Marks a single-purpose class record.                                           |
| `@declaration <id>`                        | Marks a custom-property/function declaration record.                           |
| `@selector <selector>`                     | An explicit base selector (otherwise inferred from the first bare-class rule). |
| `@summary <text>`                          | One-line intro.                                                                |
| `@modifier -<x> — <desc>`                  | Prose for a modifier (the list itself is AST-derived).                         |
| `@part` / `@csspart .<x> — <desc>`         | Prose for a sub-element part.                                                  |
| `@cssproperty [--]<x> [<syntax>] — <desc>` | A declared custom property; CSS escapes are decoded for its canonical name.    |
| `@cssstate <x> — <desc>`                   | A component state.                                                             |
| `@example`, `@deprecated`, `@see`          | As in TSDoc.                                                                   |

Unknown tags don't populate interpreted fields, but remain available in `parseDocComment`'s `blocks`.

**Multi-line descriptions:** Long tag descriptions can span multiple lines by indenting continuation
lines. The parser joins them into a single line, except where Markdown structure (lists, headers,
paragraph breaks) is detected and preserved:

```css
/**
 * @component button
 * @modifier -should-animate — @interaction Triggered by JS
 *   while the ring's growth animation runs.
 */
```

See the [authoring guide](/guide/authoring.md) for full documentation.

```ts
interface CssDocEntry {
  name: string;
  className: string;
  summary?: string;
  modifiers: {
    name: string;
    prop: string;
    value?: string;
    description?: string;
    deprecated?: { canonical: string };
  }[];
  parts: { name: string; description?: string }[];
  tokenProse: CssDocText[];
  cssPropertiesConsumed: { name: string; description?: string }[];
  cssPropertiesDeclared: {
    name: string;
    syntax?: string;
    syntaxSource?: "css" | "authored";
    inherits?: boolean;
    inheritsSource?: "css" | "authored";
    initialValue?: string;
    initialValueSource?: "css" | "authored";
    defaultValue?: string;
    description?: string;
  }[];
  examples: CssDocExample[];
  demo?: string;
  deprecated?: string;
  see: CssDocText[];
  usage?: string;
  compat: CssDocText[];
  related: { name: string; description?: string }[];
  source?: { file?: string; line?: number; column?: number };
}
```

Records default to splitting on `@component`/`@name`; pass `parseCssDocs(css, { isRecordBoundary })` to
delimit on something else (e.g. a per-component header comment).

## License

MIT
