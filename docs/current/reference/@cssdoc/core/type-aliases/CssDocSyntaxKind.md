# Type Alias: CssDocSyntaxKind

```ts
type CssDocSyntaxKind = "record" | "block" | "modifier" | "inline";
```

Defined in: [packages/core/src/configuration.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L31)

The syntactic kind of a tag, mirroring TSDoc's Block/Modifier/Inline split, plus cssdoc's own
`record` kind for the tags that open a documentation record (`@component`, `@utility`, …).
