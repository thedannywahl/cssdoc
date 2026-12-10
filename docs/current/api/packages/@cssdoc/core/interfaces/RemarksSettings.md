# Interface: RemarksSettings

Defined in: [packages/core/src/configuration.ts:197](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L197)

Configurable remark-kind policies. Null clears inherited kind definitions.

## Properties

### kinds?

```ts
kinds?: 
  | Readonly<Record<string, RemarkKindSettings | null>>
  | null;
```

Defined in: [packages/core/src/configuration.ts:199](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L199)

Built-in or custom kinds, keyed by their case-sensitive identifier.
