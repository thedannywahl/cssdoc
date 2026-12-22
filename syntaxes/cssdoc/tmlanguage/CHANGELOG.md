# @cssdoc/tmlanguage

## 2.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@2.0.0-rc.1
  - @cssdoc/spec@2.0.0-rc.1

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Patch Changes

- Updated dependencies [[`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe)]:
  - @cssdoc/regex@2.0.0-beta.1
  - @cssdoc/spec@2.0.0-beta.1

## 1.1.0-rc.3

### Patch Changes

- Fix RC3 release findings for interpolation ranges, custom-block projection, composition merges,
  deterministic emitter sorting, TextMate boundaries, CLI invalidation, and portable output paths.
- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.3
  - @cssdoc/spec@1.1.0-rc.3

## 1.1.0-rc.2

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.2
  - @cssdoc/spec@1.1.0-rc.2

## 1.1.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.1.0-rc.1
  - @cssdoc/spec@1.1.0-rc.1

## 1.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.1.0-beta.3
  - @cssdoc/spec@1.1.0-beta.3

## 1.1.0-beta.2

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.1.0-beta.2
  - @cssdoc/spec@1.1.0-beta.2

## 1.1.0-beta.1

### Patch Changes

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Describe block tags that also serve as header metadata in the canonical tag vocabulary. Scope
  TextMate tag matches to doc-comment header positions so prose mentions remain prose, and include
  the leading `@` in language-server semantic tag spans.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope complete TextMate subjects and prose dividers for modifier, property, state, and affects headers.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope bracketed attribute-reflected values in TextMate CSS-state headers.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope record opener and memberOf values with their prose dividers in the TextMate fallback.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Recover following block-tag scopes after incomplete header metadata.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Tokenize named annotation references and scope their subjects and prose dividers consistently.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Derive header-metadata block tags from the canonical vocabulary. Align valid undivided header
  arguments, dividers, and metadata highlighting across provider-backed tokenizers. Keep metadata
  payloads distinct from inline-link content.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope nested query preludes in selected built-in TextMate headers.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope single-token selector and name subjects in selected built-in TextMate headers.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope complete comma-separated `@token` and `@member` headers in TextMate.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope simple built-in header arguments and prose dividers separately in the TextMate fallback.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Scope dividers on valid description-only TextMate headers without inventing arguments.

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Avoid scoping an empty `@extends` divider as a reference in the TextMate fallback.
- Updated dependencies [[`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f), [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b), [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728)]:
  - @cssdoc/spec@1.1.0-beta.1
  - @cssdoc/regex@1.1.0-beta.1

## 1.0.0

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#97](https://github.com/thedannywahl/cssdoc/pull/97) [`95de887`](https://github.com/thedannywahl/cssdoc/commit/95de887a391d9dd433f313ec11b7ec7429e74181) - Build the TextMate grammar packages and their workspace dependencies before regenerating grammar JSON.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/regex@1.0.0
  - @cssdoc/spec@1.0.0

## 1.0.0-rc.2

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#97](https://github.com/thedannywahl/cssdoc/pull/97) [`95de887`](https://github.com/thedannywahl/cssdoc/commit/95de887a391d9dd433f313ec11b7ec7429e74181) - Build the TextMate grammar packages and their workspace dependencies before regenerating grammar JSON.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.
- Updated dependencies [[`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5), [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6)]:
  - @cssdoc/regex@1.0.0-rc.2
  - @cssdoc/spec@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies []:
  - @cssdoc/regex@1.0.0-rc.1
  - @cssdoc/spec@1.0.0-rc.1
