# @cssdoc/language-server

## 2.0.0-rc.1

### Patch Changes

- Updated dependencies [[`15bdd86`](https://github.com/thedannywahl/cssdoc/commit/15bdd8653176f7bbeed12330e90805a3b5ebe2df)]:
  - @cssdoc/core@2.0.0-rc.1
  - @cssdoc/config@2.0.0-rc.1
  - @cssdoc/dialects@2.0.0-rc.1
  - @cssdoc/embedded@2.0.0-rc.1
  - @cssdoc/embedded-estree@2.0.0-rc.1
  - @cssdoc/index@2.0.0-rc.1
  - @cssdoc/lint-core@2.0.0-rc.1
  - @cssdoc/providers@2.0.0-rc.1
  - @cssdoc/regex@2.0.0-rc.1
  - @cssdoc/rules@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`72ff36b`](https://github.com/thedannywahl/cssdoc/commit/72ff36b1cf15b917beaae81ae62f963de350d05a) - Move the language-server checker to TypeScript 7's project and compiler APIs.

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`d5bff63`](https://github.com/thedannywahl/cssdoc/commit/d5bff63dc5c7afb3c3017778086f3b23a4a49cc2) - Dispose TypeScript compiler snapshots when project creation fails unexpectedly.

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f4e3c74`](https://github.com/thedannywahl/cssdoc/commit/f4e3c7413d3adc82cf4226a4c9b04560af233b4d) - Simplify scoped document refresh selection without changing language-server behavior.
- Updated dependencies [[`b618bab`](https://github.com/thedannywahl/cssdoc/commit/b618bab644176291625e06a1db1c094ca5dbc851), [`83ef5dc`](https://github.com/thedannywahl/cssdoc/commit/83ef5dc82744a7e7f5d5d86525280a2ea1c437ce), [`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0), [`90be4ff`](https://github.com/thedannywahl/cssdoc/commit/90be4ff608ef0e87ce1fc77f6fe1013794f44d47), [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe), [`9b4eda8`](https://github.com/thedannywahl/cssdoc/commit/9b4eda8243e38baa39286dc234cd49b6dd563897)]:
  - @cssdoc/config@2.0.0-beta.1
  - @cssdoc/core@2.0.0-beta.1
  - @cssdoc/providers@2.0.0-beta.1
  - @cssdoc/embedded-estree@2.0.0-beta.1
  - @cssdoc/dialects@2.0.0-beta.1
  - @cssdoc/embedded@2.0.0-beta.1
  - @cssdoc/index@2.0.0-beta.1
  - @cssdoc/lint-core@2.0.0-beta.1
  - @cssdoc/regex@2.0.0-beta.1
  - @cssdoc/rules@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec), `2541dfe`]:
  - @cssdoc/core@1.1.0-rc.3
  - @cssdoc/providers@1.1.0-rc.3
  - @cssdoc/embedded@1.1.0-rc.3
  - @cssdoc/embedded-estree@1.1.0-rc.3
  - @cssdoc/index@1.1.0-rc.3
  - @cssdoc/config@1.1.0-rc.3
  - @cssdoc/dialects@1.1.0-rc.3
  - @cssdoc/lint-core@1.1.0-rc.3
  - @cssdoc/regex@1.1.0-rc.3
  - @cssdoc/rules@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec)]:
  - @cssdoc/core@1.1.0-rc.2
  - @cssdoc/providers@1.1.0-rc.2
  - @cssdoc/config@1.1.0-rc.2
  - @cssdoc/dialects@1.1.0-rc.2
  - @cssdoc/embedded@1.1.0-rc.2
  - @cssdoc/embedded-estree@1.1.0-rc.2
  - @cssdoc/index@1.1.0-rc.2
  - @cssdoc/lint-core@1.1.0-rc.2
  - @cssdoc/regex@1.1.0-rc.2
  - @cssdoc/rules@1.1.0-rc.2

## 1.1.0-rc.1

### Patch Changes

