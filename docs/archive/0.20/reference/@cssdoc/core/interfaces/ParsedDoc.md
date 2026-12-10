# Interface: ParsedDoc

Defined in: [packages/core/src/grammar.ts:193](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L193)

The structured content extracted from one doc-comment block.

## Properties

### accessibility?

```ts
accessibility?: string;
```

Defined in: [packages/core/src/grammar.ts:218](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L218)

`@a11y`/`@accessibility` — accessibility guidance.

***

### animations

```ts
animations: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:264](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L264)

`@keyframes`/`@animation` descriptions, keyed by animation name.

***

### annotations

```ts
annotations: Map<number, string>;
```

Defined in: [packages/core/src/grammar.ts:288](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L288)

Parsed `@annotations` legend rows, keyed by numeric reference index.

***

### className?

```ts
className?: string;
```

Defined in: [packages/core/src/grammar.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L199)

`@selector` — an explicit base CSS selector (any valid simple selector; otherwise inferred from the CSS).

***

### compat

```ts
compat: string[];
```

Defined in: [packages/core/src/grammar.ts:294](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L294)

`@compat` browser-support / feature-compatibility notes.

***

### component?

```ts
component?: string;
```

Defined in: [packages/core/src/grammar.ts:195](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L195)

A record-opening tag's canonical name. Marks a record boundary.

***

### conditions

```ts
conditions: DocCondition[];
```

Defined in: [packages/core/src/grammar.ts:268](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L268)

`@container`/`@supports`/`@media`/`@responsive` authored conditions.

***

### cssParts

```ts
cssParts: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:241](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L241)

`@csspart` descriptions (shadow-DOM `::part()`), keyed by the bare part name (e.g. `header`).

***

### cssProperties

```ts
cssProperties: DocCssProperty[];
```

Defined in: [packages/core/src/grammar.ts:254](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L254)

`@cssproperty` declarations.

***

### cssStates

```ts
cssStates: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:256](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L256)

`@cssstate` descriptions, keyed by state name.

***

### customBlocks

```ts
customBlocks: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar.ts:316](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L316)

Content of registered custom (block) tags, keyed by tag name without its `@`.

***

### decorators

```ts
decorators: DocDecorators;
```

Defined in: [packages/core/src/grammar.ts:292](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L292)

Record-level object-model decorators.

***

### demo?

```ts
demo?: string;
```

Defined in: [packages/core/src/grammar.ts:282](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L282)

`@demo <spec>`.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar.ts:280](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L280)

The `<replacement>` argument from a `@deprecated` tag.

***

### elements

```ts
elements: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar.ts:260](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L260)

Raw `@element` declarations keyed by profile (`""` for default), in author order.

***

### exampleLabels?

```ts
exampleLabels?: Record<number, readonly string[]>;
```

Defined in: [packages/core/src/grammar.ts:272](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L272)

Example labels keyed by zero-based index into [examples](#examples).

***

### examples

```ts
examples: string[];
```

Defined in: [packages/core/src/grammar.ts:270](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L270)

`@example` blocks.

***

### fullSelector?

```ts
fullSelector?: string;
```

Defined in: [packages/core/src/grammar.ts:206](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L206)

The full, untruncated `@selector` text as authored, before [className](#classname) truncates it to its
leading token (e.g. `.pfx-list > li` stays whole here even though `className` becomes `.pfx-list`).
Lets callers detect when an authored `@selector` names a descendant compound rather than a plain
base selector, without changing what `className` resolves to elsewhere.

***

### functions

```ts
functions: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:262](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L262)

`@function` descriptions, keyed by function name (e.g. `--negate`).

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar.ts:314](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L314)

Set by a record-level `@global` tag — modifiers of this record apply to other records.

***

### group?

```ts
group?: string;
```

Defined in: [packages/core/src/grammar.ts:216](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L216)

`@group`/`@category` — a documentation group.

***

### kind?

```ts
kind?: CssRecordKind;
```

Defined in: [packages/core/src/grammar.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L197)

The record kind chosen by the opening tag.

***

### layers

