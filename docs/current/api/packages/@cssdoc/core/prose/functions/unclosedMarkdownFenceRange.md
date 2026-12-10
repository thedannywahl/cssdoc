# Function: unclosedMarkdownFenceRange()

```ts
function unclosedMarkdownFenceRange(text): 
  | {
  end: number;
  start: number;
}
  | undefined;
```

Defined in: [packages/core/src/inline.ts:110](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L110)

Find the opener of an unclosed fenced code block in framing-free prose.

## Parameters

### text

`string`

## Returns

  \| \{
  `end`: `number`;
  `start`: `number`;
\}
  \| `undefined`
