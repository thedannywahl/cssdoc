# Interface: PropertyAssignment

Defined in: [packages/index/src/model-types.ts:142](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L142)

A custom-property assignment: `--name: value`.

## Properties

### loc?

```ts
loc?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:148](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L148)

Source range of the declaration, when known.

***

### name

```ts
name: string;
```

Defined in: [packages/index/src/model-types.ts:144](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L144)

Assigned custom-property name, including `--`.

***

### value

```ts
value: string;
```

Defined in: [packages/index/src/model-types.ts:146](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L146)

Authored declaration value.
