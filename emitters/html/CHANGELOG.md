# @cssdoc/html

## 2.0.0-rc.1

### Patch Changes

- Updated dependencies [[`15bdd86`](https://github.com/thedannywahl/cssdoc/commit/15bdd8653176f7bbeed12330e90805a3b5ebe2df)]:
  - @cssdoc/core@2.0.0-rc.1
  - @cssdoc/embedded@2.0.0-rc.1
  - @cssdoc/index@2.0.0-rc.1
  - @cssdoc/regex@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`9b4eda8`](https://github.com/thedannywahl/cssdoc/commit/9b4eda8243e38baa39286dc234cd49b6dd563897) - Require the active tag configuration when projecting inline tags in custom blocks, so custom aliases
  cannot bypass private-link projection.
- Updated dependencies [[`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0), [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe), [`9b4eda8`](https://github.com/thedannywahl/cssdoc/commit/9b4eda8243e38baa39286dc234cd49b6dd563897)]:
  - @cssdoc/core@2.0.0-beta.1
  - @cssdoc/embedded@2.0.0-beta.1
  - @cssdoc/index@2.0.0-beta.1
  - @cssdoc/regex@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- [#168](https://github.com/thedannywahl/cssdoc/pull/168) [`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec) - Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.

- Fix RC3 release findings for interpolation ranges, custom-block projection, composition merges,
  deterministic emitter sorting, TextMate boundaries, CLI invalidation, and portable output paths.
- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec), `2541dfe`]:
  - @cssdoc/core@1.1.0-rc.3
  - @cssdoc/embedded@1.1.0-rc.3
  - @cssdoc/index@1.1.0-rc.3
  - @cssdoc/regex@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- [#168](https://github.com/thedannywahl/cssdoc/pull/168) [`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec) - Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.
- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec)]:
  - @cssdoc/core@1.1.0-rc.2
  - @cssdoc/embedded@1.1.0-rc.2
  - @cssdoc/index@1.1.0-rc.2
  - @cssdoc/regex@1.1.0-rc.2

## 1.1.0-rc.1

### Patch Changes

- Updated dependencies [[`13acccb`](https://github.com/thedannywahl/cssdoc/commit/13acccb258377ddb6604971dcf2066e3acbf658e)]:
  - @cssdoc/core@1.1.0-rc.1
  - @cssdoc/embedded@1.1.0-rc.1
  - @cssdoc/index@1.1.0-rc.1
  - @cssdoc/regex@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @cssdoc/core@1.1.0-beta.3
  - @cssdoc/embedded@1.1.0-beta.3
  - @cssdoc/index@1.1.0-beta.3
  - @cssdoc/regex@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- Updated dependencies [[`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af)]:
  - @cssdoc/core@1.1.0-beta.2
  - @cssdoc/embedded@1.1.0-beta.2
  - @cssdoc/index@1.1.0-beta.2
  - @cssdoc/regex@1.1.0-beta.2

## 1.1.0-beta.1

### Minor Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow source-based emitters to resolve embedded CSS interpolations through a caller-supplied resolver.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept parser-backed JavaScript template discovery when parsing embedded CSS sources.

- [#128](https://github.com/thedannywahl/cssdoc/pull/128) [`4cc4988`](https://github.com/thedannywahl/cssdoc/commit/4cc4988054da398f245474eacbf52311305209b0) - Add projected document, index, and record-section rendering hooks to standalone HTML output.

- [#128](https://github.com/thedannywahl/cssdoc/pull/128) [`4cc4988`](https://github.com/thedannywahl/cssdoc/commit/4cc4988054da398f245474eacbf52311305209b0) - Add semantic landmarks, accessible table labeling, responsive table scrolling, and modern CSS enhancements to standalone HTML output.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent source-qualified selector contexts derived from same-file host interpolation references.
  Public projections omit contexts whose target cannot be established as public.

- [#128](https://github.com/thedannywahl/cssdoc/pull/128) [`4cc4988`](https://github.com/thedannywahl/cssdoc/commit/4cc4988054da398f245474eacbf52311305209b0) - Add versioned inline HTML themes and validated BCP 47 document language options to the record,
  index, and build APIs. Expose stable `cssdoc-` styling hooks and section anchors while preserving
  the default language and standalone output model.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Apply optional host template binding metadata when parsing direct JavaScript sources and emitting documentation.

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

### Patch Changes

- [#135](https://github.com/thedannywahl/cssdoc/pull/135) [`1a26f3b`](https://github.com/thedannywahl/cssdoc/commit/1a26f3ba33049c454a8a56ee498c5e3d25962495) - Contain visually hidden captions at narrow widths and reduce background transparency when requested.

- [#134](https://github.com/thedannywahl/cssdoc/pull/134) [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d) - Preserve qualified part-modifier relationship targets and show their guidance in authoring hovers.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Resolve and render targeted deprecation and alias guidance for CSS-backed part modifiers.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Render part-owned modifiers with their owners, selectors, and public documentation.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Render part-owned pseudo-elements with their CSS selectors, owners, documentation names, and prose.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Render part-owned CSS states with their CSS selectors, owners, and public descriptions.
- Updated dependencies [[`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2b1562c`](https://github.com/thedannywahl/cssdoc/commit/2b1562c6e017dc7e1471dd3528b918995d30f501), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`305bd24`](https://github.com/thedannywahl/cssdoc/commit/305bd241b60a5a9b7b41aea471e4d64ee8003ac6), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`5064a52`](https://github.com/thedannywahl/cssdoc/commit/5064a52aeb607d90dd13fb3e1b6740e2d3db466d), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`afa1f0b`](https://github.com/thedannywahl/cssdoc/commit/afa1f0b2c57ea8ae20e8d9ac3f689bf8bc99c13f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/core@1.1.0-beta.1
  - @cssdoc/index@1.1.0-beta.1
  - @cssdoc/embedded@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1

## 1.0.0

### Patch Changes

- [#106](https://github.com/thedannywahl/cssdoc/pull/106) [`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd) - Update transitive runtime dependencies: `fast-wrap-ansi` for the CLI and
  `mdast-util-to-markdown` for the HTML emitter.

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

- [#93](https://github.com/thedannywahl/cssdoc/pull/93) [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b) - Update the HTML serializer dependency to 9.0.7.
- Updated dependencies [[`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/core@1.0.0
  - @cssdoc/embedded@1.0.0
  - @cssdoc/index@1.0.0
  - @cssdoc/regex@1.0.0

## 1.0.0-rc.2

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

- [#93](https://github.com/thedannywahl/cssdoc/pull/93) [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b) - Update the HTML serializer dependency to 9.0.7.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/embedded@1.0.0-rc.2
  - @cssdoc/index@1.0.0-rc.2
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/core@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/core@1.0.0-rc.1
  - @cssdoc/embedded@1.0.0-rc.1
  - @cssdoc/index@1.0.0-rc.1
  - @cssdoc/regex@1.0.0-rc.1
