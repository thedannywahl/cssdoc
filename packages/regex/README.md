# @cssdoc/regex

Native regular expressions and literal syntax primitives for CSS and cssdoc, with grammar metadata and test fixtures.

## Features

- **Native literals**: Canonical patterns are ordinary `RegExp` objects that regex linters can inspect.
- **Single Source of Truth**: Each pattern defined once with metadata and test fixtures in `definitions.ts`
- **Maintainability**: Patterns traceable to W3C specs and CssDoc grammar
- **Testing**: Pattern definitions include pass/fail fixtures

## Usage

Import native patterns directly:

```typescript
import { CSS_IDENTIFIER } from "@cssdoc/regex";

CSS_IDENTIFIER.test("my-class");
const global = new RegExp(CSS_IDENTIFIER, `${CSS_IDENTIFIER.flags}g`);
```

The runtime resolver, compilation helpers, custom escaping helpers, and `_SOURCE` exports are gone.
Use the native pattern's `.source` and `.flags` when runtime construction is necessary. Escape
literal input with `RegExp.escape`; don't escape input explicitly authored as regex syntax.
There's no compatibility wrapper or polyfill. Runtime escaping requires Node 24 or a modern browser
with `RegExp.escape` support.

Keep explicit case branches in shared source fragments: `.source` consumers don't inherit `i`.
Modifier attributes require a non-whitespace value; empty unquoted class values remain supported.
Function and custom-element scanners start at token boundaries rather than extracting suffixes from
invalid names. Bracketed selector scanners reject unquoted nested openers while retaining quoted
and escaped brackets. Fence detection starts on the fence's own line instead of consuming preceding
blank lines; it still accepts carriage-return whitespace.

## Capture types and author workflow

Useful CSS and cssdoc name patterns expose `NamedRegExp` capture contracts:

```typescript
import { CSSDOC_PART_NAME } from "@cssdoc/regex";

const match = CSSDOC_PART_NAME.exec("label");
if (match && match.groups.name !== undefined) {
  console.log(match.groups.name.toUpperCase());
}
```

Direct `.exec()` calls return a typed `groups` object or `null` for no match. Each capture is
`string | undefined`, and `match[0]` is always `string`. The regex remains a native `RegExp`.
Boolean callers should keep `.test()`. `String.match()`, `matchAll()`, and dynamic registry lookups
keep their native types; global/sticky flags and `lastIndex` behavior don't change.

When editing a pattern:

1. Edit the native literal and retain its pass/fail fixtures and capture descriptions.
2. Run `vp run sync:regex`.
3. Run `vp run check`.

The sync task imports the source registry, derives all named captures with regexpp, and writes the
type-only `src/generated/capture-names.ts`. Don't maintain capture-name unions by hand. Opted-in
literals use `as NamedRegExp<CaptureNames["PATTERN_KEY"]>` with type-only imports. Disable/enable
comments bound the unsafe-assertion lint exception to each typed-literal section; regex linting still
sees the literal.
Repeated patterns belong in `@cssdoc/regex`. Keep genuinely one-off patterns in their owning source
module, give useful captures semantic names, and assert the literal with `NamedRegExp`. The same
sync command scans local TypeScript and JavaScript declarations without importing or executing
consumer modules. It writes each owner's type-only `generated/regex-capture-names.ts`; local keys
use the module-relative path and binding name, such as `"modifier.QUOTED"`.
Import local maps with `import type`, and don't maintain capture unions by hand.
Sync validates each literal's asserted key and owning generated map, including aliased type imports
and JSDoc assertions. Shared assertions must also match their source-registry entry.
Read individual captures through typed `.exec()` results and named `groups` fields, not positional
slots. Keep `[0]` for the full match, check capture participation, and give shared group helpers a
closed contract instead of a string index signature.

Direct aliases retain the shared declaration's type. Clone global/sticky patterns at their original
scope with `new RegExp(SHARED, flags) as typeof SHARED`, so capture contracts don't erase cursor
ownership. Runtime-configured regex syntax still uses native `RegExp`.
Oxc and regexpp are root dev dependencies; neither parser nor generated type map enters a runtime bundle.

