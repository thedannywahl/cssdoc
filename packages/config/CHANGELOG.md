# @cssdoc/config

## 2.0.0-rc.1

### Patch Changes

- Updated dependencies [[`15bdd86`](https://github.com/thedannywahl/cssdoc/commit/15bdd8653176f7bbeed12330e90805a3b5ebe2df)]:
  - @cssdoc/core@2.0.0-rc.1
  - @cssdoc/dialects@2.0.0-rc.1
  - @cssdoc/embedded@2.0.0-rc.1
  - @cssdoc/index@2.0.0-rc.1
  - @cssdoc/providers@2.0.0-rc.1
  - @cssdoc/regex@2.0.0-rc.1
  - @cssdoc/rules@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`b618bab`](https://github.com/thedannywahl/cssdoc/commit/b618bab644176291625e06a1db1c094ca5dbc851) - Report cross-realm errors from project-source callbacks consistently with provider errors.

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`83ef5dc`](https://github.com/thedannywahl/cssdoc/commit/83ef5dc82744a7e7f5d5d86525280a2ea1c437ce) - Report cross-realm provider errors using their message, consistent with errors from the current realm.

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0) - Clarify CSS-backed modifier validation and legacy relationship migration without changing their behavior.
- Updated dependencies [[`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0), [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe), [`9b4eda8`](https://github.com/thedannywahl/cssdoc/commit/9b4eda8243e38baa39286dc234cd49b6dd563897)]:
  - @cssdoc/core@2.0.0-beta.1
  - @cssdoc/providers@2.0.0-beta.1
  - @cssdoc/dialects@2.0.0-beta.1
  - @cssdoc/embedded@2.0.0-beta.1
  - @cssdoc/index@2.0.0-beta.1
  - @cssdoc/regex@2.0.0-beta.1
  - @cssdoc/rules@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec), `2541dfe`]:
  - @cssdoc/core@1.1.0-rc.3
  - @cssdoc/providers@1.1.0-rc.3
  - @cssdoc/embedded@1.1.0-rc.3
  - @cssdoc/index@1.1.0-rc.3
  - @cssdoc/dialects@1.1.0-rc.3
  - @cssdoc/regex@1.1.0-rc.3
  - @cssdoc/rules@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec)]:
  - @cssdoc/core@1.1.0-rc.2
  - @cssdoc/providers@1.1.0-rc.2
  - @cssdoc/dialects@1.1.0-rc.2
  - @cssdoc/embedded@1.1.0-rc.2
  - @cssdoc/index@1.1.0-rc.2
  - @cssdoc/regex@1.1.0-rc.2
  - @cssdoc/rules@1.1.0-rc.2

## 1.1.0-rc.1

### Minor Changes

- [#163](https://github.com/thedannywahl/cssdoc/pull/163) [`a53ce4f`](https://github.com/thedannywahl/cssdoc/commit/a53ce4fd4c1b00d6e8cc26cfd37f5bb6a194861d) - Publish a versioned schema describing decoded `.cssdocignore` text.

### Patch Changes

- Updated dependencies [[`13acccb`](https://github.com/thedannywahl/cssdoc/commit/13acccb258377ddb6604971dcf2066e3acbf658e)]:
  - @cssdoc/core@1.1.0-rc.1
  - @cssdoc/dialects@1.1.0-rc.1
  - @cssdoc/embedded@1.1.0-rc.1
  - @cssdoc/index@1.1.0-rc.1
  - @cssdoc/providers@1.1.0-rc.1
  - @cssdoc/regex@1.1.0-rc.1
  - @cssdoc/rules@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- [#158](https://github.com/thedannywahl/cssdoc/pull/158) [`5bf0aa0`](https://github.com/thedannywahl/cssdoc/commit/5bf0aa0e7198e84d0c6f7758df7d0b28334992a9) - Respect Git and cssdoc ignore files during implicit project source discovery.
- Updated dependencies []:
  - @cssdoc/core@1.1.0-beta.3
  - @cssdoc/dialects@1.1.0-beta.3
  - @cssdoc/embedded@1.1.0-beta.3
  - @cssdoc/index@1.1.0-beta.3
  - @cssdoc/providers@1.1.0-beta.3
  - @cssdoc/regex@1.1.0-beta.3
  - @cssdoc/rules@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- [#152](https://github.com/thedannywahl/cssdoc/pull/152) [`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af) - Fix explicit optional part states and exclude generated provider CSS from default workspace discovery.
- Updated dependencies [[`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af)]:
  - @cssdoc/core@1.1.0-beta.2
  - @cssdoc/providers@1.1.0-beta.2
  - @cssdoc/dialects@1.1.0-beta.2
  - @cssdoc/embedded@1.1.0-beta.2
  - @cssdoc/index@1.1.0-beta.2
  - @cssdoc/regex@1.1.0-beta.2
  - @cssdoc/rules@1.1.0-beta.2

## 1.1.0-beta.1

### Minor Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Propagate declared custom properties from uniquely resolved CSS composition templates in complete
  projects. Record their source-qualified composition chains and omit properties with unavailable or
  private origins from public projections.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep embedded CSS records within their own stylesheet regions across parsing, indexing, linting,
  and editor features. This prevents unrelated later templates or style blocks from supplying facts
  to an earlier record.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Link parser-backed imported component selectors across project sources and live document updates.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Apply parser-backed same-file component selector contexts when loading project sources.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow project loaders to apply injected scanners and interpolation resolvers to embedded sources.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Preserve embedded interpolation boundaries when indexing configured project sources.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Reuse unchanged source parses and template links in large projects, while releasing cached sources when projects or discovery results change.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept validated 1.0 model snapshots as providers in 1.1 without weakening model validation.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow project hosts to resolve imported template module aliases to portable source keys.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent source-qualified selector contexts derived from same-file host interpolation references.
  Public projections omit contexts whose target cannot be established as public.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose unambiguous host template bindings in project record source metadata.

- [#122](https://github.com/thedannywahl/cssdoc/pull/122) [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3) - Add configuration contracts for explicitly typed custom block tags. Private custom block
  occurrences are omitted from the legacy `customBlocks` projection.
  Typed custom-block value problems report through the `invalid-custom-block-value` rule.
  The language server completes enum and boolean values and permitted inline metadata, and shows
  the declared type and description on hover.
  Markdown, HTML, and LLM output include projected custom blocks and their validation states.
  Pass the active configuration to direct Markdown and HTML renderers when custom inline aliases
  appear in custom-block prose, so public projection can interpret links safely.
  Serialize typed custom blocks with `@cssdoc/json`; core's lite `toJson` rejects those snapshots
  because it doesn't include contract validation or source-aware link projection.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Add the opt-in `undocumented-template-selector` rule for unambiguously undocumented local component templates used as CSS selectors in parser-backed JavaScript hosts.

### Patch Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Reuse unchanged template links in project loaders and relink affected importers after source changes.
- Updated dependencies [[`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2b1562c`](https://github.com/thedannywahl/cssdoc/commit/2b1562c6e017dc7e1471dd3528b918995d30f501), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d), [`305bd24`](https://github.com/thedannywahl/cssdoc/commit/305bd241b60a5a9b7b41aea471e4d64ee8003ac6), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`afa1f0b`](https://github.com/thedannywahl/cssdoc/commit/afa1f0b2c57ea8ae20e8d9ac3f689bf8bc99c13f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/core@1.1.0-beta.1
  - @cssdoc/index@1.1.0-beta.1
  - @cssdoc/providers@1.1.0-beta.1
  - @cssdoc/embedded@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1
  - @cssdoc/rules@1.1.0-beta.1
  - @cssdoc/dialects@1.1.0-beta.1

## 1.0.0

### Major Changes

- [#106](https://github.com/thedannywahl/cssdoc/pull/106) [`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd) - Promote the serialized model format to stable `1.0.0`. Regenerate provider models created by RC.2
  or earlier before loading them with this release.

### Minor Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

### Patch Changes

- [#93](https://github.com/thedannywahl/cssdoc/pull/93) [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b) - Expose migration path, inherited-config coverage and fingerprints, and phase-state validation for callers that need to
  preflight inputs before writing. Coordinators can require saved state to match a frozen selection.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/core@1.0.0
  - @cssdoc/dialects@1.0.0
  - @cssdoc/embedded@1.0.0
  - @cssdoc/index@1.0.0
  - @cssdoc/providers@1.0.0
  - @cssdoc/regex@1.0.0
  - @cssdoc/rules@1.0.0

## 1.0.0-rc.2

### Minor Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

### Patch Changes

- [#93](https://github.com/thedannywahl/cssdoc/pull/93) [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b) - Expose migration path, inherited-config coverage and fingerprints, and phase-state validation for callers that need to
  preflight inputs before writing. Coordinators can require saved state to match a frozen selection.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/dialects@1.0.0-rc.2
  - @cssdoc/embedded@1.0.0-rc.2
  - @cssdoc/index@1.0.0-rc.2
  - @cssdoc/providers@1.0.0-rc.2
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/rules@1.0.0-rc.2
  - @cssdoc/core@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/core@1.0.0-rc.1
  - @cssdoc/dialects@1.0.0-rc.1
  - @cssdoc/embedded@1.0.0-rc.1
  - @cssdoc/index@1.0.0-rc.1
  - @cssdoc/providers@1.0.0-rc.1
  - @cssdoc/regex@1.0.0-rc.1
  - @cssdoc/rules@1.0.0-rc.1
