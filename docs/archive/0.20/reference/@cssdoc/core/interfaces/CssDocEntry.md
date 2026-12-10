# Interface: CssDocEntry

Defined in: [packages/core/src/model.ts:373](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L373)

One documented CSS record: its base class plus everything derived from the CSS + doc comments.

## Properties

### accessibility?

```ts
accessibility?: string;
```

Defined in: [packages/core/src/model.ts:397](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L397)

Accessibility guidance, from `@a11y`/`@accessibility`.

***

### animations

```ts
animations: CssAnimation[];
```

Defined in: [packages/core/src/model.ts:434](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L434)

Animations (`@keyframes`) this component exposes.

***

### annotations

```ts
annotations: CssAnnotation[];
```

Defined in: [packages/core/src/model.ts:465](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L465)

Local annotation legend rows from `@annotations`, in author order.

***

### className

```ts
className: string;
```

Defined in: [packages/core/src/model.ts:381](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L381)

The base CSS selector — a class (`.button`), attribute (`[data-layout="x"]`), ID (`#foo`),
 or shadow-DOM pseudo (`:host`) — inferred from the first bare-class rule or set explicitly via
 `@selector`. Always non-empty (falls back to `.${name}` when inference fails).

***

### compat

```ts
compat: string[];
```

Defined in: [packages/core/src/model.ts:471](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L471)

Browser-support / feature-compatibility notes from `@compat`.

***

### conditions

```ts
conditions: CssCondition[];
```

Defined in: [packages/core/src/model.ts:438](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L438)

Conditional-support blocks (`@container`/`@supports`/`@media`) the rules sit under.

***

### cssPropertiesConsumed

```ts
cssPropertiesConsumed: CssTokenConsumed[];
```

Defined in: [packages/core/src/model.ts:428](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L428)

Design tokens this component consumes: every `--*` custom property referenced via `var(...)` inside
its rules, each annotated with `@tokens` prose where authored (and including any `@tokens`-declared
token not literally found via `var()`).

***

### cssPropertiesDeclared

```ts
cssPropertiesDeclared: CssPropertyDeclared[];
```

Defined in: [packages/core/src/model.ts:430](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L430)

Custom properties this component declares (`@property`) or documents (`@cssproperty`).

***

### customBlocks?

```ts
customBlocks?: Record<string, string[]>;
```

Defined in: [packages/core/src/model.ts:489](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L489)

Content of registered custom (block) tags, keyed by tag name without its `@`. Populated only for
tags added via configuration; unregistered unknown tags are ignored. Absent when none were found.

***

### decorators

```ts
decorators: CssDecorator[];
```

Defined in: [packages/core/src/model.ts:469](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L469)

Record-level object-model decorators.

***

### demo?

```ts
demo?: string;
```

Defined in: [packages/core/src/model.ts:457](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L457)

`@demo <spec>` (e.g. `self:button`), when authored.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/model.ts:459](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L459)

Component-level deprecation replacement text, when authored (the argument to a `@deprecated` tag).

***

### elements?

```ts
elements?: CssElementConstraints;
```

Defined in: [packages/core/src/model.ts:417](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L417)

Allowed HTML elements from `@element` (default + optional named profiles).

***

### exampleLabels?

```ts
exampleLabels?: Record<number, readonly string[]>;
```

Defined in: [packages/core/src/model.ts:442](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L442)

Private `@example` labels, keyed by zero-based index into [examples](#examples).

***

### examples

```ts
examples: string[];
```

Defined in: [packages/core/src/model.ts:440](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L440)

`@example` blocks, verbatim.

***

### functions

```ts
functions: CssFunction[];
```

Defined in: [packages/core/src/model.ts:432](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L432)

CSS custom functions (`@function`) this component defines.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/model.ts:403](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L403)

Set when this record carries a `@global` tag — its modifiers (and per-modifier `@global` flags)
apply to any record, not just this record's base class. Used during
validation and consumption checks to resolve modifier matches globally.

***

### group?

```ts
group?: string;
```

Defined in: [packages/core/src/model.ts:395](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L395)

A documentation group/category, from `@group`/`@category`.

***

### kind

```ts
kind: CssRecordKind;
```

Defined in: [packages/core/src/model.ts:377](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L377)

Which kind of CSS surface this documents (defaults to `component`).

***

### layers

```ts
layers: CssLayer[];
```

Defined in: [packages/core/src/model.ts:436](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L436)

Cascade layers (`@layer`) this component participates in.

***

### memberDeclarations?

```ts
memberDeclarations?: CssMemberDeclaration[];
```

Defined in: [packages/core/src/model.ts:482](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L482)

Structured parent-side member declarations from repeated `@member` tags.

***

### memberOf?

