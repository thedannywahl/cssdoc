# Interface: CssDocPropertyName

Defined in: [packages/core/src/property-name.ts:4](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/property-name.ts#L4)

A valid CSS custom-property spelling and its canonical form.

## Properties

### authoredName

```ts
authoredName: string;
```

Defined in: [packages/core/src/property-name.ts:6](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/property-name.ts#L6)

The authored spelling, including any optional leading `--` and escapes.

***

### canonicalName

```ts
canonicalName: string;
```

Defined in: [packages/core/src/property-name.ts:8](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/property-name.ts#L8)

The decoded canonical custom-property name, always prefixed with `--`.

***

### prefixed

```ts
prefixed: boolean;
```

Defined in: [packages/core/src/property-name.ts:10](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/property-name.ts#L10)

Whether the authored spelling included the leading `--`.
