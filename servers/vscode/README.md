# cssdoc for VS Code

![cssdoc: TSDoc, for CSS](https://cssdoc.dev/og.png)

TSDoc, for CSS. Keep documentation beside your styles, then see it where you work: completion,
hover, navigation, diagnostics, and deprecation quick fixes in VS Code and compatible editors.
The extension bundles the cssdoc language server.

## Why cssdoc?

- **Keep documentation with the CSS.** Describe components, modifiers, parts, and custom properties
  in structured comments.
- **Trust the selectors.** The CSS AST supplies the machine facts, so documentation checks can
  flag missing descriptions and drift.
- **Find the right style.** Explore documented classes and properties without leaving the editor,
  and replace deprecated variants with their canonical alternatives.

## See it in action

### Complete documented styles

![Autocomplete demo](https://cssdoc.dev/autocomplete.gif)

### Read documentation on hover

![Hover demo](https://cssdoc.dev/hover.gif)

### Jump to the CSS definition

![Go-to-definition demo](https://cssdoc.dev/click-to-def.gif)

### Fix deprecated variants

![Quick-fix demo](https://cssdoc.dev/quick-fix.gif)

## Get started

Install from [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode)
or [Open VSX](https://open-vsx.org/extension/cssdoc/cssdoc-vscode), then open a project with
documented CSS. No separate language-server installation is needed.

Requires VS Code 1.125.0 or newer; the bundled server targets its Node.js 24 runtime.
CSS discovery works without configuration. Add `cssdoc.json` to select sources and adjust project
behavior, or use the cssdoc editor settings for presentation.

## Go further

- [Guides, reference, and editor settings](https://cssdoc.dev)
- Build your own integration with [`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc).
- Use another LSP editor with
  [`@cssdoc/language-server`](https://www.npmjs.com/package/@cssdoc/language-server).

The programmatic API and documentation emitters are separate packages; the extension supplies
the editor experience.

## License

MIT
