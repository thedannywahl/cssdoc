# Evaluate a cssdoc-specific TypeScript content mapper

Tracking issue: [#184](https://github.com/thedannywahl/cssdoc/issues/184)

## Context

`@cssdoc/embedded` already projects embedded CSS while preserving UTF-16 offsets, and the language
server enriches interpolations through the checker. A TypeScript content mapper supplies a
TypeScript view; it doesn't automatically provide CSS diagnostics or replace the existing LSP.
No additional concrete product requirement was established for a cssdoc-specific mapper.

## Plan

1. Define a specific user-facing host or CSS Modules use case and its diagnostic and navigation
   consumers. Compare it with the existing embedded scanner, providers, and language server.
2. Specify the virtual TypeScript model, source mappings, ownership, and behavior for overlapping,
   unsupported, malformed, and incomplete regions before writing a mapper.
3. If the use case remains compelling, build an isolated prototype with tests for UTF-16 positions,
   diagnostics, navigation, incremental edits, invalid input, and error propagation. Measure
   compatibility, performance, and duplication of the existing mapping path.
4. Review executable-code and dependency trust boundaries. Ship only after a documented product
   need, compatibility review, and explicit approval for external mapper execution.

## Exit

Record a bounded, approved implementation proposal or keep the existing architecture unchanged.