- Updated dependencies [[`a53ce4f`](https://github.com/thedannywahl/cssdoc/commit/a53ce4fd4c1b00d6e8cc26cfd37f5bb6a194861d), [`13acccb`](https://github.com/thedannywahl/cssdoc/commit/13acccb258377ddb6604971dcf2066e3acbf658e)]:
  - @cssdoc/config@1.1.0-rc.1
  - @cssdoc/core@1.1.0-rc.1
  - @cssdoc/dialects@1.1.0-rc.1
  - @cssdoc/embedded@1.1.0-rc.1
  - @cssdoc/embedded-estree@1.1.0-rc.1
  - @cssdoc/index@1.1.0-rc.1
  - @cssdoc/lint-core@1.1.0-rc.1
  - @cssdoc/providers@1.1.0-rc.1
  - @cssdoc/regex@1.1.0-rc.1
  - @cssdoc/rules@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- Updated dependencies [[`5bf0aa0`](https://github.com/thedannywahl/cssdoc/commit/5bf0aa0e7198e84d0c6f7758df7d0b28334992a9)]:
  - @cssdoc/config@1.1.0-beta.3
  - @cssdoc/core@1.1.0-beta.3
  - @cssdoc/dialects@1.1.0-beta.3
  - @cssdoc/embedded@1.1.0-beta.3
  - @cssdoc/embedded-estree@1.1.0-beta.3
  - @cssdoc/index@1.1.0-beta.3
  - @cssdoc/lint-core@1.1.0-beta.3
  - @cssdoc/providers@1.1.0-beta.3
  - @cssdoc/regex@1.1.0-beta.3
  - @cssdoc/rules@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- Updated dependencies [[`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af)]:
  - @cssdoc/config@1.1.0-beta.2
  - @cssdoc/core@1.1.0-beta.2
  - @cssdoc/providers@1.1.0-beta.2
  - @cssdoc/dialects@1.1.0-beta.2
  - @cssdoc/embedded@1.1.0-beta.2
  - @cssdoc/embedded-estree@1.1.0-beta.2
  - @cssdoc/index@1.1.0-beta.2
  - @cssdoc/lint-core@1.1.0-beta.2
  - @cssdoc/regex@1.1.0-beta.2
  - @cssdoc/rules@1.1.0-beta.2

## 1.1.0-beta.1

### Minor Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Use interpolation boundaries for embedded CSS hover and definition. Unresolved selectors without a
  stable class prefix no longer produce invented hover or definition targets.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Resolve finite string-literal props-function interpolations in configured TypeScript projects,
  including unsaved imported-type edits.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Resolve supported JavaScript interpolations in the standalone server and VS Code bundle using
  host-appropriate parsers.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Respect embedded interpolation boundaries in editor indexing and diagnostics. Avoid reporting
  unresolved interpolated structure selectors as definitively unknown.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow language-service hosts to inject parser-backed interpolation analysis for open documents.
  Incomplete JavaScript falls back to scanner-only analysis with a diagnostic.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Follow same-file component selector interpolations in standalone embedded JavaScript documents.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Show documentation and definitions for resolved CSS-in-JavaScript selector interpolations in project editor sessions.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep embedded CSS records within their own stylesheet regions across parsing, indexing, linting,
  and editor features. This prevents unrelated later templates or style blocks from supplying facts
  to an earlier record.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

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

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Describe block tags that also serve as header metadata in the canonical tag vocabulary. Scope
  TextMate tag matches to doc-comment header positions so prose mentions remain prose, and include
  the leading `@` in language-server semantic tag spans.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Offer completion, hover, and definition for owner-qualified part modifier subjects.

- [#134](https://github.com/thedannywahl/cssdoc/pull/134) [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d) - Preserve qualified part-modifier relationship targets and show their guidance in authoring hovers.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Navigate from a qualified `@pseudo` subject to its owning CSS rule.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Complete qualified `@pseudo` subjects from CSS-backed part pseudo-elements.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Show the CSS selector, owner, alias, and description when hovering a qualified `@pseudo` subject.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Complete, inspect, and navigate CSS-backed part-state subjects in editor comments.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Derive header-metadata block tags from the canonical vocabulary. Align valid undivided header
  arguments, dividers, and metadata highlighting across provider-backed tokenizers. Keep metadata
  payloads distinct from inline-link content.
- Updated dependencies [[`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2b1562c`](https://github.com/thedannywahl/cssdoc/commit/2b1562c6e017dc7e1471dd3528b918995d30f501), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d), [`305bd24`](https://github.com/thedannywahl/cssdoc/commit/305bd241b60a5a9b7b41aea471e4d64ee8003ac6), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`afa1f0b`](https://github.com/thedannywahl/cssdoc/commit/afa1f0b2c57ea8ae20e8d9ac3f689bf8bc99c13f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/core@1.1.0-beta.1
  - @cssdoc/index@1.1.0-beta.1
  - @cssdoc/providers@1.1.0-beta.1
  - @cssdoc/config@1.1.0-beta.1
  - @cssdoc/embedded-estree@1.1.0-beta.1
  - @cssdoc/embedded@1.1.0-beta.1
  - @cssdoc/lint-core@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1
  - @cssdoc/rules@1.1.0-beta.1
  - @cssdoc/dialects@1.1.0-beta.1

## 1.0.0

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

- [#72](https://github.com/thedannywahl/cssdoc/pull/72) [`aafafeb`](https://github.com/thedannywahl/cssdoc/commit/aafafebc59e1cbfafade31dd4014441cf600bd94) - Exclude selected directories from automatic editor configuration discovery and wait for workspace
  settings before the initial scan. Configs governing open documents or indexed files still apply.
- Updated dependencies [[`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/core@1.0.0
  - @cssdoc/config@1.0.0
  - @cssdoc/dialects@1.0.0
  - @cssdoc/embedded@1.0.0
  - @cssdoc/index@1.0.0
  - @cssdoc/lint-core@1.0.0
  - @cssdoc/providers@1.0.0
  - @cssdoc/regex@1.0.0
  - @cssdoc/rules@1.0.0

## 1.0.0-rc.2

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/dialects@1.0.0-rc.2
  - @cssdoc/embedded@1.0.0-rc.2
  - @cssdoc/index@1.0.0-rc.2
  - @cssdoc/lint-core@1.0.0-rc.2
  - @cssdoc/providers@1.0.0-rc.2
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/rules@1.0.0-rc.2
  - @cssdoc/core@1.0.0-rc.2
  - @cssdoc/config@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- [#72](https://github.com/thedannywahl/cssdoc/pull/72) [`aafafeb`](https://github.com/thedannywahl/cssdoc/commit/aafafebc59e1cbfafade31dd4014441cf600bd94) - Exclude selected directories from automatic editor configuration discovery and wait for workspace
  settings before the initial scan. Configs governing open documents or indexed files still apply.
- Updated dependencies []:
  - @cssdoc/config@1.0.0-rc.1
  - @cssdoc/core@1.0.0-rc.1
  - @cssdoc/dialects@1.0.0-rc.1
  - @cssdoc/embedded@1.0.0-rc.1
  - @cssdoc/index@1.0.0-rc.1
  - @cssdoc/lint-core@1.0.0-rc.1
  - @cssdoc/providers@1.0.0-rc.1
  - @cssdoc/regex@1.0.0-rc.1
  - @cssdoc/rules@1.0.0-rc.1
