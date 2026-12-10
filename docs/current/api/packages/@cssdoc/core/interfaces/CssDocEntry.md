# Interface: CssDocEntry

Defined in: [packages/core/src/model.ts:503](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L503)

One documented CSS record: its base class plus everything derived from the CSS + doc comments.

## Properties

### animations

```ts
animations: CssAnimation[];
```

Defined in: [packages/core/src/model.ts:589](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L589)

Animations (`@keyframes`) this component exposes.

***

### annotations

```ts
annotations: CssAnnotation[];
```

Defined in: [packages/core/src/model.ts:616](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L616)

Local annotation definitions, in author order.

***

### className

```ts
className: string;
```

Defined in: [packages/core/src/model.ts:538](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L538)

The base CSS selector — a class (`.button`), attribute (`[data-layout="x"]`), ID (`#foo`),
 or shadow-DOM pseudo (`:host`) — inferred from the first bare-class rule or set explicitly via
 `@selector`. Always non-empty (falls back to `.${name}` when inference fails).

***

### conditions

```ts
conditions: CssCondition[];
```

Defined in: [packages/core/src/model.ts:593](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L593)

Conditional-support blocks (`@container`/`@supports`/`@media`) the rules sit under.

***

### cssPropertiesConsumed

```ts
cssPropertiesConsumed: CssTokenConsumed[];
```

Defined in: [packages/core/src/model.ts:583](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L583)

Design tokens this component consumes: every `--*` custom property referenced via `var(...)` inside
its rules, each annotated with `@token` prose where authored. Authored tags don't add consumed
tokens that aren't present in the CSS.

***

### cssPropertiesDeclared

```ts
cssPropertiesDeclared: CssPropertyDeclared[];
```

Defined in: [packages/core/src/model.ts:585](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L585)

Custom properties declared by an at-rule or documented with `@property`.

***

### customBlocks?

```ts
customBlocks?: Record<string, string[]>;
```

Defined in: [packages/core/src/model.ts:644](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L644)

Content of registered custom (block) tags, keyed by tag name without its `@`. Populated only for
tags added via configuration; unregistered unknown tags are ignored. Absent when none were found.

***

### decorators

```ts
decorators: CssDecorator[];
```

Defined in: [packages/core/src/model.ts:620](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L620)

Record-level object-model decorators.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/model.ts:612](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L612)

Component-level deprecation guidance, or the replacement when no guidance is authored.

***

### deprecatedReplacement?

```ts
deprecatedReplacement?: string;
```

Defined in: [packages/core/src/model.ts:614](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L614)

Replacement reference authored before a `@deprecated` prose divider.

***

### elements?

```ts
elements?: CssElementConstraints;
```

Defined in: [packages/core/src/model.ts:570](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L570)

Allowed HTML elements from `@element` (default + optional named profiles).

***

### examples

```ts
examples: CssDocExample[];
```

Defined in: [packages/core/src/model.ts:597](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L597)

`@example` blocks and their own labels and privacy.

***

### extends?

```ts
extends?: string;
```

Defined in: [packages/core/src/model.ts:507](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L507)

Record name whose documentation this record extends.

***

### functions

```ts
functions: CssFunction[];
```

Defined in: [packages/core/src/model.ts:587](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L587)

CSS custom functions (`@function`) this component defines.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/model.ts:556](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L556)

Set when this record carries a `@global` tag — its modifiers (and per-modifier `@global` flags)
apply to any record, not just this record's base class. Used during
validation and consumption checks to resolve modifier matches globally.

***

### group?

```ts
group?: string;
```

Defined in: [packages/core/src/model.ts:550](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L550)

A documentation group from `@group`.

***

### inheritance?

```ts
inheritance?: object;
```

Defined in: [packages/core/src/model.ts:509](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L509)

Outcome of project-wide documentation inheritance resolution.

#### status

```ts
status: "resolved" | "missing" | "ambiguous" | "unavailable" | "cycle";
```

Resolution outcome, including incomplete and cyclic chains.

***

### inheritedFields?

```ts
inheritedFields?: Partial<Record<"remarks" | "deprecated" | "summary" | "structureDescription", {
  file?: string;
  name: string;
  providerId?: string;
}>>;
```

Defined in: [packages/core/src/model.ts:523](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L523)

Original source of each inherited single-value prose field.

***

### inheritedFrom?

```ts
inheritedFrom?: object;
```

Defined in: [packages/core/src/model.ts:514](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L514)

Original record when this entry's documentation was inherited.

#### file?

```ts
file?: string;
```

Optional source file of the source record.

#### name

```ts
name: string;
```

Canonical name of the source record.

#### providerId?

```ts
providerId?: string;
```

Provider containing the source record, when it isn't in the workspace.

***

### kind

```ts
kind: CssRecordKind;
```

Defined in: [packages/core/src/model.ts:534](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L534)

Which kind of CSS surface this documents (defaults to `component`).

***

### layers

```ts
layers: CssLayer[];
```

Defined in: [packages/core/src/model.ts:591](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L591)

Cascade layers (`@layer`) this component participates in.

***

### memberDeclarations?

```ts
memberDeclarations?: CssMemberDeclaration[];
```

Defined in: [packages/core/src/model.ts:637](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L637)

Structured parent-side member declarations from `@member` tags.

***

### memberOf?

```ts
memberOf?: CssMemberOf;
```

Defined in: [packages/core/src/model.ts:627](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L627)

