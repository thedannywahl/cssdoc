# Interface: DocumentationInheritanceSettings

Defined in: [packages/core/src/configuration.ts:206](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L206)

Record-level documentation inheritance policies.

## Properties

### fields?

```ts
fields?: Readonly<Record<string, InheritancePolicy | null>>;
```

Defined in: [packages/core/src/configuration.ts:208](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L208)

Per-field policies, keyed by model field name.

***

### remarkKinds?

```ts
remarkKinds?: Readonly<Record<string, "append" | "prepend" | "local-if-present" | "local-only" | null>>;
```

Defined in: [packages/core/src/configuration.ts:210](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L210)

Per-remark-kind repeat policies.