Sync also checks the required identifier bodies in `CSS_IDENTIFIER`, `CSSDOC_COMPONENT_REF`,
`CSSDOC_PART_NAME`, `CSSDOC_CSSSTATE_NAME`, `CSSDOC_VARIANT_NAME`, and `CSSDOC_MODIFIER_NAME`, plus the
unit in `CSS_DIMENSION` and the identifier suffixes after the optional custom-property prefix in
`CSS_PROPERTY_NAME` and `CSSDOC_CSSPROP_NAME`. It selects capture wrappers by
AST position, not by capture name. Keep their fragment spelling and matching flags (`i`, `m`, `s`,
`u`, and `v`) aligned, including after lint autofixes. Inline flag modifiers fail explicitly until
the check supports them. Cursor/index flags (`g`, `y`, and `d`) aren't fragment matching flags.
The slot name has its own grammar, and `composedFrom` stays descriptive.

`vp run sync:regex:check` runs read-only and rejects a missing, stale, or orphan map or identifier drift.
Sync removes only recognized generated local maps whose owner no longer has named captures.
The root check runs it before lint/type-checking. Fragment drift prevents generation from writing,
so regeneration can't hide an inconsistent literal. Capture-only renames update the map without
fragment drift, and TypeScript then reports callers that still use the old name.
Capture-map rendering and file checks run in-process. The CLI applies workspace formatting at the
output boundary; unit tests don't start a formatter for each generation.

All patterns are exported from `definitions.ts` as a single `PATTERN_DEFINITIONS` object:

```typescript
import { PATTERN_DEFINITIONS } from "@cssdoc/regex";

// Access any pattern
const pattern = PATTERN_DEFINITIONS.CSS_IDENTIFIER;
console.log(pattern.name); // "CSS_IDENTIFIER"
console.log(pattern.tier); // 1
console.log(pattern.description); // "CSS identifier"
console.log(pattern.source); // resolved regex source
console.log(pattern.fixtures); // { passes: [...], fails: [...] }
```

## Pattern Tiers

Patterns are organized by tier level:

- **Tier 0**: Character classes (single characters, digits, word boundaries)
- **Tier 1**: CSS, HTML, JavaScript, JSX, and Markdown patterns and their primitives
- **Tier 2**: CssDoc grammar patterns (tags, modifiers, cardinality, record names)
- **Tier 3**: cssdoc-specific patterns (parts, properties, states, variants, slots)
- **Tier 4**: Complex composite patterns

Definitions live in `tier-<number>-<domain>.ts` files. Tier 1 separates CSS and common patterns into
`tier-1-css.ts` and `tier-1-common.ts`, alongside HTML, JavaScript, JSX, and Markdown files.

