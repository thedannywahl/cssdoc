# Function: readCssPropertyDescriptors()

```ts
function readCssPropertyDescriptors(node): object;
```

Defined in: [packages/core/src/parse/collectors.ts:286](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/parse/collectors.ts#L286)

Read the authored descriptor values from a CSS property registration.

## Parameters

### node

`AtRule_`

Parsed property at-rule.

## Returns

`object`

Raw syntax, inheritance, and initial-value descriptors without model normalization.

### inherits

```ts
inherits: string | undefined;
```

### initialValue

```ts
initialValue: string | undefined;
```

### syntax

```ts
syntax: string | undefined;
```
