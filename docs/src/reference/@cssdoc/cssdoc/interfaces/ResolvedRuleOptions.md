# Interface: ResolvedRuleOptions

Defined in: [packages/providers/src/types.ts:132](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L132)

Resolved rule options with defaults applied.

## Properties

### sealed

```ts
sealed: object;
```

Defined in: [packages/providers/src/types.ts:139](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L139)

Resolved sealed-rule policy.

#### mode

```ts
mode: "compat" | "strict";
```

The selected sealed-rule mode.

***

### values

```ts
values: object;
```

Defined in: [packages/providers/src/types.ts:134](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L134)

Resolved reset-value policy.

#### allowInherit

```ts
allowInherit: boolean;
```

Whether `inherit` is allowed.
