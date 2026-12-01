# Interface: NamingRules

Defined in: [packages/providers/src/types.ts:280](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L280)

Which class names a `naming` convention enforces. Absent members aren't checked.

## Properties

### component?

```ts
component?: NameCase;
```

Defined in: [packages/providers/src/types.ts:282](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L282)

The component base-class name (e.g. SUIT `Card` → `pascalCase`).

***

### part?

```ts
part?: NameCase;
```

Defined in: [packages/providers/src/types.ts:284](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L284)

Sub-element part class names.
