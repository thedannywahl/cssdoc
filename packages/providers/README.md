# @cssdoc/providers

The host-agnostic language-service core. Given a [`@cssdoc/index`](../index), it produces diagnostics,
completions, hover, and definitions — built from modular per-aspect modules (modifier, custom property,
structure, function, state, condition, plus record and part). Every cssdoc integration — the Stylelint
and ESLint plugins, and the language server — is a thin translation of these into its host's API.

## API

```ts
import { createIndex } from "@cssdoc/index";
import {
  lintModel, // author-side hygiene
  checkClassUsage, // consumer-side: unknown/deprecated modifiers
  checkPropertyUsage, // consumer-side: unknown var(--…) (opt-in)
  completeClasses, // components, or a component's modifiers
  completeCustomProperties,
  hoverForClass,
  definitionForClass,
} from "@cssdoc/providers";

const index = createIndex(css, { file: "components.css" });
checkClassUsage([{ base: "btn", tokens: ["btn", "-x"], token: "-x" }], index);
```

Adding an aspect is one module in `aspects.ts` plus a line in the aggregate — no adapter changes.
Hover cards render 1.0 plain-mode remarks and examples as literal text, preserving line breaks.
Authored HTML is escaped in hover and completion prose outside Markdown code; VS Code hover styling
remains available.
`hoverForClass` accepts an optional reference render context to choose page destinations and provider
prefixes. Pass the project's `lookupFor` to resolve inherited prose in its author's scope.
Record-page links default to `/` and `.md`.
Set `view: "author"` for project record hovers to show internal records and labeled private guidance
and examples. The default public view omits private content.
`highlightDocComment` from `@cssdoc/providers/highlighting` exposes source-mapped block tags,
structured-header arguments and dividers, inline tags, and protected code. Its highlighting
also reports Markdown constructs in Markdown-mode prose. Structure and directive tokens use the
shared CSS tokenizer so quoted text isn't treated as syntax. Highlighting coverage is still partial.

## License

MIT
