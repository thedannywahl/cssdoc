# @cssdoc/spec

## 2.0.0-rc.1

No changes in this release.

## 2.0.0-beta.1

### Major Changes

- [#188](https://github.com/thedannywahl/cssdoc/pull/188) [`f492fb6`](https://github.com/thedannywahl/cssdoc/commit/f492fb67c56407a07fde58a235fac6cf61c243fe) - Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

## 1.1.0-rc.3

No changes in this release.

## 1.1.0-rc.2

No changes in this release.

## 1.1.0-rc.1

No changes in this release.

## 1.1.0-beta.3

No changes in this release.

## 1.1.0-beta.2

No changes in this release.

## 1.1.0-beta.1

### Minor Changes

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Describe block tags that also serve as header metadata in the canonical tag vocabulary. Scope
  TextMate tag matches to doc-comment header positions so prose mentions remain prose, and include
  the leading `@` in language-server semantic tag spans.

- [#121](https://github.com/thedannywahl/cssdoc/pull/121) [`3c4bcbd`](https://github.com/thedannywahl/cssdoc/commit/3c4bcbd4d2ab4f5d3df7c68cc045bb86add07728) - Describe wildcard part and modifier families, including bare chained classes, in the formal grammar.

### Patch Changes

- [#123](https://github.com/thedannywahl/cssdoc/pull/123) [`55ecdd0`](https://github.com/thedannywahl/cssdoc/commit/55ecdd09d04291fb8960580ca31756c2c81bbd3f) - Tokenize named annotation references and scope their subjects and prose dividers consistently.

- [#132](https://github.com/thedannywahl/cssdoc/pull/132) [`2949da7`](https://github.com/thedannywahl/cssdoc/commit/2949da7da774760af75fc5eac2c0b18fcf89562b) - Preserve part-qualified pseudo-element subjects and documentation names during comment parsing.

## 1.0.0

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

## 1.0.0-rc.2

### Patch Changes

- [#96](https://github.com/thedannywahl/cssdoc/pull/96) [`ca7ae12`](https://github.com/thedannywahl/cssdoc/commit/ca7ae12250653e5c311e8439805739f5dfecf1b5) - Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- [#100](https://github.com/thedannywahl/cssdoc/pull/100) [`8ac1bcc`](https://github.com/thedannywahl/cssdoc/commit/8ac1bccad12ce25fd8cc67376e446c93ec562ad6) - Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

## 1.0.0-rc.1

No changes in this release.
