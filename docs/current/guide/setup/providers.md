# Use another project's CSS docs

Connect an upstream stylesheet or model so cssdoc can resolve references to its records.
Install @cssdoc/config and your emitter from `@next`, keeping their versions aligned; use Node.js
26 or later.

## Add a provider

Save the upstream documented stylesheet as vendor/ui.css and your own CSS under src. Use this config:

```json [add-a-provider.json]
{
  "configVersion": 1,
  "sources": ["src/**/*.css"],
  "providers": [{ "id": "ui", "path": "./vendor/ui.css", "baseHref": "https://example.com/ui/" }]
}
```

If the provider documents button, reference it in your own record's prose with
`{@link provider(ui)::component:button | Upstream button}`. The ID is chosen by your project;
it doesn't need to match the package name.

## Build with the project

Use the [project build script](/guide/publish/emitters#build-a-project), then open your generated page.
The link should point to the upstream documentation URL. Fix provider loading errors before
publishing; unavailable inputs aren't treated as known-empty CSS.

For npm package paths, published model compatibility, prefix rewriting, and source qualification,
see [sources and providers](/reference/project/sources-and-providers).
