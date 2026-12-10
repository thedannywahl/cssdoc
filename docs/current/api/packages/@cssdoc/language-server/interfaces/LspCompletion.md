# Interface: LspCompletion

Defined in: [servers/language-server/src/service/types.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L40)

A completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [servers/language-server/src/service/types.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L50)

Whether the suggested item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [servers/language-server/src/service/types.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L46)

Additional completion detail, when available.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [servers/language-server/src/service/types.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L48)

Documentation shown with the completion, when available.

***

### kind?

```ts
kind?: 14;
```

Defined in: [servers/language-server/src/service/types.ts:44](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L44)

LSP completion kind, when known.

***

### label

```ts
label: string;
```

Defined in: [servers/language-server/src/service/types.ts:42](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L42)

Label shown in the completion list.

***

### sortText?

```ts
sortText?: string;
```

Defined in: [servers/language-server/src/service/types.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L52)

Text used to order the completion, when supplied.

***

### textEdit?

```ts
textEdit?: object;
```

Defined in: [servers/language-server/src/service/types.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L54)

Text and range to replace when the completion is accepted.

#### newText

```ts
newText: string;
```

Text inserted in place of the range.

#### range

```ts
range: LspRange;
```

Range replaced by the completion.
