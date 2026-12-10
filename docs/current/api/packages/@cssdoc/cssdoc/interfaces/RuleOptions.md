# Interface: RuleOptions

Defined in: [packages/providers/src/types.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L54)

Optional lint behavior knobs for rule families with policy choices.

## Properties

### membership?

```ts
membership?: object;
```

Defined in: [packages/providers/src/types.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L56)

Membership relationship resolution policies.

#### conflicts?

```ts
conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

#### reciprocity?

```ts
reciprocity?: "infer" | "require";
```

***

### propertyNameForm?

```ts
propertyNameForm?: "bare" | "prefixed" | "either";
```

Defined in: [packages/providers/src/types.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L73)

Accepted authored spelling for CSS custom-property subjects.

***

### propertyNamespaces?

```ts
propertyNamespaces?: readonly string[];
```

Defined in: [packages/providers/src/types.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L75)

Required namespaces for documented custom-property names.

***

### sealed?

```ts
sealed?: object;
```

Defined in: [packages/providers/src/types.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L66)

Sealed-mode policy placeholder for compatibility tuning.

#### mode?

```ts
mode?: "compat" | "strict";
```

strict: flag all reset-like keywords; compat: keep legacy behavior hooks.

***

### sinceFormat?

```ts
sinceFormat?: SinceFormat;
```

Defined in: [packages/providers/src/types.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L79)

Accepted format for `@since` values.

***

### structureIgnore?

```ts
structureIgnore?: readonly string[];
```

Defined in: [packages/providers/src/types.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L77)

External class names exempt from structure selector checks.

***

### tagOrder?

```ts
tagOrder?: readonly string[];
```

Defined in: [packages/providers/src/types.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L71)

Ordered tag occurrences checked by `tag-order`.

***

### values?

```ts
values?: object;
```

Defined in: [packages/providers/src/types.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L61)

Value-keyword policy used by decorator checks.

#### allowInherit?

```ts
allowInherit?: boolean;
```

Whether `inherit` is allowed where reset-like keywords are otherwise disallowed.
