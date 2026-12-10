# Type Alias: NamedMemberOccurrence

```ts
type NamedMemberOccurrence = { [K in keyof NamedMemberByKind]: { kind: K; member: NamedMemberByKind[K]; span?: SourceSpan } }[keyof NamedMemberByKind];
```

Defined in: [packages/index/src/reference-types.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L35)

One occurrence of a named surface, before model deduplication.
