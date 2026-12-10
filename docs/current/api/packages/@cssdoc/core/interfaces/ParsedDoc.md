# Interface: ParsedDoc

Defined in: [packages/core/src/grammar/model.ts:90](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L90)

The structured content extracted from one doc-comment block.

## Properties

### affects

```ts
affects: (AffectsHeader & object)[];
```

Defined in: [packages/core/src/grammar/model.ts:134](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L134)

Authored effects with their source selector, target references, and shared prose.

***

### animations

```ts
animations: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:173](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L173)

`@keyframes` descriptions, keyed by animation name.

***

### annotations

```ts
annotations: Map<number, string>;
```

Defined in: [packages/core/src/grammar/model.ts:207](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L207)

Parsed numeric annotation definitions, keyed by reference index.

***

### blocks

```ts
blocks: readonly DocCommentBlock[];
```

Defined in: [packages/core/src/grammar/model.ts:92](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L92)

Authored tag blocks and their UTF-16 ranges, including unknown and disabled tags.

***

### className?

```ts
className?: string;
```

Defined in: [packages/core/src/grammar/model.ts:102](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L102)

`@selector` — an explicit base CSS selector (any valid simple selector; otherwise inferred from the CSS).

***

### component?

```ts
component?: string;
```

Defined in: [packages/core/src/grammar/model.ts:98](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L98)

A record-opening tag's canonical name. Marks a record boundary.

***

### conditions

```ts
conditions: DocCondition[];
```

Defined in: [packages/core/src/grammar/model.ts:177](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L177)

`@container`/`@supports`/`@media` authored conditions.

***

### cssParts

```ts
cssParts: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:148](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L148)

`@csspart` descriptions (shadow-DOM `::part()`), keyed by the bare part name (e.g. `header`).

***

### cssProperties

```ts
cssProperties: DocCssProperty[];
```

Defined in: [packages/core/src/grammar/model.ts:161](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L161)

`@property` declarations.

***

### cssStates

```ts
cssStates: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:163](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L163)

`@cssstate` descriptions, keyed by state name.

***

### customBlocks

```ts
customBlocks: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar/model.ts:260](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L260)

Content of registered custom (block) tags, keyed by tag name without its `@`.

***

### decorators

```ts
decorators: DocDecorators;
```

Defined in: [packages/core/src/grammar/model.ts:234](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L234)

Record-level object-model decorators.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar/model.ts:203](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L203)

Deprecation guidance, or the replacement when no guidance is authored.

***

### deprecatedReplacement?

```ts
deprecatedReplacement?: string;
```

Defined in: [packages/core/src/grammar/model.ts:205](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L205)

The optional replacement argument from a `@deprecated` tag.

***

### elementDeclarations

```ts
elementDeclarations: CssElementDeclaration[];
```

Defined in: [packages/core/src/grammar/model.ts:169](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L169)

Element declarations in source order, including their rationales.

***

### elements

```ts
elements: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar/model.ts:167](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L167)

Raw `@element` declarations keyed by profile (`""` for default), in author order.

***

### exampleLabels?

```ts
exampleLabels?: Record<number, readonly string[]>;
```

Defined in: [packages/core/src/grammar/model.ts:183](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L183)

Example labels keyed by zero-based index into [examples](#examples).

***

### examples

```ts
examples: string[];
```

Defined in: [packages/core/src/grammar/model.ts:181](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L181)

`@example` blocks.

***

### exampleSpans?

```ts
exampleSpans?: Record<number, {
  end: number;
  start: number;
}>;
```

Defined in: [packages/core/src/grammar/model.ts:187](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L187)

Source ranges of 1.0 example bodies, keyed by example index and relative to the input comment.

***

### extends?

```ts
extends?: string;
```

Defined in: [packages/core/src/grammar/model.ts:94](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L94)

Record name supplied by `@extends`, when authored.

***

### fullSelector?

```ts
fullSelector?: string;
```

Defined in: [packages/core/src/grammar/model.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L109)

The full, untruncated `@selector` text as authored, before [className](#classname) truncates it to its
leading token (e.g. `.pfx-list > li` stays whole here even though `className` becomes `.pfx-list`).
Lets callers detect when an authored `@selector` names a descendant compound rather than a plain
base selector, without changing what `className` resolves to elsewhere.

***

### functions

```ts
functions: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:171](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L171)

