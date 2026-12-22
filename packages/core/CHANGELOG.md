# @cssdoc/core

## 2.0.0-rc.1

### Patch Changes

- [#195](https://github.com/thedannywahl/cssdoc/pull/195) [`15bdd86`](https://github.com/thedannywahl/cssdoc/commit/15bdd8653176f7bbeed12330e90805a3b5ebe2df) - Advance the 2.0 prerelease to RC1 after successful downstream migrations. This candidate introduces no package API or runtime behavior changes relative to beta.1.
- Updated dependencies []:
  - @cssdoc/regex@2.0.0-rc.1
  - @cssdoc/rules@2.0.0-rc.1
  - @cssdoc/spec@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0) - Clarify CSS-backed modifier validation and legacy relationship migration without changing their behavior.
- Updated dependencies [[`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe)]:
  - @cssdoc/regex@2.0.0-beta.1
  - @cssdoc/rules@2.0.0-beta.1
  - @cssdoc/spec@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- [#168](https://github.com/thedannywahl/cssdoc/pull/168) [`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec) - Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.

- Fix RC3 release findings for interpolation ranges, custom-block projection, composition merges,
  deterministic emitter sorting, TextMate boundaries, CLI invalidation, and portable output paths.
- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.3
  - @cssdoc/rules@1.1.0-rc.3
  - @cssdoc/spec@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- [#168](https://github.com/thedannywahl/cssdoc/pull/168) [`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec) - Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.
- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.2
  - @cssdoc/rules@1.1.0-rc.2
  - @cssdoc/spec@1.1.0-rc.2

## 1.1.0-rc.1

### Patch Changes

- [#163](https://github.com/thedannywahl/cssdoc/pull/163) [`13acccb`](https://github.com/thedannywahl/cssdoc/commit/13acccb258377ddb6604971dcf2066e3acbf658e) - Recognize documented wildcard modifier families backed by concrete CSS selectors.
- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.1
  - @cssdoc/rules@1.1.0-rc.1
  - @cssdoc/spec@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.1.0-beta.3
  - @cssdoc/rules@1.1.0-beta.3
  - @cssdoc/spec@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- [#152](https://github.com/thedannywahl/cssdoc/pull/152) [`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af) - Fix explicit optional part states and exclude generated provider CSS from default workspace discovery.
- Updated dependencies []:
  - @cssdoc/regex@1.1.0-beta.2
  - @cssdoc/rules@1.1.0-beta.2
  - @cssdoc/spec@1.1.0-beta.2

## 1.1.0-beta.1

### Minor Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow documentation and validation of interpolated part families using a trailing wildcard.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Propagate declared custom properties from uniquely resolved CSS composition templates in complete
  projects. Record their source-qualified composition chains and omit properties with unavailable or
  private origins from public projections.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose source locations for declarations with unresolved interpolated values, without reporting
  masked property names or values.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Carry interpolation ranges through embedded parsing and linting, and avoid inferring custom-property
  values or references from dynamic declarations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose unresolved custom-property assignment sites without treating masked values as CSS facts.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep embedded CSS records within their own stylesheet regions across parsing, indexing, linting,
  and editor features. This prevents unrelated later templates or style blocks from supplying facts
  to an earlier record.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept finite string alternatives in interpolation ranges and derive concrete class-based parts and
  modifiers. Keep a conservative family for invalid alternatives, potentially correlated sets, or
  expansion exceeding the bounded selector limit.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent interpolated exact attribute modifier values as documented wildcard families, while
  keeping literal stars and attribute operators distinct from those families.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent interpolated class modifiers as wildcard families and resolve concrete usages to their
  exact modifier before falling back to a family.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent interpolated part classes as wildcard families and match concrete part usages against them.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Preserve static BEM parts and match dynamic families of their modifiers.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept caller-resolved literal interpolations for class selector analysis while retaining source
  spans and conservatively masking unresolved or invalid syntax.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Discover states on CSS-backed parts and preserve their owner-aware descriptions and privacy.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent source-qualified selector contexts derived from same-file host interpolation references.
  Public projections omit contexts whose target cannot be established as public.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Identify direct local record interpolations in standalone CSS selector positions.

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

### Patch Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Derive attribute modifiers from actual selector attributes and use the owning scope for their source
  locations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Derive BEM parts from selector classes, including escaped identifiers, and avoid treating attribute
  values as parts or source locations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Derive chained modifiers from CSS class selectors, including escaped names, rather than matching
  selector-like text inside attribute values.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Discover uniquely owned chained and attribute modifiers on CSS-backed parts.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid deriving at-rule facts from dynamic preludes and custom-function results.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid inferring a record's base class from an interpolated selector.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid creating custom-property registrations from interpolated `@property` names.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid inventing concrete selector facts from unresolved interpolations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep embedded CSS property registrations within their stylesheet region.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Discover part-owned custom states with escaped CSS identifiers.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Recognize escaped suffix modifiers and retain source locations for escaped scoped part selectors.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Index CSS-backed part modifier source spans by owner and selector identity.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Resolve `@affects` sources against CSS-backed part modifiers.

- [#130](https://github.com/thedannywahl/cssdoc/pull/130) [`305bd24`](https://github.com/thedannywahl/cssdoc/commit/305bd241b60a5a9b7b41aea471e4d64ee8003ac6) - Attach authored descriptions and status metadata to CSS-backed BEM part modifiers.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Match inherited part modifier prose and privacy by owner and CSS selector identity.

- [#131](https://github.com/thedannywahl/cssdoc/pull/131) [`afa1f0b`](https://github.com/thedannywahl/cssdoc/commit/afa1f0b2c57ea8ae20e8d9ac3f689bf8bc99c13f) - Resolve and validate authored alias and replacement targets on CSS-backed part modifiers.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Validate part-qualified pseudo-element annotations and report missing or ambiguous surfaces.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Discover native pseudo-elements on CSS-backed parts and attach uniquely resolved `@pseudo` prose.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Add model and public-projection support for part-owned pseudo-element descriptions and inheritance.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Index source locations for part-owned pseudo-elements by their CSS identities.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Preserve part-qualified pseudo-element subjects and documentation names during comment parsing.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Validate part-qualified CSS state annotations and locate undocumented states at their CSS rules.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Resolve part-qualified CSS state references against their owning CSS-backed surfaces.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Support owner-qualified annotations and effect sources for CSS-backed part modifiers.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Derive header-metadata block tags from the canonical vocabulary. Align valid undivided header
  arguments, dividers, and metadata highlighting across provider-backed tokenizers. Keep metadata
  payloads distinct from inline-link content.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Reject separated selectors as part-qualified state subjects.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Render part-owned modifiers with their owners, selectors, and public documentation.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Render part-owned pseudo-elements with their CSS selectors, owners, documentation names, and prose.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Extract scoped parts from selector nodes, including escaped class names, without treating attribute values or nested pseudo-class arguments as parts.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Derive suffix modifiers from CSS selector nodes, including escaped class names, and avoid treating
  attribute text as a modifier or its source location.
- Updated dependencies [[`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/spec@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1
  - @cssdoc/rules@1.1.0-beta.1

## 1.0.0

### Major Changes

- [#106](https://github.com/thedannywahl/cssdoc/pull/106) [`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd) - Promote the serialized model format to stable `1.0.0`. Regenerate provider models created by RC.2
  or earlier before loading them with this release.

### Minor Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

### Patch Changes

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/regex@1.0.0
  - @cssdoc/rules@1.0.0
  - @cssdoc/spec@1.0.0

## 1.0.0-rc.2

### Minor Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

### Patch Changes

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/rules@1.0.0-rc.2
  - @cssdoc/spec@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.0.0-rc.1
  - @cssdoc/rules@1.0.0-rc.1
  - @cssdoc/spec@1.0.0-rc.1
