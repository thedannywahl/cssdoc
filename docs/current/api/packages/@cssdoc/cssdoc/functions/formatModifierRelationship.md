# Function: formatModifierRelationship()

```ts
function formatModifierRelationship(
   relationship, 
   selectorFor, 
   formatTarget, 
   formatNote
): string;
```

Defined in: [packages/index/src/targeted-remarks.ts:10](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L10)

Formats a modifier relationship using the caller's selector and prose conventions.

## Parameters

### relationship

#### canonical?

`string`

#### note?

`string`

#### target?

`string`

### selectorFor

(`canonical`) => `string`

### formatTarget

(`target`) => `string`

### formatNote

(`note`) => `string`

## Returns

`string`
