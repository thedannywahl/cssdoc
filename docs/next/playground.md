---
aside: false
editLink: false
sidebar: false
footer: false
prev: false
next: false
pageClass: playground
title: Playground
---

# Playground

::: tip
This is a lightweight implementation of the parser and linter that cssdoc provides. For a robust demo try the [VS Code examples](https://github.com/thedannywahl/cssdoc/tree/main/servers/vscode/examples).
:::

Select a preset and edit the config, component source, and reference HTML to see the parser and
linter in action. Expand **Published model JSON** to inspect the 1.1 model envelope.

The interpolation preset uses a JavaScript tagged template inside HTML. The default scanner doesn't
evaluate expressions: it records a wildcard family for a stable selector prefix. Uncomment the
examples in the editors to explore the results.

<CssdocPlayground />
