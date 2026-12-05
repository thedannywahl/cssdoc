# Interface: ParsedDoc

Defined in: [packages/core/src/grammar.ts:174](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L174)

The structured content extracted from one doc-comment block.

## Properties

### accessibility?

```ts
accessibility?: string;
```

Defined in: [packages/core/src/grammar.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L199)

`@a11y`/`@accessibility` — accessibility guidance.

***

### animations

```ts
animations: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:245](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L245)

`@keyframes`/`@animation` descriptions, keyed by animation name.

***

### annotations

```ts
annotations: Map<number, string>;
```

Defined in: [packages/core/src/grammar.ts:268](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L268)

Parsed `@annotations` legend rows, keyed by numeric reference index.

***

### className?

```ts
className?: string;
```

Defined in: [packages/core/src/grammar.ts:180](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L180)

`@selector` / `@class` — an explicit base CSS selector (any valid simple selector; otherwise inferred from the CSS).

***

### compat

```ts
compat: string[];
```

Defined in: [packages/core/src/grammar.ts:274](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L274)

`@compat` browser-support / feature-compatibility notes.

***

### component?

```ts
component?: string;
```

Defined in: [packages/core/src/grammar.ts:176](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L176)

A record-opening tag's canonical name. Marks a record boundary.

***

### conditions

```ts
conditions: DocCondition[];
```

Defined in: [packages/core/src/grammar.ts:249](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L249)

`@container`/`@supports`/`@media`/`@responsive` authored conditions.

***

### cssParts

```ts
cssParts: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L222)

`@csspart` descriptions (shadow-DOM `::part()`), keyed by the bare part name (e.g. `header`).

***

### cssProperties

```ts
cssProperties: DocCssProperty[];
```

Defined in: [packages/core/src/grammar.ts:235](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L235)

`@cssproperty` declarations.

***

### cssStates

```ts
cssStates: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:237](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L237)

`@cssstate` descriptions, keyed by state name.

***

### customBlocks

```ts
customBlocks: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar.ts:286](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L286)

Content of registered custom (block) tags, keyed by tag name without its `@`.

***

### decorators

```ts
decorators: DocDecorators;
```

Defined in: [packages/core/src/grammar.ts:272](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L272)

Record-level object-model decorators.

***

### demo?

```ts
demo?: string;
```

Defined in: [packages/core/src/grammar.ts:262](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L262)

`@demo <spec>`.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar.ts:260](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L260)

The `<replacement>` argument from a `@deprecated` tag.

***

### elements

```ts
elements: Map<string, string[]>;
```

Defined in: [packages/core/src/grammar.ts:241](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L241)

Raw `@element` declarations keyed by profile (`""` for default), in author order.

***

### exampleLabels?

```ts
exampleLabels?: Record<number, readonly string[]>;
```

Defined in: [packages/core/src/grammar.ts:252](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L252)

***

### examples

```ts
examples: string[];
```

Defined in: [packages/core/src/grammar.ts:251](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L251)

`@example` blocks.

***

### fullSelector?

```ts
fullSelector?: string;
```

Defined in: [packages/core/src/grammar.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L187)

The full, untruncated `@selector` text as authored, before [className](#classname) truncates it to its
leading token (e.g. `.pfx-list > li` stays whole here even though `className` becomes `.pfx-list`).
Lets callers detect when an authored `@selector` names a descendant compound rather than a plain
base selector, without changing what `className` resolves to elsewhere.

***

### functions

```ts
functions: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:243](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L243)

`@function` descriptions, keyed by function name (e.g. `--negate`).

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar.ts:284](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L284)

Set by a record-level `@global` tag — modifiers of this record apply to any other component/layout/rule/declaration.

***

### group?

```ts
group?: string;
```

Defined in: [packages/core/src/grammar.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L197)

`@group`/`@category` — a documentation group.

***

### kind?

```ts
kind?: CssRecordKind;
```

Defined in: [packages/core/src/grammar.ts:178](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L178)

The record kind chosen by the opening tag (`@rule` is a compatibility alias for `@component`).

***

### layers

```ts
layers: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:247](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L247)

`@layer` descriptions, keyed by layer name.

***

### memberEntries

```ts
memberEntries: object[];
```

Defined in: [packages/core/src/grammar.ts:282](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L282)

Repeatable `@member <name> [private]` declarations on the parent record.

#### name

```ts
name: string;
```

#### private

```ts
private: boolean;
```

***

### memberOf?

```ts
memberOf?: object;
```

Defined in: [packages/core/src/grammar.ts:278](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L278)