`UNDERSCORE_CHAR` is the literal underscore for composing separators and patterns.
`ASTERISK_CHAR`, `PLUS_CHAR`, `CARET_CHAR`, `DOLLAR_CHAR`, and `TILDE_CHAR` provide literal operator characters.
`EQUALS_CHAR` provides the literal equals sign.
`AMPERSAND_CHAR` provides the literal ampersand.
`FILE_EXTENSION` captures a lowercase ASCII filename extension at the end of a string.
`DOC_COMMENT_START` matches a doc-comment opener; `DOC_COMMENT_START_TEXT` is its literal form.
`COMMENT_END` matches a block-comment closer; `COMMENT_END_TEXT` is its literal form.
`LESS_THAN_CHAR` and `GREATER_THAN_CHAR` provide literal angle brackets.
`BACKTICK_CHAR` and `BACKSLASH_CHAR` provide literal backtick and backslash characters.
`CARRIAGE_RETURN_CHAR` and `LINE_FEED_CHAR` are literal characters. `LINE_ENDING` matches CRLF, CR, or LF, treating CRLF as one match.
`HTML_STANDARD_ELEMENT_NAME` matches a lowercase ASCII built-in-style name, not a list of known elements.
`HTML_CUSTOM_ELEMENT_NAME` follows the HTML and DOM rules for valid custom-element names.
`HTML_ELEMENT_NAME` matches either. `HTML_CUSTOM_ELEMENT_LIKE_NAME` preserves the narrower ASCII
heuristic used by existing diagnostics. Anchor these sources when validating a complete name.
`HTML_LOWERCASE_TAG_NAME_LIKE` preserves the lowercase ASCII and hyphen shape used by cssdoc tags;
it doesn't validate HTML names or reserved custom-element names.
`HTML_LIKE_TAG_NAME` and `HTML_LIKE_DOTTED_TAG_NAME` are ASCII host-scanning heuristics, not
HTML element-name validators; the latter also accepts JSX-style dotted names.
`HTML_QUOTED_ATTRIBUTE_VALUE` captures the contents of either quote style, and
`HTML_QUOTED_ATTRIBUTE` captures an ASCII-like name and its quoted value.
`HTML_LIKE_CLASS_ATTRIBUTE_NAME` matches `class` and JSX `className`.
The JSX-related host-scanning patterns live in `tier-1-jsx.ts`; their existing `HTML_LIKE_` names
reflect their use across HTML-like hosts.
`HTML_COMMENT` matches between comment delimiters without validating HTML comment contents.
`HTML_LIKE_STYLE_OPEN_TAG` captures text after the `style` prefix through the first `>`; it also
accepts longer names such as `<styles>` and doesn't handle quoted `>` characters.
`HTML_LIKE_STYLE_CLOSE_PREFIX` matches `</style` without requiring a complete closing tag. Callers
choose whether to match these style patterns case-insensitively.
`JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY` and `JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT` compose the
embedded scanner's permissive tag-expression heuristic, not a full JavaScript parser.
`JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE` captures simple quoted and backtick-delimited text
without handling escaped delimiters.
`MARKDOWN_BACKTICK_FENCE` matches three backticks, not a complete Markdown fenced block;
`MARKDOWN_BACKTICK_FENCE_TEXT` is the literal marker. `MARKDOWN_BACKTICK_FENCE_LINE_PREFIX`
detects that marker after a line start and optional whitespace, not a complete fenced block.
`MARKDOWN_SINGLE_BACKTICK_CODE_SPAN` captures a simple single-backtick span, including empty and
multiline spans; it isn't a complete CommonMark inline parser.
`MARKDOWN_UNORDERED_LIST_MARKER` and `MARKDOWN_ORDERED_LIST_MARKER` match the marker only; callers
choose anchoring and required whitespace.
`MARKDOWN_ATX_HEADING_PREFIX` matches one to six hash marks followed by whitespace.
Use `RegExp.escape(text)` when interpolating literal runtime data into a regex. Don't escape values
that are explicitly configured as regex syntax.
`CSSDOC_DESCRIPTION_SEPARATOR` matches the canonical `—` and `-` description separators.
Callers supply any whitespace required around it.
`CSSDOC_MODIFIER_REFERENCE` matches canonical modifier references, and
`CSSDOC_MODIFIER_ANNOTATION_PREFIX` matches optional punctuation before modifier annotations.
`CSSDOC_BLOCK_TAG_NAME` matches the broader block-tag names accepted by the comment parser.
`CSSDOC_EXAMPLE_LABEL` matches one lowercase example label in 1.0 headers and legacy migration
inputs.
`CSSDOC_ATTRIBUTE_SELECTOR` and `CSSDOC_SELECTOR_TOKEN` match the parser's
bracket-aware selector tokens. `CSSDOC_CUSTOM_PROPERTY_TAG_NAME` matches the broader
custom-property names accepted in doc tags. `CSSDOC_QUALIFIED_REFERENCE` matches the
dot-separated reference segments accepted in structure tags.
`CSSDOC_TYPED_STRUCTURE_REFERENCE` and `CSSDOC_SHORTHAND_STRUCTURE_REFERENCE`
match structure reference bodies and capture their optional profiles and restriction flags.
`CSS_CLASS_ATTRIBUTE_SELECTOR` matches a class attribute selector and captures its operator and value.
`CSSDOC_STRUCTURE_SLOT` matches default and named slot selectors in structure nodes.
`CSSDOC_ELEMENT_TAG` matches a lowercase ASCII element name with letters, digits, and hyphens,
with independently optional angle brackets, and captures the name.
`CSSDOC_BASE_CLASS_NAME` matches the class names used for base and scoped-part inference.
`CSS_CLASS_REFERENCE` captures permissive class references, including modifier names.
`CSSDOC_CUSTOM_STATE_SELECTOR`, `CSSDOC_ATTRIBUTE_STATE_SELECTOR`, `CSSDOC_SHADOW_PART_SELECTOR`, and
`CSSDOC_SCANNED_PSEUDO_SELECTOR` support parser and index selector scanning.
`CSSDOC_CARDINALITY` matches the cardinality suffixes supported by `@structure`;
`CSSDOC_CARDINALITY_KEYWORDS` maps their shorthand and full keywords to canonical values.

