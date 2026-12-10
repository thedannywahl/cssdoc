# @cssdoc/config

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
