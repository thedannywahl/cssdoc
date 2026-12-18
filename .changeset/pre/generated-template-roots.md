---
"@cssdoc/core": minor
"@cssdoc/embedded": minor
"@cssdoc/embedded-estree": minor
"@cssdoc/index": minor
"@cssdoc/config": minor
"@cssdoc/providers": minor
"@cssdoc/lint-core": minor
"@cssdoc/cli": minor
"@cssdoc/html": minor
"@cssdoc/json": minor
"@cssdoc/llms": minor
"@cssdoc/markdown": minor
"@cssdoc/cem": minor
"@cssdoc/vscode-custom-data": minor
"@cssdoc/eslint-plugin": minor
"@cssdoc/language-server": minor
---

Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
is now optional for these records; consumers should identify them by record or host binding instead.
Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.