```ts
layers: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:266](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L266)

`@layer` descriptions, keyed by layer name.

***

### memberEntries

```ts
memberEntries: object[];
```

Defined in: [packages/core/src/grammar.ts:307](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L307)

Repeatable `@member <name> [private]` declarations on the parent record.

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

Defined in: [packages/core/src/grammar.ts:298](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L298)

`@memberOf <component> [private]`, when authored.

#### component

```ts
component: string;
```

Name of the containing record.

#### private

```ts
private: boolean;
```

Whether the relationship is private.

***

### members?

```ts
members?: string[];
```

Defined in: [packages/core/src/grammar.ts:305](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L305)

`@members <name>, <name>, …` — the inverse direction, when authored.

***

### modifiers

```ts
modifiers: Map<string, DocModifier>;
```

Defined in: [packages/core/src/grammar.ts:224](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L224)

`@modifier` prose, keyed by the derived modifier name (e.g. `-color-secondary`, `data-variant="ghost"`).

***

### modifierSelectors

```ts
modifierSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:229](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L229)

The original CSS selector for each `@modifier`, keyed by the derived name.
Set only for non-class modifiers (attribute, ID, `:host`). Class modifiers omit the entry.

***

### parts

```ts
parts: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:231](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L231)

`@part` descriptions, keyed by the derived part name (e.g. `item`, `data-layout`).

***

### partSelectors

```ts
partSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:237](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L237)

The original CSS selector for each `@part`, keyed by the derived name.
Set only for non-class parts (attribute, ID, `:host`). Class parts omit the entry;
callers reconstruct the selector as `.${name}` when absent.

***

### privateRemarks?

```ts
privateRemarks?: string;
```

Defined in: [packages/core/src/grammar.ts:212](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L212)

`@privateRemarks` — internal-only prose.

***

### pseudoElements

```ts
pseudoElements: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:243](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L243)

`@pseudo` descriptions (native pseudo-elements), keyed by the bare name (e.g. `before`).

***

### refs

```ts
refs: number[];
```

Defined in: [packages/core/src/grammar.ts:290](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L290)

Parsed `@ref` values in author order.

***

### related

```ts
related: CssRelated[];
```

Defined in: [packages/core/src/grammar.ts:296](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L296)

`@related` component cross-references.

***

### releaseStage?

```ts
releaseStage?: CssReleaseStage;
```

Defined in: [packages/core/src/grammar.ts:220](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L220)

Release maturity from `@stage`.

***

### remarks?

```ts
remarks?: string;
```

Defined in: [packages/core/src/grammar.ts:210](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L210)

`@remarks` — extended prose.

***

### see

```ts
see: string[];
```

Defined in: [packages/core/src/grammar.ts:284](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L284)

`@see <ref>` entries.

***

### since?

```ts
since?: string;
```

Defined in: [packages/core/src/grammar.ts:214](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L214)

`@since` — version introduced.

***

### slots

```ts
slots: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:258](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L258)

`@slot` descriptions, keyed by slot name (empty string for the default slot).

***

### structure?

```ts
structure?: StructureNode[];
```

Defined in: [packages/core/src/grammar.ts:274](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L274)

`@structure` — the nested-CSS body, parsed into a selector tree by [parseStructure](../functions/parseStructure.md).

***

### structureDescription?

```ts
structureDescription?: string;
```

Defined in: [packages/core/src/grammar.ts:278](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L278)

An optional prose description leading the `@structure` body.

***

### structureVariants?

```ts
structureVariants?: StructureVariant[];
```

Defined in: [packages/core/src/grammar.ts:276](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L276)

Alternative DOM shapes from top-level `@variant` blocks in `@structure`, when authored.

***

### summary?

```ts
summary?: string;
```

Defined in: [packages/core/src/grammar.ts:208](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L208)

`@summary` — one-line intro.

***

### todos

```ts
todos: string[];
```

Defined in: [packages/core/src/grammar.ts:252](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L252)

`@todo` notes (internal development notes).

***

### tokens

```ts
tokens: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:239](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L239)

`@tokens` descriptions, keyed by custom-property name (e.g. `--color-primary`).

***

### usage?

```ts
usage?: string;
```

Defined in: [packages/core/src/grammar.ts:286](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L286)

`@usage` prose — how to include the stylesheet / use the component.

***

### visibility?

```ts
visibility?: CssVisibility;
```

Defined in: [packages/core/src/grammar.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L222)

Audience visibility from `@visibility`.

***

### wrappers

```ts
wrappers: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:245](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L245)

`@wrapper` descriptions, keyed by the derived selector name (e.g. `badge-wrapper`, `data-slot`).

***

### wrapperSelectors

```ts
wrapperSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:250](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L250)

The original CSS selector for each `@wrapper`, keyed by the derived name.
Set only for non-class wrappers (attribute, ID, `:host`). Class wrappers omit the entry.
