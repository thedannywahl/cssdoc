# Interface: RuleOptionsConfig

Defined in: [packages/config/src/CssDocConfigFile.ts:81](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L81)

Policy options for rule behavior families (`ruleOptions` in cssdoc.json).

## Properties

### sealed?

```ts
sealed?: object;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:88](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L88)

Sealed-rule behavior.

#### mode?

```ts
mode?: "compat" | "strict";
```

Sealed-rule policy; defaults to `strict`.

***

### values?

```ts
values?: object;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:83](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L83)

Policy for reset-like values in decorator checks.

#### allowInherit?

```ts
allowInherit?: boolean;
```

Allow `inherit` where reset-like values are otherwise disallowed; defaults to `false`.
