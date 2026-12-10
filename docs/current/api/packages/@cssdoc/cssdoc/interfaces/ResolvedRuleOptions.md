# Interface: ResolvedRuleOptions

Defined in: [packages/providers/src/types.ts:92](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L92)

Resolved rule options with defaults applied.

## Properties

### membership

```ts
membership: object;
```

Defined in: [packages/providers/src/types.ts:112](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L112)

Resolved membership relationship policies.

#### conflicts

```ts
conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

#### reciprocity

```ts
reciprocity: "infer" | "require";
```

***

### propertyNameForm

```ts
propertyNameForm: "bare" | "prefixed" | "either";
```

Defined in: [packages/providers/src/types.ts:106](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L106)

Accepted custom-property subject spelling.

***

### propertyNamespaces

```ts
propertyNamespaces: readonly string[];
```

Defined in: [packages/providers/src/types.ts:108](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L108)

Required documented-property namespaces.

***

### sealed

```ts
sealed: object;
```

Defined in: [packages/providers/src/types.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L99)

Resolved sealed-rule policy.

#### mode

```ts
mode: "compat" | "strict";
```

The selected sealed-rule mode.

***

### sinceFormat

```ts
sinceFormat: SinceFormat;
```

Defined in: [packages/providers/src/types.ts:110](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L110)

Accepted `@since` format.

***

### tagOrder

```ts
tagOrder: readonly string[];
```

Defined in: [packages/providers/src/types.ts:104](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L104)

Ordered tag occurrences; an empty list selects no entries.

***

### values

```ts
values: object;
```

Defined in: [packages/providers/src/types.ts:94](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L94)

Resolved reset-value policy.

#### allowInherit

```ts
allowInherit: boolean;
```

Whether `inherit` is allowed.
