# Interface: PropertyUsage

Defined in: [packages/index/src/index.ts:109](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L109)

A `var(--name)` custom-property reference.

## Properties

### fallback?

```ts
fallback?: string;
```

Defined in: [packages/index/src/index.ts:113](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L113)

The fallback in `var(--name, fallback)`, when present.

***

### loc?

```ts
loc?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:115](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L115)

Source range of the reference, when known.

***

### name

```ts
name: string;
```

Defined in: [packages/index/src/index.ts:111](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L111)

Referenced custom-property name, including `--`.
