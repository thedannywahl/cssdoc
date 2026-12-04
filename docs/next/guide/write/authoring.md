# Document a component

<script setup>
import { data as buttonMarkdown } from "../../../.vitepress/data/button-example.data";
</script>

Give people enough information to use and customize a CSS component. Start with a summary, then
describe the modifiers and custom properties you expect people to use.

## Start a record

Put a `/** … */` comment above the component's base rule. Use `@component` to give the record a
stable name. Here, `button` is the record name and cssdoc finds `.button` in the CSS.

Add a short description after the record name and a `-` divider. Each record covers the CSS up to
the next record or the end of the file.

## Explain how to use it

If you followed [Getting started](/guide/getting-started), replace your `button.css` with this example:

<<< ../../../../examples/button/button.css#component{css}

cssdoc finds the quiet modifier in the selector and the custom property in the `var()` call.
`@modifier` adds usage guidance to the modifier, and `@token` describes a custom property the
component reads. The token must occur in a `var()` reference; both descriptions appear alongside their
names in the generated docs.

Checks for registered custom-property values follow current CSS specifications. Values containing
substitution functions such as `var()` and `env()` are skipped because their result isn't known
statically.

```markdown-vue
{{ buttonMarkdown }}
```

<details>
<summary>Show the generated Markdown</summary>

```markdown-vue
{{ buttonMarkdown }}
```

</details>

## Next steps

- [Generate documentation](/guide/publish/emitters) to see the published component page.
- [Describe variants and states](/guide/write/variants-and-states) to document the quiet and disabled buttons.
- [Document how components fit together](/guide/write/layouts) or [document styles in a host file](/guide/write/embedded-css).

- Look up more forms in [Doc-comment tags](/reference/authoring/doc-comment-tags).
