# Interface: PropertyUsage

Defined in: [packages/index/src/model-types.ts:132](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L132)

A `var(--name)` custom-property reference.

## Properties

### fallback?

```ts
fallback?: string;
```

Defined in: [packages/index/src/model-types.ts:136](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L136)

The fallback in `var(--name, fallback)`, when present.

***

### loc?

```ts
loc?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L138)

Source range of the reference, when known.

***

### name

```ts
name: string;
```

Defined in: [packages/index/src/model-types.ts:134](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L134)

Referenced custom-property name, including `--`.
