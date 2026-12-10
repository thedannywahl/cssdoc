# Type Alias: CssDocSyntaxKind

```ts
type CssDocSyntaxKind = "record" | "block" | "modifier" | "inline";
```

Defined in: [packages/core/src/configuration.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L36)

The syntactic kind of a tag, mirroring TSDoc's Block/Modifier/Inline split, plus cssdoc's own
`record` kind for the tags that open a documentation record (`@component`, `@utility`, …).
