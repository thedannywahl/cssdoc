# Interface: InheritanceConfig

Defined in: [packages/config/src/config/types.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L32)

Explicit prose inheritance policies; absent keys use the 1.0 field-specific defaults.

## Properties

### fields

```ts
fields: Readonly<Record<string, InheritancePolicy>>;
```

Defined in: [packages/config/src/config/types.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L34)

Inheritance policies keyed by model field; missing keys use the field-specific built-in default.

***

### remarkKinds

```ts
remarkKinds: Readonly<Record<string, Exclude<InheritancePolicy, "fill">>>;
```

Defined in: [packages/config/src/config/types.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L36)

Repeatable policies keyed by remark kind, independent of the prose field policy; fill is not accepted.