Declared family membership from `@memberOf` — this record is a member of another named record,
optionally `private` (must only ever appear inside that parent). Absent when not authored.

***

### memberOfDeclarations?

```ts
memberOfDeclarations?: CssMemberOf[];
```

Defined in: [packages/core/src/model.ts:629](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L629)

Valid child-side membership declarations in source order, including conflicting claims.

***

### memberOfInvalid?

```ts
memberOfInvalid?: boolean;
```

Defined in: [packages/core/src/model.ts:631](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L631)

At least one authored child-side membership header was malformed.

***

### members?

```ts
members?: string[];
```

Defined in: [packages/core/src/model.ts:635](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L635)

Names from the parent's `@member` declarations.

***

### membership?

```ts
membership?: CssMembership;
```

Defined in: [packages/core/src/model.ts:633](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L633)

Resolved membership, when a project or snapshot has been reconciled.

***

### modifiers

```ts
modifiers: CssModifier[];
```

Defined in: [packages/core/src/model.ts:558](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L558)

AST-extracted modifiers, annotated with `@modifier` prose where authored.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:505](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L505)

The canonical record name from a record-opening tag, e.g. `button`.

***

### parts

```ts
parts: CssPart[];
```

Defined in: [packages/core/src/model.ts:560](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L560)

AST-extracted sub-element parts (class-based), annotated with `@part` prose where authored.

***

### privateFields?

```ts
privateFields?: ("remarks" | "deprecated" | "summary" | "structureDescription")[];
```

Defined in: [packages/core/src/model.ts:530](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L530)

Single-value prose fields that contain private authoring content.

***

### prose?

```ts
prose?: readonly Omit<DocCommentProse, "exampleIndex">[];
```

Defined in: [packages/core/src/model.ts:532](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L532)

Source-preserving prose and its effective full-core interpretation.

***

### pseudoElements

```ts
pseudoElements: CssPseudoElement[];
```

Defined in: [packages/core/src/model.ts:564](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L564)

Native pseudo-elements the component styles (`::before`, `::marker`, …), from `@pseudo` or a selector.

***

### refs

```ts
refs: (string | number | CssAnnotationReference)[];
```

Defined in: [packages/core/src/model.ts:618](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L618)

Local annotation references from `@ref`, in author order.

***

### related

```ts
related: CssRelated[];
```

Defined in: [packages/core/src/model.ts:622](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L622)

Related components from `@related`.

***

### releaseStage?

```ts
releaseStage?: string;
```

Defined in: [packages/core/src/model.ts:544](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L544)

Release maturity from `@stage` or a legacy maturity flag tag.

***

### remarks?

```ts
remarks?: string;
```

Defined in: [packages/core/src/model.ts:542](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L542)

Extended prose from `@remarks`.

***

### scopes

```ts
scopes: CssScope[];
```

Defined in: [packages/core/src/model.ts:595](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L595)

CSS `@scope` occurrences that enclose this record's rules.

***

### shadowParts

```ts
shadowParts: CssPart[];
```

Defined in: [packages/core/src/model.ts:562](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L562)

Shadow-DOM exposed parts (`::part(name)`), from `@csspart` or a `::part()` selector.

***

### since?

```ts
since?: string;
```

Defined in: [packages/core/src/model.ts:548](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L548)

Version introduced, from `@since`.

***

### slots

```ts
slots: CssSlot[];
```

Defined in: [packages/core/src/model.ts:568](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L568)

Named slots the component shell exposes, from `@slot`.

***

### source?

```ts
source?: CssSource;
```

Defined in: [packages/core/src/model.ts:639](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L639)

Where the record was authored, when position info is available (for source links).

***

### states

```ts
states: CssState[];
```

Defined in: [packages/core/src/model.ts:566](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L566)

States the component reacts to, from `@cssstate`, `:state()`, pseudo-classes, or state classes.

***

### structure?

```ts
structure?: StructureNode[];
```

Defined in: [packages/core/src/model.ts:603](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L603)

The authored `@structure` element tree (top-level nodes), when present. When the `@structure` body
uses `@variant` blocks (see [structureVariants](#structurevariants)), this holds the first variant's nodes only,
for back-compat with any code that hasn't been updated to read `structureVariants`.

***

### structureDescription?

```ts
structureDescription?: string;
```

Defined in: [packages/core/src/model.ts:610](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L610)

An optional prose description leading the `@structure` body, when authored.

***

### structureVariants?

```ts
structureVariants?: StructureVariant[];
```

Defined in: [packages/core/src/model.ts:608](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L608)

Alternative DOM shapes for this component, when the authored `@structure` body contains one or
more top-level `@variant` blocks — absent for the common case of a single, non-variant structure.

***

### summary?

```ts
summary?: string;
```

Defined in: [packages/core/src/model.ts:540](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L540)

Summary from record-header prose.

***

### todos

```ts
todos: string[];
```

Defined in: [packages/core/src/model.ts:575](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L575)

Internal to-do notes from `/* @todo … */` inline comments. Development notes,
not public API — emitters may omit them.

***

### tokenProse

```ts
tokenProse: CssDocText[];
```

Defined in: [packages/core/src/model.ts:577](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L577)

General prose from unqualified `@token` tags, separate from named consumed tokens.

***

### visibility?

```ts
visibility?: CssVisibility;
```

Defined in: [packages/core/src/model.ts:546](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L546)

Audience visibility; absent means public.
