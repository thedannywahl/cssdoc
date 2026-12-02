# Variable: cssDocEntrySchema

```ts
const cssDocEntrySchema: object;
```

Defined in: [emitters/json/src/schema.ts:143](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/schema.ts#L143)

JSON Schema for a single [CssDocEntry](https://cssdoc.dev/reference/@cssdoc/core/interfaces/CssDocEntry).

## Type Declaration

### additionalProperties

```ts
readonly additionalProperties: false;
```

Whether fields not listed in the schema are allowed.

### properties

```ts
readonly properties: Record<string, any>;
```

Schemas keyed by model field name.

### required

```ts
readonly required: readonly string[];
```

Required model field names.

### type

```ts
readonly type: "object";
```

JSON Schema type for a record.
