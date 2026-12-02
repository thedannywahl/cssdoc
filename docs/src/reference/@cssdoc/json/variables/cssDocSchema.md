# Variable: cssDocSchema

```ts
const cssDocSchema: object;
```

Defined in: [emitters/json/src/schema.ts:333](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/schema.ts#L333)

JSON Schema (draft-07) for the whole model: a `CssDocEntry[]`.

## Type Declaration

### $defs

```ts
readonly $defs: Record<string, any>;
```

Reusable schema definitions.

### $id

```ts
readonly $id: string;
```

Canonical schema identifier.

### $schema

```ts
readonly $schema: string;
```

JSON Schema dialect URI.

### description

```ts
readonly description: string;
```

Human-readable description of the model.

### items

```ts
readonly items: typeof cssDocEntrySchema;
```

Schema for each model record.

### title

```ts
readonly title: string;
```

Human-readable schema title.

### type

```ts
readonly type: "array";
```

JSON Schema type for the model.
