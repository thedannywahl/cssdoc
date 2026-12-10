# Interface: SyntaxMatch

Defined in: [packages/providers/src/syntax.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/syntax.ts#L76)

The result of matching a value against a syntax.

## Properties

### ok

```ts
ok: boolean;
```

Defined in: [packages/providers/src/syntax.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/syntax.ts#L78)

Whether the value conforms. True when skipped — we don't flag what we can't check.

***

### skipped

```ts
skipped: boolean;
```

Defined in: [packages/providers/src/syntax.ts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/syntax.ts#L83)

True when the value couldn't be checked statically: universal `*`, a substitution function, a
CSS-wide keyword, or a mismatch involving an unknown, vendor-prefixed, or placeholder function.
