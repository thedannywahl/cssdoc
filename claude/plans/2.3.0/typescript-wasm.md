# Evaluate the experimental TypeScript WASM compiler

Tracking issue: [#179](https://github.com/thedannywahl/cssdoc/issues/179)

## Context

The experimental TypeScript WASM package is distinct from stable ES2026. No approved browser or
VS Code web compiler product requirement was established during the TypeScript sweep.

## Plan

1. Define an approved browser or web-extension use case and compare it with the existing native
   compiler, browser tooling, and language-server architecture.
2. Review package provenance, version support, licensing, execution and dependency trust, and
   runtime/bundler requirements before an isolated prototype. Don't add it to production or CI
   merely to trial the technology.
3. Measure download and bundle sizes, initialization, performance, memory, worker/resource
   lifetime, error handling, and diagnostics/navigation parity on supported minimum browsers.
4. Adopt only after the use case, security review, measurable tradeoffs, and compatibility are
   approved. Add relevant integration tests, docs, and Changesets for consumer-facing changes.

## Exit

Provide a reproducible go/no-go decision; retain the current architecture if evidence is lacking.
