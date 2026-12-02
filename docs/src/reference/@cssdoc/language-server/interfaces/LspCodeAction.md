# Interface: LspCodeAction

Defined in: [servers/language-server/src/service.ts:206](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L206)

A code action (a single-edit quick fix).

## Properties

### edit

```ts
edit: object;
```

Defined in: [servers/language-server/src/service.ts:210](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L210)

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

Defined in: [servers/language-server/src/service.ts:208](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L208)

Label shown for the action.
