---
aside: false
---

# Formal grammar

cssdoc's doc-comment syntax is defined by a formal, RFC-style specification written in
[grammarkdown](https://github.com/rbuckton/grammarkdown).
It's organized as a lexical grammar — characters, comment framing, tokens, and names — building toward a
syntactic grammar: the doc comment, its block tags, and the `CssReference` used inside inline `{@link}`
tags.

The grammar lives in `@cssdoc/spec` (alongside the canonical tag vocabulary) and is the source of truth
for the shape of a doc comment. The runtime parser in `@cssdoc/core` is hand-written; tests check the
grammar's validity and standard tag coverage alongside parser behavior. The parser also tolerates
malformed input and accepts unframed comment bodies, so parsing a string isn't a syntax-validity check.
grammarkdown is notation and validation only — it doesn't generate a parser.

`@cssdoc/spec` also exports `CSSDOC_TAGS` and helpers such as `cssdocTagNamesByKind` and
`cssdocTagNamesByArgument`. Each tag describes its kind, alias, multiplicity, and optional record
kind, argument shape, or header-only restriction. Core uses this vocabulary for parser
configuration; the TextMate and CodeMirror grammars use it for highlighting.

The [pattern reference](./patterns) connects grammar productions to the regex patterns that implement
or approximate them.

## Entry points

- [DocComment](#production-doccomment) defines the comment's outer shape.
- [BlockTag](#production-blocktag) lists the productions for block and record tags.
- [CssReference](#production-cssreference) defines targets for inline references.
- [StructureTag](#production-structuretag) starts the grammar for authored DOM trees.

## Productions

```grammarkdown [CssDoc.grammarkdown]
// CssDoc — the cssdoc doc-comment grammar.
//
// Notation: `::` marks a lexical production, `:` a syntactic one. Terminals are in backticks; `> …`
// lines are prose (character classes and layout-sensitive constructs outside context-free notation).
// Productions generally define their dependencies first, building to the DocComment goal symbol last.
// The grammar describes supported authored forms, not a validator: parsing also tolerates malformed
// input, ignores unregistered tags, and accepts an already-unframed comment body.

// ============================================================================================
// Lexical grammar
// ============================================================================================

SourceCharacter ::
    > any Unicode code point

HorizontalWhiteSpace ::
    > a space or a horizontal tab

WhiteSpace ::
    HorizontalWhiteSpace
    WhiteSpace HorizontalWhiteSpace

LineTerminator ::
    > a line feed or a carriage return

// The comment framing is stripped before the tags are parsed.
CommentOpen ::
    `/**`

CommentClose ::
    `*/`

LinePrefix ::
    WhiteSpace? `*` FramingSpace?

FramingSpace ::
    > exactly one ASCII space

BlockSigil ::
    `@`

InlineOpen ::
    `{@`

InlineClose ::
    `}`

// The head/description separator on a tag line.
Separator :: one of
    `—` `-`

Digit :: one of
    `0` `1` `2` `3` `4` `5` `6` `7` `8` `9`

Letter ::
    > an ASCII letter

IdentifierStart ::
    Letter
    `_`

IdentifierPart ::
    IdentifierStart
    Digit
    `-`

Identifier ::
    IdentifierStart
    Identifier IdentifierPart

// The record parser takes the first non-whitespace token. A dotted name (`menu.item`) implies
// membership in its immediate parent. Other consumers may impose narrower name rules.
RecordName ::
    > one or more non-whitespace characters

Prop ::
    > an identifier segment of letters and digits, containing no hyphen

// A `*` wildcard marks a modifier/part *family*, standing in for the varying segment — e.g. `-icon-*`.
// Reached through `Value` (suffix/chained names) and `PartName`; the `class`-attribute operator forms
// (`[class*="-icon-"]`, `[class$=…]`, `[class~=…]`) denote the same families. `surface-not-found` treats a
// family as satisfied by a literal instance (`.-icon-foo`) or such a `class` selector.
WildcardSegment ::
    `*`

WildcardValue ::
    WildcardSegment
    Identifier WildcardSegment

// A modifier value: a literal value, or a `*` family standing in for the varying value, optionally with a
// literal prefix — `secondary`, `*`, `icon-*`. Reused as the suffix-form tail (SuffixModifierName).
Value ::
    Identifier
    WildcardValue

// The suffix form (the default): the modifier joined into the base class name with a separator. The tail
// is a `Value`, so it may be a `*` family — `.button--primary`, `.button--icon-arrow`, `.button--size-*`.
SuffixModifierName ::
    Identifier `--` Value

// The chained form: a separate prefixed class on the base — a `-<prop>` boolean modifier, or a
// `-<prop>-<value>` modifier split into prop and value. `Prop` is the segment up to the first interior
// hyphen; `Value` is the remainder (which may itself contain hyphens, or be a `*` family — `-icon-*`).
ChainedModifierName ::
    `-` Prop
    `-` Prop `-` Value

AttributeName ::
    Identifier

// A CSS attribute-selector comparison operator: `=` exact; `~=` whitespace-list member; `|=` hyphen
// prefix; `^=` prefix; `$=` suffix; `*=` substring. cssdoc maps `*=`/`|=` to a prefix family, `$=` to a
// suffix family, `~=`/`=` to a concrete name; `^=` anchors to the base class and isn't a modifier (see
// modifier.ts classAttrFamily).
AttributeOperator :: one of
    `=` `~=` `|=` `^=` `$=` `*=`

StringCharacters ::
    > one or more SourceCharacters other than the enclosing quote

QuotedString ::
    `"` StringCharacters `"`
    `'` StringCharacters `'`

AttributeValue ::
    QuotedString
    Identifier

// The attribute form: an attribute selector on the base, e.g. `.base[name="value"]` (CUBE), or a
// `class`-attribute family selector — `.base[class*="-icon-"]` denotes the `-icon-*` WildcardSegment
// family.
AttributeModifier ::
    `[` AttributeName `]`
    `[` AttributeName AttributeOperator AttributeValue `]`

// How a modifier is spelled is configurable. Three structural forms are recognized,
// shown with their default separators and a neutral `.base` component class;
// every separator and prefix shown here is configurable:
//   suffix    — joined into the base class name:            `.base--name`  (the default)
//   chained   — a separate prefixed class on the base:      `.base.-name`  (optionally split prop/value)
//   attribute — an attribute selector on the base:          `.base[name="value"]`

// A modifier name, in whichever of the three structural spellings the convention uses. This is
// what `@modifier` names and what references may target; the modifier set itself is derived
// from the CSS, so this only supplies the reference key.
ModifierName ::
    SuffixModifierName
    ChainedModifierName
    AttributeModifier

// Two non-modifier roles a convention may name. An element is joined into the base class with `__`,
// e.g. `.base__part`, and is recorded as a PART. A state class is a class chained to the base whose
// name starts with a state prefix, e.g. `.base.is-open`, and is recorded as a STATE. Neither is a
// modifier.
ElementName ::
    Identifier `__` Identifier

StateClass ::
    > a class chained to the base whose name starts with a state prefix

// A `.`-prefixed sub-element class, e.g. `.part`, or a `*` family — `.icon-*`.
PartName ::
    `.` Identifier
    `.` Identifier WildcardSegment

// Part and wrapper subjects are CSS selectors. Commas and whitespace inside CSS functions,
// attributes, strings, and comments are part of the subject, not tag-list separators.
PartSelector ::
    > a CSS selector subject

// A non-class part selector: an attribute selector, an ID, or a shadow-DOM pseudo (:host).
// `:host-context(…)` (host in a specific ancestor context) is also accepted — the bracket-aware
// parser reads the full token until the first unbracketed whitespace.
NonClassPartSelector ::
    AttributeModifier
    `#` Identifier
    `:host`

// A base-class selector, e.g. `.base`.
ClassSelector ::
    `.` Identifier

// The base selector for a component: a class, attribute selector, ID, or :host pseudo.
// An explicit @selector value prevents the class from being inferred from the CSS rules.
// Compound selectors (e.g. `[class*="x"][data-layout="y"]`) and `:host-context(…)` are also accepted;
// the bracket-aware parser reads until the first unbracketed whitespace.
CssSelectorArgument ::
    > a selector token, including bracketed attributes that may contain whitespace

// A `--`-prefixed custom property (`@property`) or custom function (`@function`) name.
CustomPropertyName ::
    > two hyphens followed by one or more ASCII letters, digits, underscores, or hyphens

// A documented property name accepts the CSS custom-property spelling with an optional prefix;
// escaped identifiers are decoded to the same canonical custom-property name.
CssPropertySubject ::
    > a CSS identifier, optionally prefixed by two hyphens

// The doc-comment parser captures any nonempty descriptor body; CSS registration validation is separate.
SyntaxBody ::
    > one or more characters other than >

// The `<…>` CSS syntax descriptor on a `@property` line, e.g. `<number>`.
SyntaxDescriptor ::
    `<` SyntaxBody `>`

TextRun ::
    > a run of prose containing no unescaped inline tag outside a code span or code fence

LayerName ::
    > a cascade-layer name, optionally dotted, e.g. theme.dark

// Nested CSS: each rule's selector is a node, and the rules nested inside it are its children. A
// node's selector is a full compound/complex selector, so `:has()` (contains), `:is()` or a selector
// list (one-of), and `:not()` (not) express relationships between the related parts.
// The selector is parsed as part of the nested CSS body by the configured CSS parser.
Selector ::
    > a CSS compound or complex selector

CustomTagContent ::
    > tag-specific content, interpreted per the tag's configured syntax kind

// The selector-token scanner keeps bracketed attributes together, including quoted whitespace.
ModifierSelector ::
    > a nonempty selector token with bracketed attributes, or a bare modifier name

MemberName ::
    > one or more ASCII letters, digits, underscores, or hyphens

StateArgument ::
    > one or more ASCII letters, digits, underscores, or hyphens

AnnotationBody ::
    > numbered lines, each beginning with digits and a period, with optional continuation lines

AnnotationId ::
    > one or more letters, digits, underscores, hyphens, or dots

ReferenceBody ::
    > digits followed by an optional period and optional prose

ElementBody ::
    > a comma-separated element expression

MembersBody ::
    > comma-separated member names

ExtendsBody ::
    > one record reference naming the documentation base

StructureParameters ::
    > an at-rule prelude up to its opening brace

StructureReference ::
    > a recognized structure reference at-rule, with optional cardinality and nested children

// ============================================================================================
// Syntactic grammar
// ============================================================================================

// Record references may qualify the source, provider, record kind, and typed CSS member.
RecordReference ::
    > a record reference with optional source, provider, kind, and typed member qualifiers

// Inline links may also address an explicitly JSON-quoted external URL.
CssReference :
    RecordReference
    > a JSON-quoted external URL in url(...)

LinkTag :
    InlineOpen `link` WhiteSpace CssReference InlineClose
    InlineOpen `link` WhiteSpace CssReference WhiteSpace? `|` WhiteSpace? LinkLabel InlineClose

LinkLabel ::
    > nonempty plain text; backslash escapes backslashes, pipes, and closing braces

PrivateTag :
    InlineOpen `private` InlineClose

AsMetadata :
    InlineOpen `as` WhiteSpace Identifier InlineClose

InteractionMetadata :
    InlineOpen `interaction` InlineClose

GlobalMetadata :
    InlineOpen `global` InlineClose

DeprecatedMetadata :
    InlineOpen `deprecated` InlineClose

AliasMetadata :
    InlineOpen `alias` WhiteSpace ModifierSelector InlineClose

ReplacementMetadata :
    InlineOpen `replacement` WhiteSpace ModifierSelector InlineClose

RestrictedMetadata :
    InlineOpen `restricted` InlineClose

SyntaxMetadata :
    InlineOpen `syntax` WhiteSpace SyntaxDescriptor InlineClose

InitialMetadata :
    InlineOpen `initial` WhiteSpace MetadataArgument InlineClose

InheritsMetadata :
    InlineOpen `inherits` InlineClose
    InlineOpen `inherits` WhiteSpace Identifier InlineClose

ProfileMetadata :
    InlineOpen `profile` WhiteSpace Identifier InlineClose

ForMetadata :
    InlineOpen `for` WhiteSpace CssSelectorArgument InlineClose

MetadataArgument ::
    > one or more characters up to the matching inline close brace

// These values are recognized in block headers only; their allowed parent tags are defined by the
// CSSDoc vocabulary. They aren't part of Description or the prose InlineTag production.
HeaderMetadata :
    AsMetadata
    InteractionMetadata
    GlobalMetadata
    DeprecatedMetadata
    AliasMetadata
    ReplacementMetadata
    RestrictedMetadata
    SyntaxMetadata
    InitialMetadata
    InheritsMetadata
    ProfileMetadata
    ForMetadata

InlineTag :
    LinkTag
    PrivateTag

DescriptionAtom :
    TextRun
    InlineTag

// Free-text prose that may interleave inline tags.
Description :
    DescriptionAtom
    Description DescriptionAtom

RecordKeyword :
    `@component`
    `@name`
    `@utility`
    `@declaration`

RecordTag :
    RecordKeyword WhiteSpace RecordName
    RecordKeyword WhiteSpace RecordName WhiteSpace PrivateTag
    RecordKeyword WhiteSpace RecordName WhiteSpace Separator WhiteSpace Description
    RecordKeyword WhiteSpace RecordName WhiteSpace PrivateTag WhiteSpace Separator WhiteSpace Description

// `@selector` explicitly declares the component's base CSS selector when it isn't a plain class —
// accepts any simple selector: class (`.button`), attribute (`[data-layout="x"]`), ID (`#foo`),
// compound (`[class*="x"][data-layout="y"]`), or shadow-DOM pseudo (`:host`, `:host-context(…)`).
SelectorTag :
    `@selector` WhiteSpace CssSelectorArgument

ReleaseStage ::
    ReleaseStageStart
    ReleaseStage ReleaseStageCharacter
    ReleaseStage `-` ReleaseStageCharacter

ReleaseStageStart ::
    > an ASCII lowercase letter

ReleaseStageCharacter ::
    ReleaseStageStart
    Digit

StageTag :
    `@stage` WhiteSpace ReleaseStage
    `@stage` WhiteSpace ReleaseStage WhiteSpace Separator WhiteSpace Description

RemarkMetadata :
    PrivateTag
    ForMetadata

RemarkMetadataList :
    RemarkMetadata
    RemarkMetadataList WhiteSpace RemarkMetadata

RemarksTag :
    `@remarks` WhiteSpace Separator WhiteSpace? Description
    `@remarks` WhiteSpace Identifier WhiteSpace Separator WhiteSpace? Description
    `@remarks` WhiteSpace RemarkMetadataList WhiteSpace Separator WhiteSpace? Description
    `@remarks` WhiteSpace Identifier WhiteSpace RemarkMetadataList WhiteSpace Separator WhiteSpace? Description

SinceTag :
    `@since` WhiteSpace RecordName
    `@since` WhiteSpace RecordName WhiteSpace Separator WhiteSpace Description

GroupKeyword :
    `@group`

GroupName ::
    > a group name, which may contain spaces, up to an optional description separator

GroupTag :
    GroupKeyword WhiteSpace GroupName
    GroupKeyword WhiteSpace GroupName WhiteSpace Separator WhiteSpace Description

DeprecatedTag :
    `@deprecated`
    `@deprecated` WhiteSpace Separator WhiteSpace? Description
    `@deprecated` WhiteSpace RecordReference
    `@deprecated` WhiteSpace RecordReference WhiteSpace Separator WhiteSpace? Description

ExampleBody :
    > verbatim example text, which may span multiple lines

ExampleLabelCharacter ::
    LowercaseLetter
    Digit

LowercaseLetter ::
    > an ASCII lowercase letter

ExampleLabel ::
    ExampleLabelCharacter
    ExampleLabel ExampleLabelCharacter
    ExampleLabel `-` ExampleLabelCharacter

ExampleLabels :
    ExampleLabel
    ExampleLabels WhiteSpace? `,` WhiteSpace? ExampleLabel

ExampleHeader :
    ExampleLabels
    ExampleLabels WhiteSpace PrivateTag
    PrivateTag

ExampleTag :
    `@example` WhiteSpace Separator WhiteSpace? ExampleBody
    `@example` WhiteSpace ExampleHeader WhiteSpace Separator WhiteSpace? ExampleBody

// The source migrator recognizes 0.20.x `labels=[…]` headers; the 1.0 parser does not.

ModifierMetadata :
    AsMetadata
    InteractionMetadata
    GlobalMetadata
    DeprecatedMetadata
    ReplacementMetadata
    AliasMetadata

ModifierMetadataList :
    ModifierMetadata
    ModifierMetadataList WhiteSpace ModifierMetadata

// CSS supplies the modifier set. Header metadata annotates it; tag-shaped description text is prose.
ModifierTag :
    `@modifier` WhiteSpace ModifierSelector
    `@modifier` WhiteSpace ModifierSelector WhiteSpace ModifierMetadataList
    `@modifier` WhiteSpace ModifierSelector WhiteSpace Separator WhiteSpace Description
    `@modifier` WhiteSpace ModifierSelector WhiteSpace ModifierMetadataList WhiteSpace Separator WhiteSpace Description

// Effect targets use the shared record/member reference syntax. Split only at top-level commas.
EffectTargets :
    RecordReference
    EffectTargets WhiteSpace? `,` WhiteSpace? RecordReference

EffectSource :
    `modifier` `(` ModifierSelector `)`

AffectsTag :
    `@affects` WhiteSpace EffectSource WhiteSpace? `->` WhiteSpace? EffectTargets
    `@affects` WhiteSpace EffectSource WhiteSpace? `->` WhiteSpace? EffectTargets WhiteSpace Separator WhiteSpace Description

// A name override identifies the same selector; it doesn't introduce another CSS surface.
PartTag :
    `@part` WhiteSpace PartSelector
    `@part` WhiteSpace PartSelector WhiteSpace AsMetadata
    `@part` WhiteSpace PartSelector WhiteSpace Separator WhiteSpace Description
    `@part` WhiteSpace PartSelector WhiteSpace AsMetadata WhiteSpace Separator WhiteSpace Description

WrapperTag :
    `@wrapper` WhiteSpace PartSelector
    `@wrapper` WhiteSpace PartSelector WhiteSpace AsMetadata
    `@wrapper` WhiteSpace PartSelector WhiteSpace Separator WhiteSpace Description
    `@wrapper` WhiteSpace PartSelector WhiteSpace AsMetadata WhiteSpace Separator WhiteSpace Description

// A shadow-DOM exposed part (`::part(name)`), named by a bare identifier, e.g. `@csspart header`.
ShadowPartName :
    Identifier

CssPartTag :
    `@csspart` WhiteSpace ShadowPartName
    `@csspart` WhiteSpace ShadowPartName WhiteSpace Separator WhiteSpace Description

PseudoElementSubject :
    Identifier
    `::` Identifier

PseudoTag :
    `@pseudo` WhiteSpace PseudoElementSubject
    `@pseudo` WhiteSpace PseudoElementSubject WhiteSpace Separator WhiteSpace Description

CssPropertyKeyword :
    `@property`

// A registered custom property; the registration is derived from the `@property` at-rule, this adds prose.
CssPropertyTag :
    CssPropertyKeyword WhiteSpace CssPropertySubject
    CssPropertyKeyword WhiteSpace CssPropertySubject WhiteSpace? Separator WhiteSpace? Description
    CssPropertyKeyword WhiteSpace CssPropertySubject WhiteSpace PropertyMetadataList
    CssPropertyKeyword WhiteSpace CssPropertySubject WhiteSpace PropertyMetadataList WhiteSpace Separator WhiteSpace Description

PropertyMetadata :
    SyntaxMetadata
    InitialMetadata
    InheritsMetadata

PropertyMetadataList :
    PropertyMetadata
    PropertyMetadataList WhiteSpace PropertyMetadata

// A design token the component consumes (`var(--name)`); the set is derived from the CSS, this adds prose.
TokenTag :
    `@token` WhiteSpace? Separator WhiteSpace Description
    `@token` WhiteSpace CustomPropertyNameList
    `@token` WhiteSpace CustomPropertyNameList WhiteSpace Separator WhiteSpace Description

CustomPropertyNameList :
    CustomPropertyName
    CustomPropertyNameList WhiteSpace? `,` WhiteSpace? CustomPropertyName

// A state name: a bare identifier, a custom `:state(name)`, a native pseudo-class (e.g.
// `:disabled`), or a bracketed attribute-reflected state (e.g. `[aria-sort="ascending"]`).
StateName :
    Identifier
    `:` Identifier
    `:state` `(` WhiteSpace? StateArgument WhiteSpace? `)`
    AttributeModifier

CssStateTag :
    `@cssstate` WhiteSpace StateName
    `@cssstate` WhiteSpace StateName WhiteSpace? Separator WhiteSpace Description

SlotName :
    Identifier

SlotTag :
    `@slot` WhiteSpace SlotName
    `@slot` WhiteSpace SlotName WhiteSpace Separator WhiteSpace Description
    `@slot` WhiteSpace Separator WhiteSpace Description

// A CSS custom function (`@function --name`), derived from the `@function` at-rule.
CssFunctionTag :
    `@function` WhiteSpace CustomPropertyName
    `@function` WhiteSpace CustomPropertyName WhiteSpace Separator WhiteSpace Description

AnimationName :
    Identifier

KeyframesKeyword :
    `@keyframes`

// An animation the component exposes (`@keyframes`), derived from the `@keyframes` at-rule.
KeyframesTag :
    KeyframesKeyword WhiteSpace AnimationName
    KeyframesKeyword WhiteSpace AnimationName WhiteSpace Separator WhiteSpace Description

// A cascade layer (`@layer`), derived from `@layer` names.
LayerNameList :
    LayerName
    LayerNameList WhiteSpace? `,` WhiteSpace? LayerName

LayerTag :
    `@layer` WhiteSpace LayerNameList
    `@layer` WhiteSpace LayerNameList WhiteSpace Separator WhiteSpace Description

ScopePrelude ::
    > a CSS scope root selector list, optionally followed by a limit selector list

// A scope tag annotates an AST-derived CSS scope; it may omit the prelude when exactly one matches.
CssScopeTag :
    `@scope` WhiteSpace? Separator WhiteSpace Description
    `@scope` WhiteSpace ScopePrelude
    `@scope` WhiteSpace ScopePrelude WhiteSpace Separator WhiteSpace Description

ConditionPrelude ::
    > a CSS condition prelude, excluding a top-level description divider

// A container-query surface (`@container`), derived from `@container` / `container-name`.
ContainerTag :
    `@container` WhiteSpace ConditionPrelude
    `@container` WhiteSpace ConditionPrelude WhiteSpace Separator WhiteSpace Description

// A feature-query dependency (`@supports`), derived from `@supports` conditions.
SupportsTag :
    `@supports` WhiteSpace ConditionPrelude
    `@supports` WhiteSpace ConditionPrelude WhiteSpace Separator WhiteSpace Description

MediaKeyword :
    `@media`

// Media conditions the component responds to, derived from `@media` rules.
MediaTag :
    MediaKeyword WhiteSpace ConditionPrelude
    MediaKeyword WhiteSpace ConditionPrelude WhiteSpace Separator WhiteSpace Description

// The list and node refer to each other, so one reference necessarily points to a later definition.
StructureNodeList :
    StructureNode
    StructureNodeList StructureNode

// Structure uses the configured CSS parser. Cardinality may appear as a trailing selector pseudo
// or reference suffix. Unknown at-rules are ignored, and malformed CSS produces an empty tree.
StructureNode :
    Selector `{` StructureNodeList? `}`
    `@scope` WhiteSpace? StructureParameters `{` StructureNodeList? `}`
    `@variant` WhiteSpace? StructureParameters? `{` StructureNodeList? `}`
    StructureReference

StructureBody :
    StructureNodeList
    Description StructureNodeList

StructureTag :
    `@structure` StructureBody

ElementTag :
    `@element` WhiteSpace ElementBody
    `@element` WhiteSpace ElementBody WhiteSpace ProfileMetadata
    `@element` WhiteSpace ElementBody WhiteSpace Separator WhiteSpace Description
    `@element` WhiteSpace ElementBody WhiteSpace ProfileMetadata WhiteSpace Separator WhiteSpace Description

// A related component cross-reference, named by its record name.
RelatedTag :
    `@related` WhiteSpace RecordName
    `@related` WhiteSpace RecordName WhiteSpace Separator WhiteSpace Description

// Declared family membership: distinct from `@structure` containment (fixed position) and from
// `@related` (loose "see also") — feeds the parent's Subcomponents section even when this record
// isn't nested in the parent's own `@structure`. `{@restricted}` means this record must only ever
// appear inside that parent.
ExtendsTag :
    `@extends` WhiteSpace RecordReference

MemberOfTag :
    `@memberOf` WhiteSpace RecordReference
    `@memberOf` WhiteSpace RecordReference WhiteSpace RestrictedMetadata
    `@memberOf` WhiteSpace RecordReference WhiteSpace Separator WhiteSpace Description
    `@memberOf` WhiteSpace RecordReference WhiteSpace RestrictedMetadata WhiteSpace Separator WhiteSpace Description

// Parent-side member declaration (repeatable); a list shares one restriction.
// Inside `@structure`, `@member child` is treated as local structure content (not a new block tag).
MemberTag :
    `@member` WhiteSpace MembersBody
    `@member` WhiteSpace MembersBody WhiteSpace RestrictedMetadata
    `@member` WhiteSpace MembersBody WhiteSpace Separator WhiteSpace Description
    `@member` WhiteSpace MembersBody WhiteSpace RestrictedMetadata WhiteSpace Separator WhiteSpace Description

AnnotationTag :
    `@annotation` WhiteSpace AnnotationId WhiteSpace Separator WhiteSpace? Description
    `@annotation` WhiteSpace AnnotationId WhiteSpace PrivateTag WhiteSpace Separator WhiteSpace? Description

RefTag :
    `@ref` WhiteSpace ReferenceBody

DecoratorTag :
    `@readonly`
    `@global`
    `@preventExtensions`
    `@sealed`
    `@frozen`

CustomTag :
    BlockSigil Identifier
    BlockSigil Identifier WhiteSpace CustomTagContent

BlockTag :
    RecordTag
    SelectorTag
    StageTag
    RemarksTag
    ModifierTag
    AffectsTag
    PartTag
    WrapperTag
    CssPartTag
    PseudoTag
    CssPropertyTag
    TokenTag
    CssStateTag
    CssFunctionTag
    KeyframesTag
    LayerTag
    CssScopeTag
    ContainerTag
    SupportsTag
    MediaTag
    SlotTag
    StructureTag
    ElementTag
    ExampleTag
    RelatedTag
    ExtendsTag
    MemberOfTag
    MemberTag
    AnnotationTag
    RefTag
    DecoratorTag
    DeprecatedTag
    SinceTag
    GroupTag
    CustomTag

TagList :
    [empty]
    TagList BlockTag

// A doc comment is a sequence of block tags. Leading untagged prose is ignored; each `@tag` opens a
// block that runs until the next tag-shaped line. Unknown tags start ignored blocks outside
// `@structure`. Inside `@structure`, unknown at-rules and indented known tags are kept as CSS content;
// a known unindented tag opens a new block.
//
// Multi-line tag descriptions: Many tags accept a description after the `—` or `-` separator
// (e.g., `@modifier`, `@part`, `@property`). Long descriptions may span multiple lines by
// indenting continuation lines. The parser normalizes whitespace, joining continuation lines into
// a single line except where Markdown structure (like lists or paragraph breaks) is detected and
// preserved. Example:
//
//   @modifier -should-animate {@interaction} — Toggled by JS
//     while the ring's growth animation runs.
//
// This results in a single-line description: "Toggled by JS while the ring's growth
// animation runs." But structured content is preserved:
//
//   @remarks -
//   Some notes:
//   - Point A
//   - Point B
//
// Results in a multi-line description with the list structure intact.
DocComment :
    CommentOpen TagList CommentClose

// Ordinary CSS comments can suppress authoring diagnostics by rule and optional tag scope.
DirectiveKind :: one of
    `cssdoc-disable` `cssdoc-enable` `cssdoc-disable-line` `cssdoc-disable-next-line` `cssdoc-expect-error`

DirectiveWhiteSpace ::
    HorizontalWhiteSpace
    LineTerminator
    DirectiveWhiteSpace HorizontalWhiteSpace
    DirectiveWhiteSpace LineTerminator

DirectiveTag :
    BlockSigil? Identifier

DirectiveTags :
    DirectiveTag
    DirectiveTags DirectiveWhiteSpace? `,` DirectiveWhiteSpace? DirectiveTag

DirectiveRule :
    Identifier
    Identifier `(` DirectiveWhiteSpace? DirectiveTags DirectiveWhiteSpace? `)`

DirectiveRules :
    DirectiveRule
    DirectiveRules DirectiveWhiteSpace DirectiveRule
    DirectiveRules DirectiveWhiteSpace? `,` DirectiveWhiteSpace? DirectiveRule

DirectiveReason ::
    > nonempty comment text

DirectiveComment :
    `/*` DirectiveWhiteSpace? DirectiveKind DirectiveWhiteSpace? `*/`
    `/*` DirectiveWhiteSpace? DirectiveKind DirectiveWhiteSpace DirectiveRules DirectiveWhiteSpace? `*/`
    `/*` DirectiveWhiteSpace? DirectiveKind DirectiveWhiteSpace `-` DirectiveWhiteSpace DirectiveReason DirectiveWhiteSpace? `*/`
    `/*` DirectiveWhiteSpace? DirectiveKind DirectiveWhiteSpace DirectiveRules DirectiveWhiteSpace `-` DirectiveWhiteSpace DirectiveReason DirectiveWhiteSpace? `*/`
```