`@memberOf <component> [private]`, when authored.

#### component

```ts
component: string;
```

#### private

```ts
private: boolean;
```

***

### members?

```ts
members?: string[];
```

Defined in: [packages/core/src/grammar.ts:280](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L280)

`@members <name>, <name>, …` — the inverse direction, when authored.

***

### modifiers

```ts
modifiers: Map<string, DocModifier>;
```

Defined in: [packages/core/src/grammar.ts:205](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L205)

`@modifier` prose, keyed by the derived modifier name (e.g. `-color-secondary`, `data-variant="ghost"`).

***

### modifierSelectors

```ts
modifierSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:210](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L210)

The original CSS selector for each `@modifier`, keyed by the derived name.
Set only for non-class modifiers (attribute, ID, `:host`). Class modifiers omit the entry.

***

### parts

```ts
parts: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:212](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L212)

`@part` descriptions, keyed by the derived part name (e.g. `item`, `data-layout`).

***

### partSelectors

```ts
partSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:218](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L218)

The original CSS selector for each `@part`, keyed by the derived name.
Set only for non-class parts (attribute, ID, `:host`). Class parts omit the entry;
callers reconstruct the selector as `.${name}` when absent.

***

### privateRemarks?

```ts
privateRemarks?: string;
```

Defined in: [packages/core/src/grammar.ts:193](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L193)

`@privateRemarks` — internal-only prose.

***

### pseudoElements

```ts
pseudoElements: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:224](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L224)

`@pseudo` descriptions (native pseudo-elements), keyed by the bare name (e.g. `before`).

***

### refs

```ts
refs: number[];
```

Defined in: [packages/core/src/grammar.ts:270](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L270)

Parsed `@ref` values in author order.

***

### related

```ts
related: CssRelated[];
```

Defined in: [packages/core/src/grammar.ts:276](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L276)

`@related` component cross-references.

***

### releaseStage?

```ts
releaseStage?: CssReleaseStage;
```

Defined in: [packages/core/src/grammar.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L201)

Release maturity from `@stage` or a legacy maturity flag tag.

***

### remarks?

```ts
remarks?: string;
```

Defined in: [packages/core/src/grammar.ts:191](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L191)

`@remarks` — extended prose.

***

### see

```ts
see: string[];
```

Defined in: [packages/core/src/grammar.ts:264](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L264)

`@see <ref>` entries.

***

### since?

```ts
since?: string;
```

Defined in: [packages/core/src/grammar.ts:195](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L195)

`@since` — version introduced.

***

### slots

```ts
slots: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:239](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L239)

`@slot` descriptions, keyed by slot name (empty string for the default slot).

***

### structure?

```ts
structure?: StructureNode[];
```

Defined in: [packages/core/src/grammar.ts:254](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L254)

`@structure` — the nested-CSS body, parsed into a selector tree by [parseStructure](../functions/parseStructure.md).

***

### structureDescription?

```ts
structureDescription?: string;
```

Defined in: [packages/core/src/grammar.ts:258](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L258)

An optional prose description leading the `@structure` body.

***

### structureVariants?

```ts
structureVariants?: StructureVariant[];
```

Defined in: [packages/core/src/grammar.ts:256](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L256)

Alternative DOM shapes from top-level `@variant` blocks in `@structure`, when authored.

***

### summary?

```ts
summary?: string;
```

Defined in: [packages/core/src/grammar.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L189)

`@summary` — one-line intro.

***

### todos

```ts
todos: string[];
```

Defined in: [packages/core/src/grammar.ts:233](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L233)

`@todo` notes (internal development notes).

***

### tokens

```ts
tokens: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:220](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L220)

`@tokens` descriptions, keyed by custom-property name (e.g. `--color-primary`).

***

### usage?

```ts
usage?: string;
```

Defined in: [packages/core/src/grammar.ts:266](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L266)

`@usage` prose — how to include the stylesheet / use the component.

***

### visibility?

```ts
visibility?: CssVisibility;
```

Defined in: [packages/core/src/grammar.ts:203](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L203)

Audience visibility from `@visibility` or a legacy visibility flag tag.

***

### wrappers

```ts
wrappers: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:226](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L226)

`@wrapper` descriptions, keyed by the derived selector name (e.g. `badge-wrapper`, `data-slot`).

***

### wrapperSelectors

```ts
wrapperSelectors: Map<string, string>;
```

Defined in: [packages/core/src/grammar.ts:231](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L231)

The original CSS selector for each `@wrapper`, keyed by the derived name.
Set only for non-class wrappers (attribute, ID, `:host`). Class wrappers omit the entry.
