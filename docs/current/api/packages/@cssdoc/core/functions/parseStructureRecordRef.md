# Function: parseStructureRecordRef()

```ts
function parseStructureRecordRef(selector): 
  | {
  kind?: string;
  name: string;
  private?: boolean;
  profile?: string;
}
  | undefined;
```

Defined in: [packages/core/src/mermaid.ts:112](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/mermaid.ts#L112)

Parse the typed or shorthand record reference stored in a structure selector.

## Parameters

### selector

`string`

Structure node selector.

## Returns

Its record identity and optional profile, or undefined for a non-record selector.

### Type Literal

```ts
{
  kind?: string;
  name: string;
  private?: boolean;
  profile?: string;
}
```

#### kind?

```ts
kind?: string;
```

Explicit record kind, with `name` normalized to `component`.

#### name

```ts
name: string;
```

Referenced record name, including any dotted member path.

#### private?

```ts
private?: boolean;
```

Whether the reference is restricted to its parent.

#### profile?

```ts
profile?: string;
```

Authored profile or cardinality suffix.

***

`undefined`