`@function` descriptions, keyed by function name (e.g. `--negate`).

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:258](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L258)

Set by a record-level `@global` tag — modifiers of this record apply to other records.

***

### group?

```ts
group?: string;
```

Defined in: [packages/core/src/grammar/model.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L119)

`@group` — a documentation group.

***

### hasMemberOfTag

```ts
hasMemberOfTag: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:247](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L247)

Whether any child-side membership tag was authored, including malformed tags.

***

### kind?

```ts
kind?: CssRecordKind;
```

Defined in: [packages/core/src/grammar/model.ts:100](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L100)

The record kind chosen by the opening tag.

***

### layers

```ts
layers: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:175](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L175)

`@layer` descriptions, keyed by layer name.

***

### memberEntries

```ts
memberEntries: object[];
```

Defined in: [packages/core/src/grammar/model.ts:251](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L251)

Repeatable `@member` declarations on the parent record.

#### name

```ts
name: string;
```

Name of the member record.

#### private

```ts
private: boolean;
```

Whether the member is private.

***

### memberOf?

```ts
memberOf?: object;
```

Defined in: [packages/core/src/grammar/model.ts:238](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L238)

`@memberOf <component> {@restricted}`, when authored.

#### component

```ts
component: string;
```

Name of the containing record.

#### private

```ts
private: boolean;
```

Whether the relationship is restricted to that parent.

***

### memberOfDeclarations

```ts
memberOfDeclarations: object[];
```

Defined in: [packages/core/src/grammar/model.ts:245](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L245)

Source-ordered, valid child-side membership claims.

#### component

```ts
component: string;
```

#### private

```ts
private: boolean;
```

***

### memberOfInvalid

```ts
memberOfInvalid: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:249](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L249)

Whether a child-side membership header was malformed.

***

### modifiers

```ts
modifiers: Map<string, DocModifier>;
```

Defined in: [packages/core/src/grammar/model.ts:125](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L125)

`@modifier` prose, keyed by the derived modifier name (e.g. `-color-secondary`, `data-variant="ghost"`).

***

### modifierSelectors

```ts
modifierSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:130](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L130)

The original CSS selector for each `@modifier`, keyed by the derived name.
Set only for non-class modifiers (attribute, ID, `:host`). Class modifiers omit the entry.

***

### namedAnnotations

```ts
namedAnnotations: Map<string, {
  private?: boolean;
  text: string;
}>;
```

Defined in: [packages/core/src/grammar/model.ts:211](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L211)

Named annotation definitions from `@annotation`.

***

### namedRefs

```ts
namedRefs: object[];
```

Defined in: [packages/core/src/grammar/model.ts:221](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L221)

Named or structured annotation references from `@ref`.

#### attachment

```ts
attachment: "record";
```

Record-level attachment of the annotation reference.

#### private?

```ts
private?: boolean;
```

Whether the reference carries a private marker.

#### ref

```ts
ref: string | number;
```

Numeric or named annotation identifier.

#### text?

```ts
text?: string;
```

Authored annotation prose, when supplied with the reference.

***

### parts

```ts
parts: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:136](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L136)

`@part` descriptions, keyed by the derived part name (e.g. `item`, `data-layout`).

***

### partSelectors

```ts
partSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:142](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L142)

The original CSS selector for each `@part`, keyed by the derived name.
Set only for non-class parts (attribute, ID, `:host`). Class parts omit the entry;
callers reconstruct the selector as `.${name}` when absent.

***

### privateAnnotationIds

```ts
privateAnnotationIds: Set<string | number>;
```

Defined in: [packages/core/src/grammar/model.ts:232](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L232)

Identifiers of annotations or references marked private in the doc comment.

