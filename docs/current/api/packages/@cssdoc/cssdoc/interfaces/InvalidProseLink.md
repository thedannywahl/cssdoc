# Interface: InvalidProseLink

Defined in: [packages/index/src/prose-projection.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L60)

A link whose authored syntax could not be represented as a structured target.

## Extended by

- [`EntryLinkDiagnostic`](EntryLinkDiagnostic.md)

## Properties

### end

```ts
end: number;
```

Defined in: [packages/index/src/prose-projection.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L64)

Exclusive offset of the invalid inline tag.

***

### error

```ts
error: string;
```

Defined in: [packages/index/src/prose-projection.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L66)

Syntax or target error suitable for a diagnostic.

***

### start

```ts
start: number;
```

Defined in: [packages/index/src/prose-projection.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L62)

Inclusive offset of the invalid inline tag.
