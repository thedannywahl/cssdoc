# Interface: TextEdit

Defined in: [packages/providers/src/types.ts:17](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L17)

A source edit a host can apply to repair a diagnostic.

## Properties

### span

```ts
span: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:19](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L19)

The range to replace; use a zero-length span for insertion.

***

### text

```ts
text: string;
```

Defined in: [packages/providers/src/types.ts:21](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L21)

Replacement text for the range.
