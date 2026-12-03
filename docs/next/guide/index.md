# What is cssdoc?

cssdoc turns your CSS and the comments beside it into documentation, editor hints, and lint checks.
Use it to explain how someone should use a component and which parts of its CSS they can customize.

[Document your first component](/guide/getting-started) or [try the Playground](/playground).

## How it reads your CSS

Write a `/** … */` comment above a component's CSS. Use `@component` to name it and add an optional
description after `-` to explain what it does. cssdoc reads the CSS syntax tree to find facts such as which modifiers the
component defines and which custom properties it uses. Your comments explain when to use those
modifiers or what changing those properties will do.

## What you can do with it

- [Generate documentation](/guide/publish/emitters) from your stylesheet.
- [Export to other tools](/guide/publish/generators), such as editors and design token pipelines.
- [Check your docs with a linter](/guide/setup/linting) or [get hints in your editor](/guide/setup/editor).
- [Document embedded CSS](/guide/write/embedded-css), such as styles in a Vue file or a tagged template.

Each workflow uses the same parsed model. See [Packages](/api/packages) when you need to choose
what to install.
