# Maintaining regex patterns

This is the contributor workflow for `@cssdoc/regex`. For what the package exports and how to use
it, see the [patterns reference](../docs/stable/reference/specification/patterns.md).

## Pattern tiers

Each pattern belongs to one tier:

- **Tier 0**: Character classes, punctuation, and other basic building blocks.
- **Tier 1**: CSS, HTML, JavaScript, JSX, and Markdown patterns and their primitives.
- **Tier 2**: CssDoc grammar patterns from `CssDoc.grammarkdown` (tags, modifiers, cardinality, and
  record names).
- **Tier 3**: cssdoc implementation patterns (parts, properties, states, variants, and slots).
- **Tier 4**: Complex composite patterns.

Definitions live in `src/definitions/tier-<number>-<domain>.ts`. Tier 1 splits CSS and common
patterns into `tier-1-css.ts` and `tier-1-common.ts`, next to the HTML, JavaScript, JSX, and
Markdown files. `src/definitions/patterns.ts` registers every native declaration, and
`src/definitions.ts` exports the registry as `PATTERN_DEFINITIONS`.

## Definition structure

Author each pattern once, as a native literal. The registry derives `source` and `flags` from that
literal, so don't write them by hand. Each entry follows `UnifiedPatternDef` in `src/types.ts`:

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

Set `grammarRelation` to `exact` when the anchored pattern matches the whole production, `fragment`
when it covers part of one, and `related` for a heuristic that isn't equivalent. CSS production
names refer to CSS specifications, not `CssDoc.grammarkdown`. A missing association doesn't mean a
pattern is unused. `composedFrom` stays descriptive.

When you write a pattern:

- Use named capture groups, `(?<groupName>...)`, instead of positional groups.
- Write a clear `description` and describe each capture.
- Keep explicit case branches in shared source fragments, because `.source` consumers don't inherit
  the `i` flag.
- Keep repeated patterns in `@cssdoc/regex`. Keep a genuinely one-off pattern in its owning module,
  give its useful captures semantic names, and assert the literal with `NamedRegExp`.

## Fixtures

Every definition carries pass and fail fixtures:

- Include at least three or four passing inputs, and add a `note` to complex ones.
- Cover edge cases and boundary conditions in the failing inputs, and give each one a `reason`.
- Keep the fixtures and capture descriptions when you edit a literal.

## Capture maps and `vp run sync:regex`

When you edit a pattern:

1. Edit the native literal and keep its fixtures and capture descriptions.
2. Run `vp run sync:regex`.
3. Run `vp run check`.

The sync task imports the source registry, derives every named capture with regexpp, and writes the
type-only `src/generated/capture-names.ts`. Opted-in shared literals use
`as NamedRegExp<CaptureNames["PATTERN_KEY"]>` with type-only imports.

The same command scans local TypeScript and JavaScript declarations without importing or running
consumer modules. It writes each owner's type-only `generated/regex-capture-names.ts`. Local keys
use the module-relative path and binding name, such as `"modifier.QUOTED"`. Import local maps with
`import type`. Don't maintain capture-name unions by hand in either map.

Sync validates each literal's asserted key and owning generated map, including aliased type imports
and JSDoc assertions. Shared assertions must also match their source-registry entry. Sync removes
only recognized generated local maps whose owner no longer has named captures.

Read captures through typed `.exec()` results and named `groups` fields, not positional slots.
Keep `[0]` for the full match, check whether a capture took part, and give shared group helpers a
closed contract instead of a string index signature.

Sync also checks the required identifier bodies in `CSS_IDENTIFIER`, `CSSDOC_COMPONENT_REF`,
`CSSDOC_PART_NAME`, `CSSDOC_CSSSTATE_NAME`, `CSSDOC_VARIANT_NAME`, and `CSSDOC_MODIFIER_NAME`, plus
the unit in `CSS_DIMENSION` and the identifier suffixes after the optional custom-property prefix in
`CSS_PROPERTY_NAME` and `CSSDOC_CSSPROP_NAME`. It picks capture wrappers by AST position, not by
capture name. Keep their fragment spelling and matching flags (`i`, `m`, `s`, `u`, and `v`)
aligned, including after lint autofixes. Inline flag modifiers fail on purpose until the check
supports them. Cursor and index flags (`g`, `y`, and `d`) aren't fragment matching flags. The slot
name has its own grammar.

`vp run sync:regex:check` runs read-only and rejects a missing, stale, or orphan map, and
identifier drift. The root check runs it before linting and type checking. Fragment drift stops
generation from writing, so regenerating can't hide an inconsistent literal. A capture-only rename
updates the map without fragment drift, and TypeScript then reports callers that still use the old
name.

Capture-map rendering and file checks run in-process. The CLI applies workspace formatting at the
output boundary, so unit tests don't start a formatter for each generation. Oxc and regexpp are root
dev dependencies, so neither the parser nor a generated map enters a runtime bundle.

## Lint exception bounds

A typed literal needs an unsafe type assertion. Bound that lint exception with disable and enable
comments around each typed-literal section instead of disabling it for the file. Regex linting still
sees the literal inside the section.

## Cloning global and sticky patterns

Direct aliases keep the shared declaration's type. Clone a global or sticky pattern where it's used
with `new RegExp(SHARED, flags) as typeof SHARED`, so the capture contract stays and the clone owns
its own `lastIndex`. Runtime-configured regex syntax still uses native `RegExp`.

## Tests

`tests/definitions.test.ts` checks every definition: that it compiles, that it has a description,
that each passing fixture matches, and that each failing fixture doesn't match the full string.
`tests/capture-types.test.ts`, `tests/regex-local.test.ts`, and `tests/sync-regex.test.ts` cover the
capture contracts, local capture maps, and the sync task.

```sh
vp test packages/regex/
vp test packages/regex/tests/definitions.test.ts
```

## References

- [MDN RegExp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp)
- [W3C CSS Specification](https://www.w3.org/TR/CSS2/)
- [HTML custom element names](https://html.spec.whatwg.org/multipage/custom-elements.html#valid-custom-element-name)
- [DOM element local names](https://dom.spec.whatwg.org/#valid-element-local-name)
- [cssdoc grammar](../docs/stable/reference/specification/grammar.md)
- [MDN CSS Data](https://github.com/mdn/data)
- [OWASP ReDoS Prevention](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)
