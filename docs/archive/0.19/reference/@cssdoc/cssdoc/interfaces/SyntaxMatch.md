# Interface: SyntaxMatch

Defined in: [packages/providers/src/syntax.ts:38](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/syntax.ts#L38)

The result of matching a value against a syntax.

## Properties

### ok

```ts
ok: boolean;
```

Defined in: [packages/providers/src/syntax.ts:40](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/syntax.ts#L40)

Whether the value conforms. True when skipped — we don't flag what we can't check.

***

### skipped

```ts
skipped: boolean;
```

Defined in: [packages/providers/src/syntax.ts:42](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/syntax.ts#L42)

True when the value couldn't be checked statically (universal `*`, `var()`/`env()`, CSS-wide keyword).
