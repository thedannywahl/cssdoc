# Interface: LspCompletion

Defined in: [servers/language-server/src/service.ts:161](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L161)

A completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [servers/language-server/src/service.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L171)

Whether the suggested item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [servers/language-server/src/service.ts:167](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L167)

Additional completion detail, when available.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [servers/language-server/src/service.ts:169](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L169)

Documentation shown with the completion, when available.

***

### kind?

```ts
kind?: 14;
```

Defined in: [servers/language-server/src/service.ts:165](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L165)

LSP completion kind, when known.

***

### label

```ts
label: string;
```

Defined in: [servers/language-server/src/service.ts:163](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L163)

Label shown in the completion list.

***

### sortText?

```ts
sortText?: string;
```

Defined in: [servers/language-server/src/service.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L173)

Text used to order the completion, when supplied.

***

### textEdit?

```ts
textEdit?: object;
```

Defined in: [servers/language-server/src/service.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L175)

Text and range to replace when the completion is accepted.

#### newText

```ts
newText: string;
```

#### range

```ts
range: LspRange;
```
