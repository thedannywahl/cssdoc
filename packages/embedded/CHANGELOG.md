# @cssdoc/embedded

## 2.0.0-rc.1

### Patch Changes

- Updated dependencies [[`15bdd86`](https://github.com/thedannywahl/cssdoc/commit/15bdd8653176f7bbeed12330e90805a3b5ebe2df)]:
  - @cssdoc/core@2.0.0-rc.1
  - @cssdoc/dialects@2.0.0-rc.1
  - @cssdoc/lint-core@2.0.0-rc.1
  - @cssdoc/regex@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- Updated dependencies [[`dcb94a9`](https://github.com/thedannywahl/cssdoc/commit/dcb94a9c9e58ffd7fcbb5155fa663b2aff33ebb0), [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe)]:
  - @cssdoc/core@2.0.0-beta.1
  - @cssdoc/dialects@2.0.0-beta.1
  - @cssdoc/lint-core@2.0.0-beta.1
  - @cssdoc/regex@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- Fix RC3 release findings for interpolation ranges, custom-block projection, composition merges,
  deterministic emitter sorting, TextMate boundaries, CLI invalidation, and portable output paths.
- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec), `2541dfe`]:
  - @cssdoc/core@1.1.0-rc.3
  - @cssdoc/dialects@1.1.0-rc.3
  - @cssdoc/lint-core@1.1.0-rc.3
  - @cssdoc/regex@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- Updated dependencies [[`b88e44f`](https://github.com/thedannywahl/cssdoc/commit/b88e44f0ba69bc6dc75c93349e41e29646b3caec)]:
  - @cssdoc/core@1.1.0-rc.2
  - @cssdoc/dialects@1.1.0-rc.2
  - @cssdoc/lint-core@1.1.0-rc.2
  - @cssdoc/regex@1.1.0-rc.2

## 1.1.0-rc.1

### Patch Changes

- Updated dependencies [[`13acccb`](https://github.com/thedannywahl/cssdoc/commit/13acccb258377ddb6604971dcf2066e3acbf658e)]:
  - @cssdoc/core@1.1.0-rc.1
  - @cssdoc/dialects@1.1.0-rc.1
  - @cssdoc/lint-core@1.1.0-rc.1
  - @cssdoc/regex@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @cssdoc/core@1.1.0-beta.3
  - @cssdoc/dialects@1.1.0-beta.3
  - @cssdoc/lint-core@1.1.0-beta.3
  - @cssdoc/regex@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- Updated dependencies [[`fc6e66f`](https://github.com/thedannywahl/cssdoc/commit/fc6e66f99d1d7a1dd7f835a57bf2c28516b275af)]:
  - @cssdoc/core@1.1.0-beta.2
  - @cssdoc/dialects@1.1.0-beta.2
  - @cssdoc/lint-core@1.1.0-beta.2
  - @cssdoc/regex@1.1.0-beta.2

## 1.1.0-beta.1

### Minor Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow source-based emitters to resolve embedded CSS interpolations through a caller-supplied resolver.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep embedded CSS records within their own stylesheet regions across parsing, indexing, linting,
  and editor features. This prevents unrelated later templates or style blocks from supplying facts
  to an earlier record.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose embedded CSS region ranges alongside interpolation projections for host integrations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose a lookup for scanner-owned interpolation ranges by source span.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept finite string alternatives in interpolation ranges and derive concrete class-based parts and
  modifiers. Keep a conservative family for invalid alternatives, potentially correlated sets, or
  expansion exceeding the bounded selector limit.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept an injected interpolation resolver for embedded parsing, recovery, and linting without adding
  a host parser dependency.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent interpolated class modifiers as wildcard families and resolve concrete usages to their
  exact modifier before falling back to a family.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Represent interpolated part classes as wildcard families and match concrete part usages against them.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept caller-resolved literal interpolations for class selector analysis while retaining source
  spans and conservatively masking unresolved or invalid syntax.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Accept parser-backed JavaScript template discovery when parsing embedded CSS sources.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Allow project loaders to apply injected scanners and interpolation resolvers to embedded sources.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Expose source ranges and statement classifications alongside embedded CSS projections.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Apply optional host template binding metadata when parsing direct JavaScript sources and emitting documentation.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Add the opt-in `undocumented-template-selector` rule for unambiguously undocumented local component templates used as CSS selectors in parser-backed JavaScript hosts.

### Patch Changes

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid deriving at-rule facts from dynamic preludes and custom-function results.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid inferring a record's base class from an interpolated selector.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Carry interpolation ranges through embedded parsing and linting, and avoid inferring custom-property
  values or references from dynamic declarations.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid creating custom-property registrations from interpolated `@property` names.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Avoid inventing concrete selector facts from unresolved interpolations.

- [#129](https://github.com/thedannywahl/cssdoc/pull/129) [`2b1562c`](https://github.com/thedannywahl/cssdoc/commit/2b1562c6e017dc7e1471dd3528b918995d30f501) - Parse JavaScript CSS templates with escaped whitespace outside strings and comments without shifting source positions.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep braces inside JavaScript comments from ending embedded CSS interpolation masks.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep scanner-detected interpolations when callers supply additional ranges.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Keep standalone CSS-in-JS interpolations from joining the following CSS rule in projected source.
- Updated dependencies [[`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`305bd24`](https://github.com/thedannywahl/cssdoc/commit/305bd241b60a5a9b7b41aea471e4d64ee8003ac6), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`afa1f0b`](https://github.com/thedannywahl/cssdoc/commit/afa1f0b2c57ea8ae20e8d9ac3f689bf8bc99c13f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728), [`9550d27`](https://github.com/thedannywahl/cssdoc/commit/9550d273959d0eba3cf8795f49be72df30f349d3), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/core@1.1.0-beta.1
  - @cssdoc/lint-core@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1
  - @cssdoc/dialects@1.1.0-beta.1

## 1.0.0

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`9e5ba79`](https://github.com/thedannywahl/cssdoc/commit/9e5ba792289a7fd0ba2c7a3c5641ec8dfb3734fd), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/core@1.0.0
  - @cssdoc/dialects@1.0.0
  - @cssdoc/lint-core@1.0.0
  - @cssdoc/regex@1.0.0

## 1.0.0-rc.2

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`f2886bd`](https://github.com/thedannywahl/cssdoc/commit/f2886bdf1ca3b1d2ddf169100ccd30a55c1cb75b), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/dialects@1.0.0-rc.2
  - @cssdoc/lint-core@1.0.0-rc.2
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/core@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/core@1.0.0-rc.1
  - @cssdoc/dialects@1.0.0-rc.1
  - @cssdoc/lint-core@1.0.0-rc.1
  - @cssdoc/regex@1.0.0-rc.1
