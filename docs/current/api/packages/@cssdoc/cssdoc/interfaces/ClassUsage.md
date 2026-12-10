# Interface: ClassUsage

Defined in: [packages/index/src/model-types.ts:118](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L118)

A member usage on one element: the classes on the element, the specific `token` under inspection,
and the resolved `base` component class (when one of the tokens names a documented component).
`token` is normally a class token, but for attribute conventions (CUBE) it may be an attribute
expression like `data-variant="ghost"`. Producers for HTML, JSX, and CSS selectors all emit this
shape.

## Properties

### base?

```ts
base?: string;
```

Defined in: [packages/index/src/model-types.ts:120](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L120)

The base component class among the tokens, if any (e.g. `.button` → `button`).

***

### elementName?

```ts
elementName?: string;
```

Defined in: [packages/index/src/model-types.ts:126](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L126)

The host element tag name for this usage site (lowercase), when known.

***

### loc?

```ts
loc?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:128](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L128)

Where the token sits in the host document.

***

### token

```ts
token: string;
```

Defined in: [packages/index/src/model-types.ts:124](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L124)

The specific token/expression this usage is about (a modifier candidate).

***

### tokens

```ts
tokens: string[];
```

Defined in: [packages/index/src/model-types.ts:122](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L122)

Every class token on the element.
