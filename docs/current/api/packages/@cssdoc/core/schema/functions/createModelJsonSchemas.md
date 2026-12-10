# Function: createModelJsonSchemas()

```ts
function createModelJsonSchemas(): object;
```

Defined in: [packages/core/src/schema.ts:428](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/schema.ts#L428)

Generate the interchange schemas using this scope's draft-07 export policy.

## Returns

`object`

Schemas for a single record and the whole model.

### entry

```ts
entry: NonBooleanBranch;
```

### model

```ts
model: NonBooleanBranch;
```

## Throws

If an unsupported runtime constraint is added without a faithful JSON representation.
