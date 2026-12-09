# @cssdoc/language-server

The cssdoc language server exposes diagnostics, completions, hover, definitions, and other editor
features through LSP. It uses `@cssdoc/providers` and serves the VS Code and Zed extensions.

The server reads editor settings through `workspace/configuration`, scoped to each workspace folder.
Clients that support dynamic registration send configuration-change notifications so the server can
refresh those settings. Clients without configuration requests can pass initialization options and
push changed settings in configuration-change notifications, which apply on top of those options.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/project/language-server)
