# @cssdoc/typedoc

`@cssdoc/typedoc` — a TypeDoc plugin that makes CSS docs ride along with a TS API-docs build. On
`RendererEvent.END` it renders CSS reference pages (via `@cssdoc/markdown`) into the TypeDoc output
and merges them into `typedoc-sidebar.json`, so the CSS reference themes identically and sits in the
same nav — the cssdoc-specific half of a CSS-API generator, codified.

Register it and point it at your cssdoc project in `typedoc.json`:

## Example

```jsonc
// typedoc.json
{
  "plugin": ["typedoc-plugin-markdown", "typedoc-vitepress-theme", "@cssdoc/typedoc"],
  "cssdocConfig": "./cssdoc.json",
  "cssdocOut": "css",
  "cssdocLabel": "CSS",
  "cssdocBaseHref": "/api/css/"
}
```

## Interfaces

- [EmitCssApiOptions](interfaces/EmitCssApiOptions.md)

## Variables

- [TYPEDOC\_SIDEBAR\_FILE](variables/TYPEDOC_SIDEBAR_FILE.md)

## Functions

- [emitCssApi](functions/emitCssApi.md)
- [load](functions/load.md)
- [mergeCssSidebar](functions/mergeCssSidebar.md)
