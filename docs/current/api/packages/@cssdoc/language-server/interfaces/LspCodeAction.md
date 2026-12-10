# Interface: LspCodeAction

Defined in: [servers/language-server/src/service/types.ts:92](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L92)

A code action (a single-edit quick fix).

## Properties

### edit

```ts
edit: object;
```

Defined in: [servers/language-server/src/service/types.ts:96](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L96)

Edit applied to the current document.

#### newText

```ts
newText: string;
```

Replacement text.

#### range

```ts
range: LspRange;
```

Range replaced by the edit.

***

### title

```ts
title: string;
```

Defined in: [servers/language-server/src/service/types.ts:94](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L94)

Label shown for the action.