***

### privateExamples?

```ts
privateExamples?: number[];
```

Defined in: [packages/core/src/grammar/model.ts:185](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L185)

Private examples, keyed by zero-based index into [examples](#examples).

***

### prose

```ts
prose: readonly DocCommentProse[];
```

Defined in: [packages/core/src/grammar/model.ts:96](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L96)

Framing-free prose and source ranges; lite always uses plain interpretation.

***

### pseudoElements

```ts
pseudoElements: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:150](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L150)

`@pseudo` descriptions (native pseudo-elements), keyed by the bare name (e.g. `before`).

***

### refs

```ts
refs: number[];
```

Defined in: [packages/core/src/grammar/model.ts:209](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L209)

Parsed `@ref` values in author order.

***

### related

```ts
related: CssRelated[];
```

Defined in: [packages/core/src/grammar/model.ts:236](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L236)

`@related` component cross-references.

***

### releaseStage?

```ts
releaseStage?: string;
```

Defined in: [packages/core/src/grammar/model.ts:121](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L121)

Release maturity from `@stage`.

***

### remarks?

```ts
remarks?: string;
```

Defined in: [packages/core/src/grammar/model.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L115)

`@remarks` — extended prose.

***

### scopes

```ts
scopes: DocScope[];
```

Defined in: [packages/core/src/grammar/model.ts:179](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L179)

`@scope` descriptions, matched against AST-derived CSS scopes during model assembly.

***

### selectorHasCombinator?

```ts
selectorHasCombinator?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:111](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L111)

Whether the full parser found a top-level combinator in the authored selector.

***

### since?

```ts
since?: string;
```

Defined in: [packages/core/src/grammar/model.ts:117](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L117)

`@since` — version introduced.

***

### slots

```ts
slots: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:165](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L165)

`@slot` descriptions, keyed by slot name (empty string for the default slot).

***

### structure?

```ts
structure?: StructureNode[];
```

Defined in: [packages/core/src/grammar/model.ts:197](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L197)

`@structure` — the nested-CSS body, parsed into a selector tree by [parseStructure](../functions/parseStructure.md).

***

### structureDescription?

```ts
structureDescription?: string;
```

Defined in: [packages/core/src/grammar/model.ts:201](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L201)

An optional prose description leading the `@structure` body.

***

### structureVariants?

```ts
structureVariants?: StructureVariant[];
```

Defined in: [packages/core/src/grammar/model.ts:199](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L199)

Alternative DOM shapes from top-level `@variant` blocks in `@structure`, when authored.

***

### summary?

```ts
summary?: string;
```

Defined in: [packages/core/src/grammar/model.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L113)

One-line intro from a record header.

***

### surfaceDeclarations

```ts
surfaceDeclarations: DocSurfaceDeclaration[];
```

Defined in: [packages/core/src/grammar/model.ts:132](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L132)

Selector annotations in source order, including repeated documentation names.

***

### todos

```ts
todos: string[];
```

Defined in: [packages/core/src/grammar/model.ts:159](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L159)

Internal development notes from inline CSS comments.

***

### tokenProse

```ts
tokenProse: string[];
```

Defined in: [packages/core/src/grammar/model.ts:146](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L146)

General prose from unqualified `@token` tags, in author order.

***

### tokens

```ts
tokens: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:144](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L144)

Named `@token` descriptions, keyed by custom-property name (e.g. `--color-primary`).

***

### visibility?

```ts
visibility?: CssVisibility;
```

Defined in: [packages/core/src/grammar/model.ts:123](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L123)

Audience visibility from the record's privacy metadata.

***

### wrappers

```ts
wrappers: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:152](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L152)

`@wrapper` descriptions, keyed by the derived selector name (e.g. `badge-wrapper`, `data-slot`).

***

### wrapperSelectors

```ts
wrapperSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar/model.ts:157](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L157)

The original CSS selector for each `@wrapper`, keyed by the derived name.
Set only for non-class wrappers (attribute, ID, `:host`). Class wrappers omit the entry.
