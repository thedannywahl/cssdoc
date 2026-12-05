# Function: toRegExp()

```ts
function toRegExp(pattern, anchors?): RegExp;
```

Defined in: [packages/regex/src/lib.ts:60](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/lib.ts#L60)

Convert an ArkRegex pattern to a native RegExp with the global flag for use with String.prototype.matchAll().

ArkRegex extends RegExp but may not have the global flag set by default.
This utility ensures the pattern has the 'g' flag, which is required for matchAll().

Optionally adds anchors (^ for start, $ for end) to match the entire string or its beginning/end.

Works with patterns from any tier: W3C CSS, CssDoc Grammar, or cssdoc-specific patterns.

## Parameters

### pattern

`Regex`

An ArkRegex pattern object (which extends RegExp)

### anchors?

[`AnchorMode`](../type-aliases/AnchorMode.md) = `"none"`

Anchor mode: "none" (default), "start", "end", or "start-end"

## Returns

`RegExp`

A RegExp with the global flag enabled and optional anchors

## Examples

```typescript
import { CSSDOC_STRUCTURE_CLASS, toRegExp } from "@cssdoc/regex";

const pattern = toRegExp(CSSDOC_STRUCTURE_CLASS);
for (const match of text.matchAll(pattern)) {
  console.log(match[0]);
}
```

```typescript
import { RECORD_REFERENCE_NAME, toRegExp } from "@cssdoc/regex";

// Match entire string from start to end
const fullMatch = toRegExp(RECORD_REFERENCE_NAME, "start-end");
if (value.match(fullMatch)) {
  console.log("Valid record reference name");
}
```

```typescript
import { CSS_IDENTIFIER, toRegExp } from "@cssdoc/regex";

// Works with CSS spec patterns too
const pattern = toRegExp(CSS_IDENTIFIER);
for (const match of text.matchAll(pattern)) {
  console.log(match[0]);
}
```
