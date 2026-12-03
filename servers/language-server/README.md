# @cssdoc/language-server

The cssdoc language server exposes diagnostics, completions, hover, definitions, and other editor
features through LSP. It uses `@cssdoc/providers` and serves the VS Code and Zed extensions.

The server reads editor settings through `workspace/configuration`, scoped to each workspace folder.
Clients that support dynamic registration send configuration-change notifications so the server can
refresh those settings. Clients without configuration requests can use initialization options instead;
the server doesn't read settings pushed in change notifications.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/)