```ts
memberOf?: CssMemberOf;
```

Defined in: [packages/core/src/model.ts:478](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L478)

Declared family membership from `@memberOf` — this record is a member of another named record,
optionally `private` (must only ever appear inside that parent). Absent when not authored.

***

### members?

```ts
members?: string[];
```

Defined in: [packages/core/src/model.ts:480](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L480)

Member record names from `@members` — the inverse direction, declared on the parent.

***

### modifiers

```ts
modifiers: CssModifier[];
```

Defined in: [packages/core/src/model.ts:405](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L405)

AST-extracted modifiers, annotated with `@modifier` prose where authored.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:375](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L375)

The canonical record name from a record-opening tag, e.g. `button`.

***

### parts

```ts
parts: CssPart[];
```

Defined in: [packages/core/src/model.ts:407](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L407)

AST-extracted sub-element parts (class-based), annotated with `@part` prose where authored.

***

### privateRemarks?

```ts
privateRemarks?: string;
```

Defined in: [packages/core/src/model.ts:387](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L387)

Internal-only prose from `@privateRemarks` (emitters may choose to omit it from public output).

***

### pseudoElements

```ts
pseudoElements: CssPseudoElement[];
```

Defined in: [packages/core/src/model.ts:411](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L411)

Native pseudo-elements the component styles (`::before`, `::marker`, …), from `@pseudo` or a selector.

***

### refs

```ts
refs: number[];
```

Defined in: [packages/core/src/model.ts:467](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L467)

Local annotation references from `@ref`, in author order.

***

### related

```ts
related: CssRelated[];
```

Defined in: [packages/core/src/model.ts:473](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L473)

Related components from `@related`.

***

### releaseStage?

```ts
releaseStage?: CssReleaseStage;
```

Defined in: [packages/core/src/model.ts:389](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L389)

Release maturity from `@stage` or a legacy maturity flag tag.

***

### remarks?

```ts
remarks?: string;
```

Defined in: [packages/core/src/model.ts:385](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L385)

Extended prose from `@remarks`.

***

### see

```ts
see: string[];
```

Defined in: [packages/core/src/model.ts:461](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L461)

`@see <ref>` cross-references.

***

### shadowParts

```ts
shadowParts: CssPart[];
```

Defined in: [packages/core/src/model.ts:409](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L409)

Shadow-DOM exposed parts (`::part(name)`), from `@csspart` or a `::part()` selector.

***

### since?

```ts
since?: string;
```

Defined in: [packages/core/src/model.ts:393](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L393)

Version introduced, from `@since`.

***

### slots

```ts
slots: CssSlot[];
```

Defined in: [packages/core/src/model.ts:415](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L415)

Named slots the component shell exposes, from `@slot`.

***

### source?

```ts
source?: CssSource;
```

Defined in: [packages/core/src/model.ts:484](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L484)

Where the record was authored, when position info is available (for source links).

***

### states

```ts
states: CssState[];
```

Defined in: [packages/core/src/model.ts:413](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L413)

States the component reacts to, from `@cssstate`, `:state()`, pseudo-classes, or state classes.

***

### structure?

```ts
structure?: StructureNode[];
```

Defined in: [packages/core/src/model.ts:448](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L448)

The authored `@structure` element tree (top-level nodes), when present. When the `@structure` body
uses `@variant` blocks (see [structureVariants](#structurevariants)), this holds the first variant's nodes only,
for back-compat with any code that hasn't been updated to read `structureVariants`.

***

### structureDescription?

```ts
structureDescription?: string;
```

Defined in: [packages/core/src/model.ts:455](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L455)

An optional prose description leading the `@structure` body, when authored.

***

### structureVariants?

```ts
structureVariants?: StructureVariant[];
```

Defined in: [packages/core/src/model.ts:453](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L453)

Alternative DOM shapes for this component, when the authored `@structure` body contains one or
more top-level `@variant` blocks — absent for the common case of a single, non-variant structure.

***

### summary?

```ts
summary?: string;
```

Defined in: [packages/core/src/model.ts:383](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L383)

One-line summary from `@summary`.

***

### todos

```ts
todos: string[];
```

Defined in: [packages/core/src/model.ts:422](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L422)

Internal to-do notes, from `@todo` tags and `/* @todo … */` inline comments. Development notes,
not public API — emitters may omit them (like [CssDocEntry.privateRemarks](#privateremarks)).

***

### usage?

```ts
usage?: string;
```

Defined in: [packages/core/src/model.ts:463](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L463)

Usage prose from `@usage` — how to include the stylesheet / use the component.

***

### visibility?

```ts
visibility?: CssVisibility;
```

Defined in: [packages/core/src/model.ts:391](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L391)

Audience visibility; absent means public.
