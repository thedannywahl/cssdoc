# @cssdoc/cli

Lints CSS documentation and migrates older projects to the 1.0 grammar, without a host linter.
Supports CSS dialects and embedded CSS while preserving host locations for diagnostics and fixes.

JavaScript and TypeScript hosts use Oxc to scan templates and resolve supported local literal
interpolations. If its native binding is unavailable, the CLI uses Babel. Invalid host syntax is
reported as an error; use `--no-resolve-interpolations` to use scanner-only behavior instead.

For a programmatic integration, use
[`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc); project configuration is handled by
[`@cssdoc/config`](https://www.npmjs.com/package/@cssdoc/config).

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/project/cli) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/cli/)
