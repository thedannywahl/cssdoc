# Variable: CSSDOC\_RECORD\_NAME

```ts
const CSSDOC_RECORD_NAME: Regex<"(?<parts>[A-Za-z_][\\w-]*(?:\\.[A-Za-z_][\\w-]*)*)", {
  flags: "u";
  names: {
     parts: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-doc-grammar.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-doc-grammar.ts#L45)

CssDoc Record Name from grammar.
Qualified name for components: simple identifier or dot-separated identifiers.
Grammar rule: RecordName :: Identifier | RecordName '.' Identifier

Used for naming documented components, potentially nested (e.g., "menu.item").

## Example

```ts
CSSDOC_RECORD_NAME.exec("button")?.groups?.parts // "button"
CSSDOC_RECORD_NAME.exec("menu.item")?.groups?.parts // "menu.item"
CSSDOC_RECORD_NAME.exec("form.field.radio")?.groups?.parts // "form.field.radio"
```
