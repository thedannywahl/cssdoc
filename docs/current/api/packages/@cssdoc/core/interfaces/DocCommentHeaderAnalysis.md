# Interface: DocCommentHeaderAnalysis

Defined in: [packages/core/src/structure-boundaries.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L41)

One tag-line header analysis, shared by block collection and prose/example parsing.

## Properties

### argumentEnd

```ts
argumentEnd: number;
```

Defined in: [packages/core/src/structure-boundaries.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L45)

End of the argument/header text before the divider.

***

### argumentStart

```ts
argumentStart: number;
```

Defined in: [packages/core/src/structure-boundaries.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L43)

End of the tag name and start of its argument/header text.

***

### dividerEnd

```ts
dividerEnd: number;
```

Defined in: [packages/core/src/structure-boundaries.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L49)

Exclusive end of the description divider.

***

### dividerStart

```ts
dividerStart: number;
```

Defined in: [packages/core/src/structure-boundaries.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L47)

Start of the description divider.

***

### proseStart

```ts
proseStart: number;
```

Defined in: [packages/core/src/structure-boundaries.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/structure-boundaries.ts#L51)

Start of framing-free prose after the divider and optional space.
