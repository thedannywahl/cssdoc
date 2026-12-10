# Interface: CssElementConstraints

Defined in: [packages/core/src/model.ts:322](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L322)

Resolved `@element` constraints: the default profile plus optional named profiles.

## Properties

### declarations?

```ts
declarations?: CssElementDeclaration[];
```

Defined in: [packages/core/src/model.ts:328](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L328)

Authored declarations in source order.

***

### default

```ts
default: CssElementProfile;
```

Defined in: [packages/core/src/model.ts:324](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L324)

The unnamed/default `@element` profile for this record.

***

### profiles

```ts
profiles: Record<string, CssElementProfile>;
```

Defined in: [packages/core/src/model.ts:326](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L326)

Named `@element ... {@profile name}` profiles.
