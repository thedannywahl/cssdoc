# Interface: PropertyAssignment

Defined in: [packages/index/src/index.ts:119](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L119)

A custom-property assignment: `--name: value`.

## Properties

### loc?

```ts
loc?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:125](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L125)

Source range of the declaration, when known.

***

### name

```ts
name: string;
```

Defined in: [packages/index/src/index.ts:121](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L121)

Assigned custom-property name, including `--`.

***

### value

```ts
value: string;
```

Defined in: [packages/index/src/index.ts:123](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L123)

Authored declaration value.
