# Interface: RuleOptions

Defined in: [packages/providers/src/types.ts:116](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L116)

Optional lint behavior knobs for rule families with policy choices.

## Properties

### sealed?

```ts
sealed?: object;
```

Defined in: [packages/providers/src/types.ts:123](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L123)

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

Defined in: [packages/providers/src/types.ts:118](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L118)

Value-keyword policy used by decorator checks.

#### allowInherit?

```ts
allowInherit?: boolean;
```

Whether `inherit` is allowed where reset-like keywords are otherwise disallowed.
