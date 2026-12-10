# Interface: RuleOptionsConfig

Defined in: [packages/config/src/config/types.ts:140](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L140)

Policy options for rule behavior families (`ruleOptions` in cssdoc.json).

## Properties

### propertyNameForm?

```ts
propertyNameForm?: "bare" | "prefixed" | "either";
```

Defined in: [packages/config/src/config/types.ts:154](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L154)

Accepted authored spelling for CSS custom-property subjects.

***

### propertyNamespaces?

```ts
propertyNamespaces?: readonly string[];
```

Defined in: [packages/config/src/config/types.ts:156](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L156)

Required namespaces for documented custom-property names.

***

### sealed?

```ts
sealed?: object;
```

Defined in: [packages/config/src/config/types.ts:147](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L147)

Sealed-rule behavior.

#### mode?

```ts
mode?: "compat" | "strict";
```

Sealed-rule policy; defaults to `strict`.

***

### sinceFormat?

```ts
sinceFormat?: SinceFormat;
```

Defined in: [packages/config/src/config/types.ts:160](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L160)

Accepted format for `@since` values.

***

### structureIgnore?

```ts
structureIgnore?: readonly string[];
```

Defined in: [packages/config/src/config/types.ts:158](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L158)

External class names exempt from structure selector checks.

***

### tagOrder?

```ts
tagOrder?: readonly string[];
```

Defined in: [packages/config/src/config/types.ts:152](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L152)

Ordered tag occurrences checked by `tag-order`; omitted entries impose no constraint.

***

### values?

```ts
values?: object;
```

Defined in: [packages/config/src/config/types.ts:142](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L142)

Policy for reset-like values in decorator checks.

#### allowInherit?

```ts
allowInherit?: boolean;
```

Allow `inherit` where reset-like values are otherwise disallowed; defaults to `false`.
