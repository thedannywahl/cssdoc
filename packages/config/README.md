# @cssdoc/config

Loads and validates cssdoc project configuration, sources, and providers in Node.js. It supplies
project scopes to lint hosts, emitters, and editor tooling.

Add it alongside [`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc) when a
programmatic integration needs to load `cssdoc.json` files.

Project loaders accept an `embedded` callback for parser-backed scanning, interpolation
resolution, and template analysis. When every JavaScript source supplies template evidence,
the loader links relative imported component selectors across project records. Incomplete
source sets and unsupported imports remain unlinked; public output still applies visibility.
Adapters can also supply same-file selector contexts without requiring other project sources.
Parser-backed adapters attach source binding metadata when a template has one documented record.
Set `resolveTemplateModule` on project loading options to resolve aliases to portable source keys.
The reusable project loader caches the current project's sources and default template links, and
relinks affected importers when a source changes. It releases removed sources and clears its cache
when switching configurations. Custom module resolvers run on every load.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/setup/config) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/config/)
