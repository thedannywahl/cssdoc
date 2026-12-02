# Interface: TextEdit

Defined in: [packages/providers/src/types.ts:16](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L16)

A source edit a host can apply to repair a diagnostic.

## Properties

### span

```ts
span: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:18](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L18)

The range to replace; use a zero-length span for insertion.

***

### text

```ts
text: string;
```

Defined in: [packages/providers/src/types.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L20)

Replacement text for the range.