## Example: CSS Identifier

```typescript
import { PATTERN_DEFINITIONS } from "@cssdoc/regex";

const def = PATTERN_DEFINITIONS.CSS_IDENTIFIER;
const regex = new RegExp(`^(?:${def.source})$`, def.flags);
console.log(regex.test("my-class")); // true
console.log(regex.test("-my-class")); // false (cannot start with dash)
```

## Pattern Structure

Each pattern definition includes:

```typescript
interface UnifiedPatternDef {
  // Export name (e.g., ALPHA, CSS_IDENTIFIER)
  name: string;

  // Related grammar production and its relationship to the pattern
  grammarRule?: string;
  grammarSource?: "cssdoc" | "css";
  grammarRelation?: "exact" | "fragment" | "related";

  // Tier level (0-4)
  tier: 0 | 1 | 2 | 3 | 4;

  // Source derived from the native regex, or the value of a literal primitive
  source: string;
  regex?: RegExp;

  // Flags from the native regex
  flags?: string;

  // Named capture groups and their descriptions
  captures?: Record<string, string>;

  // Human-readable description
  description: string;

  // Test fixtures with passes and fails
  fixtures: {
    passes: Array<{ input: string; note?: string }>;
    fails: Array<{ input: string; reason: string }>;
  };

  // Related grammar fragments (metadata only)
  composedFrom?: string[];

  // Related pattern names
  relatedPatterns?: string[];
}
```

`exact` means the pattern matches the whole production when anchored; `fragment` covers part of a
production, and `related` marks a heuristic that isn't equivalent. CSS production names refer to CSS
specifications, not `CssDoc.grammarkdown`. An absent association doesn't imply a pattern is unused.

## Contributing

When adding or modifying patterns in `definitions.ts`:

1. **Choose the right tier**:
   - **Tier 0**: Character classes and basic building blocks
   - **Tier 1**: CSS, HTML, JavaScript, JSX, and Markdown patterns
   - **Tier 2**: CssDoc grammar patterns from CssDoc.grammarkdown
   - **Tier 3**: cssdoc implementation-specific patterns
   - **Tier 4**: Complex composite patterns

2. **Use named capture groups**: Always use `(?<groupName>...)` instead of `(...)`

3. **Document clearly**:
   - Provide a descriptive `description` field
   - Add `note` to complex pass fixtures
   - Add `reason` to all fail fixtures

4. **Add comprehensive fixtures**:
   - Include at least 3-4 passing examples
   - Include edge cases and boundary conditions in failures
   - Author the complete pattern as a native literal; sources and flags come from that literal.

5. **Test locally**:
   ```bash
   vp test packages/regex/
   ```

## Testing

All patterns are tested in `tests/definitions.test.ts`. Each pattern includes:

- Compilation check (can be converted to RegExp)
- Description validation
- Positive fixture tests (should match)
- Negative fixture tests (should not match full string)

Run tests with:

```bash
vp test packages/regex/tests/definitions.test.ts
```

## References

- [MDN RegExp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp)
- [W3C CSS Specification](https://www.w3.org/TR/CSS2/)
- [HTML custom element names](https://html.spec.whatwg.org/multipage/custom-elements.html#valid-custom-element-name)
- [DOM element local names](https://dom.spec.whatwg.org/#valid-element-local-name)
- [CssDoc Specification](../spec/grammar/CssDoc.grammarkdown)
- [MDN CSS Data](https://github.com/mdn/data)
- [OWASP ReDoS Prevention](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)

## License

MIT
