# @cssdoc/grammarkdown-tmlanguage

`@cssdoc/grammarkdown-tmlanguage` — a TextMate grammar for
[grammarkdown](https://github.com/rbuckton/grammarkdown), the ECMAScript-style grammar notation used
by TSDoc and by cssdoc's own doc-comment spec. The default export is the grammar as a Shiki
`LanguageRegistration` (it carries `name` and `scopeName`), so it drops straight into a Shiki or
VitePress config; a generated snapshot is also published at `./grammarkdown.tmLanguage.json` for
editors and other TextMate consumers.

## Example

```ts
// .vitepress/config.ts
import grammarkdown from "@cssdoc/grammarkdown-tmlanguage";
export default { markdown: { languages: [grammarkdown] } };
```

## Interfaces

- [GrammarkdownGrammar](interfaces/GrammarkdownGrammar.md)

## Variables

- [grammarkdown](variables/grammarkdown.md)

## Functions

- [buildGrammar](functions/buildGrammar.md)

## References

### default

Renames and re-exports [grammarkdown](variables/grammarkdown.md)
