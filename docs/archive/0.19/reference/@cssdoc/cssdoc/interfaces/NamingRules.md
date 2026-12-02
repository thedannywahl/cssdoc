# Interface: NamingRules

Defined in: [packages/providers/src/types.ts:281](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L281)

Which class names a `naming` convention enforces. Absent members aren't checked.

## Properties

### component?

```ts
component?: NameCase;
```

Defined in: [packages/providers/src/types.ts:283](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L283)

The component base-class name (e.g. SUIT `Card` → `pascalCase`).

***

### part?

```ts
part?: NameCase;
```

Defined in: [packages/providers/src/types.ts:285](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L285)

Sub-element part class names.
