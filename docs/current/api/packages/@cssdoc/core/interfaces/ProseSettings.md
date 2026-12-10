# Interface: ProseSettings

Defined in: [packages/core/src/configuration.ts:176](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L176)

Global and scoped prose-mode overrides. Null clears an inherited setting.

## Properties

### mode?

```ts
mode?: ProseMode | null;
```

Defined in: [packages/core/src/configuration.ts:178](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L178)

The default prose mode.

***

### remarkKinds?

```ts
remarkKinds?: 
  | Readonly<Record<string, ProseMode | null>>
  | null;
```

Defined in: [packages/core/src/configuration.ts:182](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L182)

Per-kind modes for `@remarks`.

***

### tags?

```ts
tags?: 
  | Readonly<Record<string, ProseMode | null>>
  | null;
```

Defined in: [packages/core/src/configuration.ts:180](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L180)

Per-tag modes, keyed by tag name with or without `@`.
