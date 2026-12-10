# Interface: NamingRules

Defined in: [packages/providers/src/types.ts:343](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L343)

Which class names a `naming` convention enforces. Absent members aren't checked.

## Properties

### component?

```ts
component?: NameCase;
```

Defined in: [packages/providers/src/types.ts:345](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L345)

The component base-class name (e.g. SUIT `Card` → `pascalCase`).

***

### part?

```ts
part?: NameCase;
```

Defined in: [packages/providers/src/types.ts:347](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L347)

Sub-element part class names.
