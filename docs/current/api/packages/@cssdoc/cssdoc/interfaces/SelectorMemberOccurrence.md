# Interface: SelectorMemberOccurrence

Defined in: [packages/index/src/reference-types.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L47)

A selector-backed surface before model deduplication or documentation aliasing.

## Properties

### kind

```ts
kind: "modifier" | "state" | "part" | "wrapper" | "pseudo-element";
```

Defined in: [packages/index/src/reference-types.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L49)

Typed surface represented by this occurrence.

***

### selector

```ts
selector: string;
```

Defined in: [packages/index/src/reference-types.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L51)

Original CSS selector identifying the surface.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/reference-types.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L53)

Source range of the occurrence, when available.
