# Interface: RuleOptions

Defined in: [packages/providers/src/types.ts:117](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L117)

Optional lint behavior knobs for rule families with policy choices.

## Properties

### sealed?

```ts
sealed?: object;
```

Defined in: [packages/providers/src/types.ts:124](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L124)

Sealed-mode policy placeholder for compatibility tuning.

#### mode?

```ts
mode?: "compat" | "strict";
```

strict: flag all reset-like keywords; compat: keep legacy behavior hooks.

***

### values?

```ts
values?: object;
```

Defined in: [packages/providers/src/types.ts:119](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L119)

Value-keyword policy used by decorator checks.

#### allowInherit?

```ts
allowInherit?: boolean;
```

Whether `inherit` is allowed where reset-like keywords are otherwise disallowed.
