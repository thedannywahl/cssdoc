# Class: CssDocLanguageService

Defined in: [servers/language-server/src/service.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L119)

Editor service over shared providers. Pair openDocument/closeDocument to release live caches.

## Constructors

### Constructor

```ts
new CssDocLanguageService(index, severities?): CssDocLanguageService;
```

Defined in: [servers/language-server/src/service.ts:147](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L147)

Initialize the current index and severity policy; project scope discovery belongs to the host.

#### Parameters

##### index

[`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)

##### severities?

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

#### Returns

`CssDocLanguageService`

## Methods

### closeDocument()

```ts
closeDocument(path): void;
```

Defined in: [servers/language-server/src/service.ts:158](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L158)

Releases a closed document's index.

#### Parameters

##### path

`string`

#### Returns

`void`

***

### codeActions()

```ts
codeActions(diagnostics, path?): LspCodeAction[];
```

Defined in: [servers/language-server/src/service.ts:721](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L721)

Quick fixes for the given diagnostics (replace a deprecated modifier with its canonical).

#### Parameters

##### diagnostics

[`LspDiagnostic`](../interfaces/LspDiagnostic.md)[]

##### path?

`string`

#### Returns

[`LspCodeAction`](../interfaces/LspCodeAction.md)[]

***

### completions()

```ts
completions(
   text, 
   position, 
   path?, 
   languageId?
): LspCompletion[];
```

Defined in: [servers/language-server/src/service.ts:291](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L291)

Completions at a position: cssdoc `@tags` inside a doc comment (while authoring a stylesheet),
`var(--…)` custom properties, or classes/modifiers in a `class`/`className` attribute.

#### Parameters

##### text

`string`

##### position

[`LspPosition`](../interfaces/LspPosition.md)

##### path?

`string`

##### languageId?

`string`

#### Returns

[`LspCompletion`](../interfaces/LspCompletion.md)[]

***

### definition()

```ts
definition(
   text, 
   position, 
   path?, 
   languageId?
): LspLocation | undefined;
```

Defined in: [servers/language-server/src/service.ts:634](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L634)

Definition at a position — the CSS rule for the thing under the cursor. Mirrors [hover](#hover): it
jumps from a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte `class:name`) to the
rule, and from a selector/property authored in a stylesheet or embedded CSS to its own rule.

#### Parameters

##### text

`string`

##### position

[`LspPosition`](../interfaces/LspPosition.md)

##### path?

`string`

##### languageId?

`string`

#### Returns

[`LspLocation`](../interfaces/LspLocation.md) \| `undefined`

***

### diagnostics()

```ts
diagnostics(
   text, 
   languageId?, 
   path?
): LspDiagnostic[];
```

Defined in: [servers/language-server/src/service.ts:677](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L677)

Diagnostics for a document. For CSS the stylesheet is linted in place (doc-comment hygiene plus the
registered-property value checks); for other languages, class-attribute usage is checked against
the configured index.

#### Parameters

##### text

`string`

##### languageId?

`string`

##### path?

`string`

#### Returns

[`LspDiagnostic`](../interfaces/LspDiagnostic.md)[]

***

### hover()

```ts
hover(
   text, 
   position, 
   path?, 
   languageId?, 
   exampleFilter?
): LspHover | undefined;
```

Defined in: [servers/language-server/src/service.ts:390](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L390)

Hover at a position. Resolves to a documentation card in three places: while authoring a stylesheet
(a selector/property in a `.css` file), while authoring embedded CSS (inside a `<style>` block, a
`css` template, or a Markdown CSS code fence — resolved against the projected CSS, which shares the
source's offsets), and over a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte
`class:name`).

#### Parameters

##### text

`string`

##### position

[`LspPosition`](../interfaces/LspPosition.md)

##### path?

`string`

##### languageId?

`string`

##### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

#### Returns

[`LspHover`](../interfaces/LspHover.md) \| `undefined`

***

### inlayHints()

```ts
inlayHints(
   text, 
   path?, 
   range?, 
   languageId?
): LspInlayHint[];
```

Defined in: [servers/language-server/src/service.ts:753](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L753)

Inlay hints for custom property metadata inline in CSS rules.
Shows property syntax, default values, and other metadata.

#### Parameters

##### text

`string`

##### path?

`string`

##### range?

[`LspRange`](../interfaces/LspRange.md)

##### languageId?

`string`

#### Returns

`LspInlayHint`[]

***

### openDocument()

```ts
openDocument(path): void;
```

Defined in: [servers/language-server/src/service.ts:152](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L152)

Enables document-index reuse while a document is open.

#### Parameters

##### path

`string`

#### Returns

`void`

***

### semanticTokens()

```ts
semanticTokens(
   text, 
   path?, 
   languageId?
): LspSemanticToken[];
```

Defined in: [servers/language-server/src/service.ts:739](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L739)

Semantic tokens for syntax highlighting in doc comments (`@component`, `@modifier`, `@deprecated`, etc).
Returns encoded tokens in LSP format: each token is [line, startChar, length, tokenType, modifiers].

#### Parameters

##### text

`string`

##### path?

`string`

##### languageId?

`string`

#### Returns

`LspSemanticToken`[]

***

### setHoverDetail()

```ts
setHoverDetail(
   detail, 
   sections?, 
   sectionOrder?
): void;
```

Defined in: [servers/language-server/src/service.ts:189](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L189)

Set the component-hover detail level (`compact` | `full` | `custom`), section map, and order.

#### Parameters

##### detail

[`HoverDetail`](../../cssdoc/type-aliases/HoverDetail.md)

##### sections?

[`HoverSections`](../../cssdoc/type-aliases/HoverSections.md) = `{}`

##### sectionOrder?

[`HoverSectionOrder`](../../cssdoc/type-aliases/HoverSectionOrder.md)

#### Returns

`void`

***

### setHoverPresentation()

```ts
setHoverPresentation(presentation): void;
```

Defined in: [servers/language-server/src/service.ts:200](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L200)

Select the presentation used for hovers.

#### Parameters

##### presentation

[`HoverPresentation`](../../cssdoc/type-aliases/HoverPresentation.md)

#### Returns

`void`

***

### setIndex()

```ts
setIndex(index): void;
```

Defined in: [servers/language-server/src/service.ts:205](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L205)

Replace the component index (single-scope path; e.g. after the CSS files change).

#### Parameters

##### index

[`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)

#### Returns

`void`

***

### setNaming()

```ts
setNaming(naming): void;
```

Defined in: [servers/language-server/src/service.ts:215](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L215)

Set the name-case conventions (single-scope path).

#### Parameters

##### naming

[`NamingRules`](../../cssdoc/interfaces/NamingRules.md)

#### Returns

`void`

***

### setRuleSeverities()

```ts
setRuleSeverities(severities): void;
```

Defined in: [servers/language-server/src/service.ts:210](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L210)

Set the per-rule severities (single-scope path).

#### Parameters

##### severities

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md)

#### Returns

`void`

***

### setScopes()

```ts
setScopes(scopes): void;
```

Defined in: [servers/language-server/src/service.ts:220](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service.ts#L220)

Replace all config scopes (multi-config path; one per governing `cssdoc.json`).

#### Parameters

##### scopes

`ConfigScope`[]

#### Returns

`void`
