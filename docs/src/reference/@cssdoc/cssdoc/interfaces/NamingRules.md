# Interface: NamingRules

Defined in: [packages/providers/src/types.ts:299](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L299)

Which class names a `naming` convention enforces. Absent members aren't checked.

## Properties

### component?

```ts
component?: NameCase;
```

Defined in: [packages/providers/src/types.ts:301](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L301)

The component base-class name (e.g. SUIT `Card` → `pascalCase`).

***

### part?

```ts
part?: NameCase;
```

Defined in: [packages/providers/src/types.ts:303](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L303)

Sub-element part class names.
