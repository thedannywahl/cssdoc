# Variable: cssDocSchema

```ts
const cssDocSchema: object;
```

Defined in: [emitters/json/src/schema.ts:329](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/json/src/schema.ts#L329)

JSON Schema (draft-07) for the whole model: a `CssDocEntry[]`.

## Type Declaration

### $defs

```ts
readonly $defs: Record<string, any>;
```

### $id

```ts
readonly $id: string;
```

### $schema

```ts
readonly $schema: string;
```

### description

```ts
readonly description: string;
```

### items

```ts
readonly items: typeof cssDocEntrySchema;
```

### title

```ts
readonly title: string;
```

### type

```ts
readonly type: "array";
```
