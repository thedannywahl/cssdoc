# Changelog

All notable changes to the cssdoc packages are recorded here. New entries are generated from
[Changesets](https://github.com/changesets/changesets) at release time (`vp run release`).
Public npm packages share one version; historical entries retain their original format.

## v2.0.0-rc.1

### Fixes

- Advance the 2.0 prerelease to RC1 after successful downstream migrations. This candidate introduces no package API or runtime behavior changes relative to beta.1.

## v2.0.0-beta.1

### Breaking changes

- Require Node.js 26.15.1 or later. Upgrade existing Node 26 installations to a patched release
  before updating cssdoc to address the Node.js JSON.parse security vulnerability CVE-2026-143945.

### Fixes

- Move the language-server checker to TypeScript 7's project and compiler APIs.

- Report cross-realm errors from project-source callbacks consistently with provider errors.

- Report cross-realm provider errors using their message, consistent with errors from the current realm.

- Dispose TypeScript compiler snapshots when project creation fails unexpectedly.

- Handle absolute lint inputs on Windows when they are on a different drive than the working directory.

- Simplify Markdown decorator metadata rendering without changing output.

- Clarify CSS-backed modifier validation and legacy relationship migration without changing their behavior.

- Simplify declaration ownership detection while preserving exported and ambiguous binding handling.

- Simplify scoped document refresh selection without changing language-server behavior.

- Require the active tag configuration when projecting inline tags in custom blocks, so custom aliases
  cannot bypass private-link projection.

## v1.1.0-rc.3

### Fixes

- Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.

- Fix RC3 release findings for interpolation ranges, custom-block projection, composition merges,
  deterministic emitter sorting, TextMate boundaries, CLI invalidation, and portable output paths.

## v1.1.0-rc.2

### Fixes

- Identify concrete modifiers covered by documented wildcard families in generated references, and
  recognize part-owned families when checking their concrete modifiers.

## v1.1.0-rc.1

### Features

- Publish a versioned schema describing decoded `.cssdocignore` text.

### Fixes

- Recognize documented wildcard modifier families backed by concrete CSS selectors.

## v1.1.0-beta.3

### Fixes

- Respect Git and cssdoc ignore files during implicit project source discovery.

- Report lint inputs that select no files and allow intentionally ignored inputs with `--no-ignore`.

## v1.1.0-beta.2

### Fixes

- Fix explicit optional part states and exclude generated provider CSS from default workspace discovery.

## v1.1.0-beta.1

### Features

- Allow documentation and validation of interpolated part families using a trailing wildcard.

- Use interpolation boundaries for embedded CSS hover and definition. Unresolved selectors without a
  stable class prefix no longer produce invented hover or definition targets.

- Describe block tags that also serve as header metadata in the canonical tag vocabulary. Scope
  TextMate tag matches to doc-comment header positions so prose mentions remain prose, and include
  the leading `@` in language-server semantic tag spans.

- Resolve finite string-literal props-function interpolations in configured TypeScript projects,
  including unsaved imported-type edits.

- Expose the actual exported names of discovered CSS template bindings, including aliases and default exports.

- Parse JavaScript hosts and resolve supported local interpolations while linting. Use
  `--no-resolve-interpolations` to retain scanner-only behavior.

- Respect dynamic interpolation boundaries when linting embedded CSS.

- Propagate declared custom properties from uniquely resolved CSS composition templates in complete
  projects. Record their source-qualified composition chains and omit properties with unavailable or
  private origins from public projections.

- Treat concrete part classes as documented when a described dynamic part family covers them.

- Expose source locations for declarations with unresolved interpolated values, without reporting
  masked property names or values.

- Carry interpolation ranges through embedded parsing and linting, and avoid inferring custom-property
  values or references from dynamic declarations.

- Expose unresolved custom-property assignment sites without treating masked values as CSS facts.

- Resolve supported JavaScript interpolations in the standalone server and VS Code bundle using
  host-appropriate parsers.

- Respect embedded interpolation boundaries in editor indexing and diagnostics. Avoid reporting
  unresolved interpolated structure selectors as definitively unknown.

- Allow language-service hosts to inject parser-backed interpolation analysis for open documents.
  Incomplete JavaScript falls back to scanner-only analysis with a diagnostic.

- Follow same-file component selector interpolations in standalone embedded JavaScript documents.

- Show documentation and definitions for resolved CSS-in-JavaScript selector interpolations in project editor sessions.

- Allow source-based emitters to resolve embedded CSS interpolations through a caller-supplied resolver.

- Add a parser-independent ESTree resolver for conservatively recognized module-scope string bindings.

- Keep embedded CSS records within their own stylesheet regions across parsing, indexing, linting,
  and editor features. This prevents unrelated later templates or style blocks from supplying facts
  to an earlier record.

- Expose embedded CSS region ranges alongside interpolation projections for host integrations.

- Add an ESLint preset that lints CSS-in-JavaScript doc comments using the existing JavaScript AST.

- Resolve safe string bindings even when they have non-CSS reads, while retaining conservative
  fallback for possible writes and shadowing.

- Expose unresolved import references from scanner-recognized CSS interpolations.

- Resolve safe lexical string bindings in functions and blocks without using them outside their scope.

- Expose conservative same-file template references for embedded CSS analysis.

- Add opt-in Babel and Oxc parser adapters for embedded interpolation resolution.

- Associate parsed embedded records with their named host templates.

- Identify unambiguous local record references from host template interpolation evidence.

- Recognize supported chained styled-template tags when discovering host symbols.

- Expose scanner-backed discovery of named styled and CSS template bindings.

- Link parser-backed imported component selectors across project sources and live document updates.

- Expose a lookup for scanner-owned interpolation ranges by source span.

- Apply parser-backed same-file component selector contexts when loading project sources.

- Accept finite string alternatives in interpolation ranges and derive concrete class-based parts and
  modifiers. Keep a conservative family for invalid alternatives, potentially correlated sets, or
  expansion exceeding the bounded selector limit.

- Expose conservative links from exported template names to their documented records.

- Collect parser-confirmed generated component roots without inventing a selector. `CssDocEntry.className`
  is now optional for these records; consumers should identify them by record or host binding instead.
  Explicit `@selector` values remain authoritative, and provider readers continue to accept 1.0 models.

- Accept an injected interpolation resolver for embedded parsing, recovery, and linting without adding
  a host parser dependency.

- Represent interpolated exact attribute modifier values as documented wildcard families, while
  keeping literal stars and attribute operators distinct from those families.

- Represent interpolated class modifiers as wildcard families and resolve concrete usages to their
  exact modifier before falling back to a family.

- Represent interpolated part classes as wildcard families and match concrete part usages against them.

- Preserve static BEM parts and match dynamic families of their modifiers.

- Identify imported template references in standalone CSS selector positions.

- Accept caller-resolved literal interpolations for class selector analysis while retaining source
  spans and conservatively masking unresolved or invalid syntax.

- Expose source-ranged same-file composition evidence for documented templates used as standalone
  statements, without treating value interpolations or component references as compositions.

- Accept parser-backed JavaScript template discovery when parsing embedded CSS sources.

- Include dynamic part families in HTML custom data with guidance that the wildcard isn't literal.

- Discover states on CSS-backed parts and preserve their owner-aware descriptions and privacy.

- Allow project loaders to apply injected scanners and interpolation resolvers to embedded sources.

- Preserve embedded interpolation boundaries when indexing configured project sources.

- Reuse unchanged source parses and template links in large projects, while releasing cached sources when projects or discovery results change.

- Add projected document, index, and record-section rendering hooks to standalone HTML output.

- Expose source ranges and statement classifications alongside embedded CSS projections.

- Accept validated 1.0 model snapshots as providers in 1.1 without weakening model validation.

- Apply imported selector contexts to all project sources in one pass.

- Add semantic landmarks, accessible table labeling, responsive table scrolling, and modern CSS enhancements to standalone HTML output.

- Allow project hosts to resolve imported template module aliases to portable source keys.

- Represent source-qualified selector contexts derived from same-file host interpolation references.
  Public projections omit contexts whose target cannot be established as public.

- Identify direct local record interpolations in standalone CSS selector positions.

- Provide scanner and interpolation resolver callbacks that share a parsed host source.

- Add a Node host adapter loader that selects Oxc with a Babel native-binding fallback.

- Resolve host-supplied template imports against documented exports using portable source keys.

- Expose the cached ESTree program from parser-backed embedded options for host integration.

- Associate imported template interpolations with their unambiguous documentation records.

- Expose parser-backed template import and export evidence for project linking.

- Expose unambiguous host template bindings in project record source metadata.

- Retain parser-backed evidence for imported standalone template statements alongside selector
  references, so project linking can resolve documented CSS compositions.

- Add versioned inline HTML themes and validated BCP 47 document language options to the record,
  index, and build APIs. Expose stable `cssdoc-` styling hooks and section anchors while preserving
  the default language and standalone output model.

- Apply optional host template binding metadata when parsing direct JavaScript sources and emitting documentation.

- Add configuration contracts for explicitly typed custom block tags. Private custom block
  occurrences are omitted from the legacy `customBlocks` projection.
  Typed custom-block value problems report through the `invalid-custom-block-value` rule.
  The language server completes enum and boolean values and permitted inline metadata, and shows
  the declared type and description on hover.
  Markdown, HTML, and LLM output include projected custom blocks and their validation states.
  Pass the active configuration to direct Markdown and HTML renderers when custom inline aliases
  appear in custom-block prose, so public projection can interpret links safely.
  Serialize typed custom blocks with `@cssdoc/json`; core's lite `toJson` rejects those snapshots
  because it doesn't include contract validation or source-aware link projection.

- Expose conservative same-file evidence for selector references to undocumented component templates.

- Add the opt-in `undocumented-template-selector` rule for unambiguously undocumented local component templates used as CSS selectors in parser-backed JavaScript hosts.

- Attach resolved imported component selector contexts to authoring records.

- Describe wildcard part and modifier families, including bare chained classes, in the formal grammar.

### Fixes

- Derive attribute modifiers from actual selector attributes and use the owning scope for their source
  locations.

- Derive BEM parts from selector classes, including escaped identifiers, and avoid treating attribute
  values as parts or source locations.

- Reuse unchanged template links in project loaders and relink affected importers after source changes.

- Derive chained modifiers from CSS class selectors, including escaped names, rather than matching
  selector-like text inside attribute values.

- Scope complete TextMate subjects and prose dividers for modifier, property, state, and affects headers.

- Discover uniquely owned chained and attribute modifiers on CSS-backed parts.

- Avoid deriving at-rule facts from dynamic preludes and custom-function results.

- Avoid inferring a record's base class from an interpolated selector.

- Avoid creating custom-property registrations from interpolated `@property` names.

- Avoid inventing concrete selector facts from unresolved interpolations.

- Keep embedded CSS property registrations within their stylesheet region.

- Discover part-owned custom states with escaped CSS identifiers.

- Recognize escaped suffix modifiers and retain source locations for escaped scoped part selectors.

- Parse JavaScript CSS templates with escaped whitespace outside strings and comments without shifting source positions.

- Scope bracketed attribute-reflected values in TextMate CSS-state headers.

- Scope record opener and memberOf values with their prose dividers in the TextMate fallback.

- Contain visually hidden captions at narrow widths and reduce background transparency when requested.

- Recover following block-tag scopes after incomplete header metadata.

- Index CSS-backed part modifier source spans by owner and selector identity.

- Keep braces inside JavaScript comments from ending embedded CSS interpolation masks.

- Tokenize named annotation references and scope their subjects and prose dividers consistently.

- Expose the Node adapter's host metadata callback in its TypeScript return type.

- Resolve `@affects` sources against CSS-backed part modifiers.

- Report missing deprecation guidance for CSS-backed part modifiers at the owning selector, and use
  the actual selector for suffix-convention modifier diagnostics and scaffolds.

- Attach authored descriptions and status metadata to CSS-backed BEM part modifiers.

- Offer completion, hover, and definition for owner-qualified part modifier subjects.

- Resolve part-qualified modifier references and effect targets by owner and CSS selector.

- Preserve qualified part-modifier relationship targets and show their guidance in authoring hovers.

- Include part-owned modifiers in record hover summaries and details.

- Match inherited part modifier prose and privacy by owner and CSS selector identity.

- Resolve and validate authored alias and replacement targets on CSS-backed part modifiers.

- Report undocumented CSS-backed part modifiers at their source rules with owner-qualified scaffolds.

- Resolve and render targeted deprecation and alias guidance for CSS-backed part modifiers.

- Navigate from a qualified `@pseudo` subject to its owning CSS rule.

- Validate part-qualified pseudo-element annotations and report missing or ambiguous surfaces.

- Discover native pseudo-elements on CSS-backed parts and attach uniquely resolved `@pseudo` prose.

- Include part-owned pseudo-elements in record hover summaries and details.

- Add model and public-projection support for part-owned pseudo-element descriptions and inheritance.

- Resolve part-qualified pseudo-element effect targets using their owners and CSS identities.

- Index source locations for part-owned pseudo-elements by their CSS identities.

- Complete qualified `@pseudo` subjects from CSS-backed part pseudo-elements.

- Show the CSS selector, owner, alias, and description when hovering a qualified `@pseudo` subject.

- Preserve part-qualified pseudo-element subjects and documentation names during comment parsing.

- Report undocumented part-owned pseudo-elements at their CSS rules and offer documentation scaffolds.

- Complete, inspect, and navigate CSS-backed part-state subjects in editor comments.

- Validate part-qualified CSS state annotations and locate undocumented states at their CSS rules.

- Include part-owned CSS states in record hover counts and details.

- Resolve part-qualified CSS state references against their owning CSS-backed surfaces.

- Support owner-qualified annotations and effect sources for CSS-backed part modifiers.

- Derive header-metadata block tags from the canonical vocabulary. Align valid undivided header
  arguments, dividers, and metadata highlighting across provider-backed tokenizers. Keep metadata
  payloads distinct from inline-link content.

- Scope nested query preludes in selected built-in TextMate headers.

- Avoid attributing a template interpolation to a record that starts later.

- Reject separated selectors as part-qualified state subjects.

- Render part-owned modifiers with their owners, selectors, and public documentation.

- Render part-owned pseudo-elements with their CSS selectors, owners, documentation names, and prose.

- Render part-owned CSS states with their CSS selectors, owners, and public descriptions.

- Keep scanner-detected interpolations when callers supply additional ranges.

- Extract scoped parts from selector nodes, including escaped class names, without treating attribute values or nested pseudo-class arguments as parts.

- Scope single-token selector and name subjects in selected built-in TextMate headers.

- Scope complete comma-separated `@token` and `@member` headers in TextMate.

- Keep standalone CSS-in-JS interpolations from joining the following CSS rule in projected source.

- Derive suffix modifiers from CSS selector nodes, including escaped class names, and avoid treating
  attribute text as a modifier or its source location.

- Scope simple built-in header arguments and prose dividers separately in the TextMate fallback.

- Scope dividers on valid description-only TextMate headers without inventing arguments.

- Avoid scoping an empty `@extends` divider as a reference in the TextMate fallback.

## v1.0.0

### Breaking changes

- Promote the serialized model format to stable `1.0.0`. Regenerate provider models created by RC.2
  or earlier before loading them with this release.

### Features

- Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

- Add a combined migration command with explicit inputs, config-first execution, and phase-aware resume.

### Fixes

- Update transitive runtime dependencies: `fast-wrap-ansi` for the CLI and
  `mdast-util-to-markdown` for the HTML emitter.

- Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- Update the Less parser to version 8.

- Expose migration path, inherited-config coverage and fingerprints, and phase-state validation for callers that need to
  preflight inputs before writing. Coordinators can require saved state to match a frozen selection.

- Start the 1.0 release-candidate series with source-verified distribution artifacts. npm packages,
  the installed-editor-verified VSIX, the Zed archive, and documentation reuse the exact files checked
  by CI instead of rebuilding during publication.
  
  The CSSDoc grammar and core runtime APIs remain unchanged from 1.0.0-beta.2.

- Build the TextMate grammar packages and their workspace dependencies before regenerating grammar JSON.

- Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

- Exclude selected directories from automatic editor configuration discovery and wait for workspace
  settings before the initial scan. Configs governing open documents or indexed files still apply.

- Update the HTML serializer dependency to 9.0.7.

## v1.0.0-rc.2

### Features

- Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
  instead of the array-like error API and `problem`. The generated model schema uses the new
  `1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.

- Add a combined migration command with explicit inputs, config-first execution, and phase-aware resume.

### Fixes

- Update the shared model-schema build input for the ArkType 3 model validation upgrade.

- Update the Less parser to version 8.

- Expose migration path, inherited-config coverage and fingerprints, and phase-state validation for callers that need to
  preflight inputs before writing. Coordinators can require saved state to match a frozen selection.

- Build the TextMate grammar packages and their workspace dependencies before regenerating grammar JSON.

- Update shared build and generation tooling paths after grouping workspace scripts by domain and
  converting JavaScript tooling to TypeScript. Public APIs and generated model schemas are unchanged.

- Update the HTML serializer dependency to 9.0.7.

## v1.0.0-rc.1

### Fixes

- Start the 1.0 release-candidate series with source-verified distribution artifacts. npm packages,
  the installed-editor-verified VSIX, the Zed archive, and documentation reuse the exact files checked
  by CI instead of rebuilding during publication.
  
  The CSSDoc grammar and core runtime APIs remain unchanged from 1.0.0-beta.2.

- Exclude selected directories from automatic editor configuration discovery and wait for workspace
  settings before the initial scan. Configs governing open documents or indexed files still apply.

## v1.0.0-beta.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v1.0.0-beta.1...v1.0.0-beta.2)

### 🩹 Fixes

- **cli:** Support unnamed providers and structure load failures ([1a258c1a](https://github.com/thedannywahl/cssdoc/commit/1a258c1a))
- **core:** Preserve selector ownership and surface metadata ([df5d5aff](https://github.com/thedannywahl/cssdoc/commit/df5d5aff))
- **config:** Honor source grammar and report orphaned annotations ([091e3289](https://github.com/thedannywahl/cssdoc/commit/091e3289))
- **core:** Retain scoped member and universal root surfaces ([985fe84c](https://github.com/thedannywahl/cssdoc/commit/985fe84c))
- **vscode:** Exclude legacy fixtures from automatic discovery ([04fd80b0](https://github.com/thedannywahl/cssdoc/commit/04fd80b0))
- **docs:** Show current preview notice only on home ([a9ff2450](https://github.com/thedannywahl/cssdoc/commit/a9ff2450))
- **ci:** Show failures during coverage collection ([30ace370](https://github.com/thedannywahl/cssdoc/commit/30ace370))
- **vscode:** Preserve packaging with newer type checks ([2904479e](https://github.com/thedannywahl/cssdoc/commit/2904479e))

### 💅 Refactors

- **tooling:** Share package version validation ([eeb8ffb1](https://github.com/thedannywahl/cssdoc/commit/eeb8ffb1))

### 📖 Documentation

- Use next channel for 1.0 installation ([d713580d](https://github.com/thedannywahl/cssdoc/commit/d713580d))
- Clarify editor preview availability ([8f03ebb4](https://github.com/thedannywahl/cssdoc/commit/8f03ebb4))

### 🏡 Chore

- Remove legacy extension publishing tasks ([54b08581](https://github.com/thedannywahl/cssdoc/commit/54b08581))
- **tooling:** Enforce commitlint in commit-msg hook ([353cc2b9](https://github.com/thedannywahl/cssdoc/commit/353cc2b9))
- **vscode:** Update types while checking minimum API ([c9c06ecd](https://github.com/thedannywahl/cssdoc/commit/c9c06ecd))

### ✅ Tests

- Fix extension workflow lint warning ([70433bde](https://github.com/thedannywahl/cssdoc/commit/70433bde))
- Remove TypeDoc and Vue diagnostic noise ([52c6d01f](https://github.com/thedannywahl/cssdoc/commit/52c6d01f))
- Allow time for workspace JSON lint checks ([e82ec852](https://github.com/thedannywahl/cssdoc/commit/e82ec852))

### 🤖 CI

- Use trusted publishing for vscode extension ([ae863abd](https://github.com/thedannywahl/cssdoc/commit/ae863abd))
- Measure coverage during release readiness ([f2d77cc9](https://github.com/thedannywahl/cssdoc/commit/f2d77cc9))
- Distinguish estimated health advisories ([fe7be343](https://github.com/thedannywahl/cssdoc/commit/fe7be343))

### ❤️ Contributors

- Danny Wahl <dwahl@instructure.com>

## v1.0.0-beta.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.20.1...v1.0.0-beta.1)

### 🚀 Enhancements

- **release:** Add Zed extension packaging and registry update workflow ([97edb216](https://github.com/thedannywahl/cssdoc/commit/97edb216))
- **core:** Preserve comment framing offsets ([805a4c54](https://github.com/thedannywahl/cssdoc/commit/805a4c54))
- **core:** Map block text to comment source ([bf5b29ef](https://github.com/thedannywahl/cssdoc/commit/bf5b29ef))
- Enhance documentation parsing and structure handling ([cf66df99](https://github.com/thedannywahl/cssdoc/commit/cf66df99))
- Enhance handling of line endings and whitespace in comment parsing ([4f3d529b](https://github.com/thedannywahl/cssdoc/commit/4f3d529b))
- Add support for carriage return and line feed characters in regex patterns and parsing ([f17f0bc3](https://github.com/thedannywahl/cssdoc/commit/f17f0bc3))
- Enhance list prefix handling to allow empty items and improve container parsing ([3e013eec](https://github.com/thedannywahl/cssdoc/commit/3e013eec))
- Preserve example privacy in public output ([4ecedf38](https://github.com/thedannywahl/cssdoc/commit/4ecedf38))
- Render standalone HTML prose safely ([76c5323e](https://github.com/thedannywahl/cssdoc/commit/76c5323e))
- Preserve source-mapped prose modes ([ac0ba2f8](https://github.com/thedannywahl/cssdoc/commit/ac0ba2f8))
- Respect prose modes in HTML remarks and examples ([17b8d2d6](https://github.com/thedannywahl/cssdoc/commit/17b8d2d6))
- Sanitize Markdown prose destinations ([8c72f6ae](https://github.com/thedannywahl/cssdoc/commit/8c72f6ae))
- Share block highlighting with language server ([77c6d397](https://github.com/thedannywahl/cssdoc/commit/77c6d397))
- Share scanner boundaries with CodeMirror ([92e0b033](https://github.com/thedannywahl/cssdoc/commit/92e0b033))
- Suppress TextMate tags in fenced code ([dd5efde0](https://github.com/thedannywahl/cssdoc/commit/dd5efde0))
- Associate effective usage and remarks prose ([1a5a08bd](https://github.com/thedannywahl/cssdoc/commit/1a5a08bd))
- Respect plain prose modes in hover cards ([32550b51](https://github.com/thedannywahl/cssdoc/commit/32550b51))
- Share inline highlighting across editor hosts ([ae6f7e5d](https://github.com/thedannywahl/cssdoc/commit/ae6f7e5d))
- Parse inline link labels and external urls ([5502afc4](https://github.com/thedannywahl/cssdoc/commit/5502afc4))
- Parse structured cssdoc references ([41ba7735](https://github.com/thedannywahl/cssdoc/commit/41ba7735))
- Resolve record references without dropping duplicates ([ce5c3a26](https://github.com/thedannywahl/cssdoc/commit/ce5c3a26))
- Recognize private record metadata ([aeb60118](https://github.com/thedannywahl/cssdoc/commit/aeb60118))
- Share header highlighting with editor hosts ([58ac1212](https://github.com/thedannywahl/cssdoc/commit/58ac1212))
- Resolve named members in complete reference scopes ([551ad951](https://github.com/thedannywahl/cssdoc/commit/551ad951))
- Share Markdown highlighting across editor hosts ([86e906a8](https://github.com/thedannywahl/cssdoc/commit/86e906a8))
- Project private inline links as literal fragments ([7b6ca948](https://github.com/thedannywahl/cssdoc/commit/7b6ca948))
- Share directive and structure highlighting ([fdeb8b2b](https://github.com/thedannywahl/cssdoc/commit/fdeb8b2b))
- Retain named member occurrence provenance ([acd7d349](https://github.com/thedannywahl/cssdoc/commit/acd7d349))
- Resolve occurrence-backed selector members ([16326186](https://github.com/thedannywahl/cssdoc/commit/16326186))
- Resolve source-backed scope members ([80f17846](https://github.com/thedannywahl/cssdoc/commit/80f17846))
- Resolve private links in reference context ([d270d481](https://github.com/thedannywahl/cssdoc/commit/d270d481))
- Resolve source-backed media members ([1cc06610](https://github.com/thedannywahl/cssdoc/commit/1cc06610))
- Resolve source-backed container members ([93db83ab](https://github.com/thedannywahl/cssdoc/commit/93db83ab))
- Resolve source-backed supports members ([d0303f0d](https://github.com/thedannywahl/cssdoc/commit/d0303f0d))
- Resolve supports selector conditions ([75821f81](https://github.com/thedannywahl/cssdoc/commit/75821f81))
- Resolve exact container style queries ([eaf4f738](https://github.com/thedannywahl/cssdoc/commit/eaf4f738))
- Resolve nested query conditions ([29aeda06](https://github.com/thedannywahl/cssdoc/commit/29aeda06))
- Project private links in JSON output ([9412c8ee](https://github.com/thedannywahl/cssdoc/commit/9412c8ee))
- Complete public projection across emitters ([5f734887](https://github.com/thedannywahl/cssdoc/commit/5f734887))
- **lint:** Enforce JSON syntax and safe interchange values ([b62f1696](https://github.com/thedannywahl/cssdoc/commit/b62f1696))
- **docs:** Evaluate and integrate Markdown lint gates ([be06fa37](https://github.com/thedannywahl/cssdoc/commit/be06fa37))
- **docs:** Enable verified supplemental Markdown checks ([5f8674e8](https://github.com/thedannywahl/cssdoc/commit/5f8674e8))
- **regex:** Generate native capture contracts and check identifier fragments ([29f9a61d](https://github.com/thedannywahl/cssdoc/commit/29f9a61d))
- **regex:** Generate local capture contracts and consolidate shared patterns ([c225f06c](https://github.com/thedannywahl/cssdoc/commit/c225f06c))
- **fallow:** Add PR and opt-in staged audits ([9403eebe](https://github.com/thedannywahl/cssdoc/commit/9403eebe))
- **fallow:** Add scoped advisory analysis pilots ([6d940ddf](https://github.com/thedannywahl/cssdoc/commit/6d940ddf))
- Add benchmark and coverage scripts ([d10e1c9a](https://github.com/thedannywahl/cssdoc/commit/d10e1c9a))
- Enhance public example handling and prose projection ([3f999171](https://github.com/thedannywahl/cssdoc/commit/3f999171))
- **bench:** Improve local benchmark measurements ([1029c388](https://github.com/thedannywahl/cssdoc/commit/1029c388))
- **tests:** Add temporary directory creation for lint fixture tests ([d8ec7faa](https://github.com/thedannywahl/cssdoc/commit/d8ec7faa))
- **core:** Support record header summaries ([bf3131be](https://github.com/thedannywahl/cssdoc/commit/bf3131be))
- **config:** Support inherited override resets ([497082d8](https://github.com/thedannywahl/cssdoc/commit/497082d8))
- **config:** Support rule severity resets ([67446145](https://github.com/thedannywahl/cssdoc/commit/67446145))
- **benchmarks:** Add Docker support with benchmark scripts and configuration ([454724bb](https://github.com/thedannywahl/cssdoc/commit/454724bb))
- **config:** Support rule option resets ([33532d4e](https://github.com/thedannywahl/cssdoc/commit/33532d4e))
- **benchmarks:** Enhance Docker support and refine coverage checks ([d9f750a1](https://github.com/thedannywahl/cssdoc/commit/d9f750a1))
- **config:** Support naming convention resets ([a3a3d634](https://github.com/thedannywahl/cssdoc/commit/a3a3d634))
- **config:** Support render option resets ([e6f27c5b](https://github.com/thedannywahl/cssdoc/commit/e6f27c5b))
- **gitignore:** Add fallow and pnpm-store to ignored files ([129f8573](https://github.com/thedannywahl/cssdoc/commit/129f8573))
- **config:** Support parser setting resets ([b43dc974](https://github.com/thedannywahl/cssdoc/commit/b43dc974))
- **config:** Allow clearing structure ignore patterns ([5572a6e8](https://github.com/thedannywahl/cssdoc/commit/5572a6e8))
- **gitignore:** Add pattern to ignore docs with double dashes ([0ba9c84f](https://github.com/thedannywahl/cssdoc/commit/0ba9c84f))
- **coverage:** Add diff coverage checks and update CI configuration ([cad5e4fa](https://github.com/thedannywahl/cssdoc/commit/cad5e4fa))
- **config:** Reset standard tag vocabulary ([189a16c7](https://github.com/thedannywahl/cssdoc/commit/189a16c7))
- **config:** Support tag enablement resets ([e72b2d03](https://github.com/thedannywahl/cssdoc/commit/e72b2d03))
- **config:** Support configurable release stages ([1ccfa787](https://github.com/thedannywahl/cssdoc/commit/1ccfa787))
- **config:** Require versioned configuration files ([f48d6bf0](https://github.com/thedannywahl/cssdoc/commit/f48d6bf0))
- **config:** Support explicit unfiltered example filters ([366604be](https://github.com/thedannywahl/cssdoc/commit/366604be))
- **config:** Add legacy config migration analyzer ([b6a8a706](https://github.com/thedannywahl/cssdoc/commit/b6a8a706))
- **core:** Add planned 1.0 authoring rule catalog entries ([1245e4ee](https://github.com/thedannywahl/cssdoc/commit/1245e4ee))
- **config:** Validate migration reports ([36236317](https://github.com/thedannywahl/cssdoc/commit/36236317))
- **config:** Preserve migration state on reruns ([2cfc1baf](https://github.com/thedannywahl/cssdoc/commit/2cfc1baf))
- **config:** Configure remark-kind policies ([85b70e4f](https://github.com/thedannywahl/cssdoc/commit/85b70e4f))
- **config:** Add 1.0 rule policy options ([94f7cb16](https://github.com/thedannywahl/cssdoc/commit/94f7cb16))
- **providers:** Report unsupported doc tags ([69e2346e](https://github.com/thedannywahl/cssdoc/commit/69e2346e))
- **core:** Remove legacy double-hyphen divider ([dd42f547](https://github.com/thedannywahl/cssdoc/commit/dd42f547))
- **providers:** Enforce tag order and since formats ([dde51058](https://github.com/thedannywahl/cssdoc/commit/dde51058))
- **core:** Normalize documented property names ([dfac8213](https://github.com/thedannywahl/cssdoc/commit/dfac8213))
- **core:** Validate 1.0 tag headers ([b1be9f77](https://github.com/thedannywahl/cssdoc/commit/b1be9f77))
- **config:** Add journaled migration runner ([a0896591](https://github.com/thedannywahl/cssdoc/commit/a0896591))
- **cli:** Expose config migration command ([6c93a6e0](https://github.com/thedannywahl/cssdoc/commit/6c93a6e0))
- **config:** Record migration issue resolutions ([0377ec17](https://github.com/thedannywahl/cssdoc/commit/0377ec17))
- **providers:** Diagnose unknown inline tags ([73526a31](https://github.com/thedannywahl/cssdoc/commit/73526a31))
- **config:** Add membership resolution policies ([7c0aa4cf](https://github.com/thedannywahl/cssdoc/commit/7c0aa4cf))
- **config:** Add render destinations ([b3976027](https://github.com/thedannywahl/cssdoc/commit/b3976027))
- **config:** Add inheritance policies ([6012c553](https://github.com/thedannywahl/cssdoc/commit/6012c553))
- **config:** Migrate restriction rule settings ([43eb2e5c](https://github.com/thedannywahl/cssdoc/commit/43eb2e5c))
- **config:** Support scoped custom inline metadata ([bc0fa8b8](https://github.com/thedannywahl/cssdoc/commit/bc0fa8b8))
- **config:** Support tag-scoped rule severities ([958f213b](https://github.com/thedannywahl/cssdoc/commit/958f213b))
- **rules:** Unify scoped authoring diagnostics ([e1f85a4c](https://github.com/thedannywahl/cssdoc/commit/e1f85a4c))
- **rules:** Unify surface lookup diagnostics ([67746702](https://github.com/thedannywahl/cssdoc/commit/67746702))
- **config:** Report ambiguous alias rule migrations ([8adaeb67](https://github.com/thedannywahl/cssdoc/commit/8adaeb67))
- **rules:** Diagnose unsafe Markdown prose links ([34f5001d](https://github.com/thedannywahl/cssdoc/commit/34f5001d))
- **rules:** Report ambiguous record relationships ([15d3d320](https://github.com/thedannywahl/cssdoc/commit/15d3d320))
- **rules:** Unify structure reference diagnostics ([54efdabe](https://github.com/thedannywahl/cssdoc/commit/54efdabe))
- **rules:** Split membership relationship diagnostics ([a3a9b828](https://github.com/thedannywahl/cssdoc/commit/a3a9b828))
- **rules:** Enforce optional record deprecation targets ([88953dcd](https://github.com/thedannywahl/cssdoc/commit/88953dcd))
- **rules:** Report unclosed prose fences ([88fad249](https://github.com/thedannywahl/cssdoc/commit/88fad249))
- **rules:** Flag Markdown syntax in plain prose ([09739c48](https://github.com/thedannywahl/cssdoc/commit/09739c48))
- **rules:** Detect conflicting token descriptions ([e9aca980](https://github.com/thedannywahl/cssdoc/commit/e9aca980))
- **rules:** Report ambiguous condition surfaces ([acf72c59](https://github.com/thedannywahl/cssdoc/commit/acf72c59))
- **rules:** Flag public refs to private annotations ([d24db518](https://github.com/thedannywahl/cssdoc/commit/d24db518))
- **rules:** Detect conflicting annotation definitions ([7cf1ef4f](https://github.com/thedannywahl/cssdoc/commit/7cf1ef4f))
- **rules:** Detect property descriptor conflicts ([5fdaeaa1](https://github.com/thedannywahl/cssdoc/commit/5fdaeaa1))
- **providers:** Validate targeted modifier guidance ([a7a2ec66](https://github.com/thedannywahl/cssdoc/commit/a7a2ec66))
- **tooling:** Register for metadata in tag grammars ([1534ca1b](https://github.com/thedannywahl/cssdoc/commit/1534ca1b))
- **providers:** Detect missing CSS shadow parts ([592498f7](https://github.com/thedannywahl/cssdoc/commit/592498f7))
- **providers:** Validate documented pseudo-elements ([55ad315e](https://github.com/thedannywahl/cssdoc/commit/55ad315e))
- **core:** Add singular @token grammar ([2b0aff7c](https://github.com/thedannywahl/cssdoc/commit/2b0aff7c))
- **providers:** Validate pseudo-element surfaces ([f653c55b](https://github.com/thedannywahl/cssdoc/commit/f653c55b))
- **providers:** Validate AST-derived at-rule surfaces ([5420d162](https://github.com/thedannywahl/cssdoc/commit/5420d162))
- **core:** Expose CSS scope occurrences ([de0103d2](https://github.com/thedannywahl/cssdoc/commit/de0103d2))
- **core:** Add authored CSS scope tags ([688edd97](https://github.com/thedannywahl/cssdoc/commit/688edd97))
- **emitters:** Render targeted modifier guidance ([21bad692](https://github.com/thedannywahl/cssdoc/commit/21bad692))
- **markdown:** Render remark kinds as selectable sections ([cd26765a](https://github.com/thedannywahl/cssdoc/commit/cd26765a))
- **core:** Version published JSON model snapshots ([01089ff7](https://github.com/thedannywahl/cssdoc/commit/01089ff7))
- Migrate CSS suppression rule IDs safely ([0f90e472](https://github.com/thedannywahl/cssdoc/commit/0f90e472))
- Add journaled CSS directive migration ([11a4e920](https://github.com/thedannywahl/cssdoc/commit/11a4e920))
- Migrate static host lint configs ([57f0e349](https://github.com/thedannywahl/cssdoc/commit/57f0e349))
- Report undocumented CSS states ([60767b31](https://github.com/thedannywahl/cssdoc/commit/60767b31))
- Validate authored CSS state subjects ([4151d52a](https://github.com/thedannywahl/cssdoc/commit/4151d52a))
- Report undocumented registered properties ([05e29c3b](https://github.com/thedannywahl/cssdoc/commit/05e29c3b))
- Migrate legacy prose tags safely ([be1757f4](https://github.com/thedannywahl/cssdoc/commit/be1757f4))
- Migrate legacy example labels ([2f14bbd5](https://github.com/thedannywahl/cssdoc/commit/2f14bbd5))
- Migrate legacy record visibility ([43607426](https://github.com/thedannywahl/cssdoc/commit/43607426))
- Migrate legacy record summaries ([c4183130](https://github.com/thedannywahl/cssdoc/commit/c4183130))
- Migrate legacy member lists ([f3a255f9](https://github.com/thedannywahl/cssdoc/commit/f3a255f9))
- Standardize membership restriction syntax ([bdf6f330](https://github.com/thedannywahl/cssdoc/commit/bdf6f330))
- Remove legacy @members tag ([d7f5f788](https://github.com/thedannywahl/cssdoc/commit/d7f5f788))
- Reject legacy membership restriction syntax ([e2125f4d](https://github.com/thedannywahl/cssdoc/commit/e2125f4d))
- Standardize nested structure restriction syntax ([788084e5](https://github.com/thedannywahl/cssdoc/commit/788084e5))
- **spec:** ⚠️  Remove inline label tag ([8919784a](https://github.com/thedannywahl/cssdoc/commit/8919784a))
- **core:** ⚠️  Remove legacy example label parsing ([407554fd](https://github.com/thedannywahl/cssdoc/commit/407554fd))
- **core:** ⚠️  Add documentation inheritance ([84574475](https://github.com/thedannywahl/cssdoc/commit/84574475))
- Complete Phase 4 resolution policies ([a1f13541](https://github.com/thedannywahl/cssdoc/commit/a1f13541))
- **core:** ⚠️  Remove demo integration from 1.0 ([626e0856](https://github.com/thedannywahl/cssdoc/commit/626e0856))
- **docs:** Add version switcher to header ([ed92d604](https://github.com/thedannywahl/cssdoc/commit/ed92d604))
- **docs:** Adopt native versioned layouts ([f4750095](https://github.com/thedannywahl/cssdoc/commit/f4750095))
- **docs:** Move VersionBanner to layout-bottom and enhance styling ([1b7b6108](https://github.com/thedannywahl/cssdoc/commit/1b7b6108))
- Add version archive layouts and update versioning logic ([82d7a398](https://github.com/thedannywahl/cssdoc/commit/82d7a398))
- Add cssdoc schema and update references ([6c734077](https://github.com/thedannywahl/cssdoc/commit/6c734077))
- **docs:** Add styling for current home version banner ([8fb52811](https://github.com/thedannywahl/cssdoc/commit/8fb52811))
- Update pnpm workspace and add new skills configuration ([7097e755](https://github.com/thedannywahl/cssdoc/commit/7097e755))
- **tooling:** Smoke-test installed consumer packages ([a005ca76](https://github.com/thedannywahl/cssdoc/commit/a005ca76))
- **release:** Model stable and prerelease documentation transitions ([59b5d7b9](https://github.com/thedannywahl/cssdoc/commit/59b5d7b9))
- **release:** Automate versioned docs and prerelease publication ([48f7eff1](https://github.com/thedannywahl/cssdoc/commit/48f7eff1))
- **core:** Retain authored element declarations ([3d88ebbb](https://github.com/thedannywahl/cssdoc/commit/3d88ebbb))
- **core:** Match selector subjects against CSS ASTs ([f13a6a04](https://github.com/thedannywahl/cssdoc/commit/f13a6a04))
- **core:** Support named selector documentation ([b132ea57](https://github.com/thedannywahl/cssdoc/commit/b132ea57))
- **core:** Parse effect reference headers ([7f301bf8](https://github.com/thedannywahl/cssdoc/commit/7f301bf8))
- **core:** Support block effects ([6c3729bb](https://github.com/thedannywahl/cssdoc/commit/6c3729bb))
- **release:** Persist VS Code preview allocations ([dcc64d17](https://github.com/thedannywahl/cssdoc/commit/dcc64d17))
- **release:** Package VS Code previews ([b559e621](https://github.com/thedannywahl/cssdoc/commit/b559e621))
- **release:** Synchronize npm preview tags ([84f97463](https://github.com/thedannywahl/cssdoc/commit/84f97463))
- **cli:** Record migration review resolutions ([3bb8c059](https://github.com/thedannywahl/cssdoc/commit/3bb8c059))
- **config:** Add project source discovery ([f5d16bb0](https://github.com/thedannywahl/cssdoc/commit/f5d16bb0))
- **core:** Defer inheritance for project resolution ([c296733e](https://github.com/thedannywahl/cssdoc/commit/c296733e))
- **config:** Validate provider identities ([1ff46b93](https://github.com/thedannywahl/cssdoc/commit/1ff46b93))
- **config:** Retain named provider scopes ([edb65a67](https://github.com/thedannywahl/cssdoc/commit/edb65a67))
- **config:** Index project sources independently ([ce53292a](https://github.com/thedannywahl/cssdoc/commit/ce53292a))
- **config:** Expose scoped project provider lookups ([1fc0619b](https://github.com/thedannywahl/cssdoc/commit/1fc0619b))
- **lint-core:** Accept inheritance reference scopes ([d747810d](https://github.com/thedannywahl/cssdoc/commit/d747810d))
- **html:** Render GitHub-flavored Markdown ([e9c1be93](https://github.com/thedannywahl/cssdoc/commit/e9c1be93))
- **index:** Resolve project inheritance graphs ([f9035d46](https://github.com/thedannywahl/cssdoc/commit/f9035d46))
- **config:** Support per-file lint policies ([fd31f22d](https://github.com/thedannywahl/cssdoc/commit/fd31f22d))
- **config:** Migrate structure ignore to rule options ([4e4c3188](https://github.com/thedannywahl/cssdoc/commit/4e4c3188))
- **lint:** Add tag-scoped directives ([3a765339](https://github.com/thedannywahl/cssdoc/commit/3a765339))
- **editor:** Highlight scoped directive tags ([fc041783](https://github.com/thedannywahl/cssdoc/commit/fc041783))
- **editor:** Complete directive tag scopes ([ba150d1d](https://github.com/thedannywahl/cssdoc/commit/ba150d1d))
- **lint:** Expand scoped directive applicability ([8f7d8d88](https://github.com/thedannywahl/cssdoc/commit/8f7d8d88))
- **core:** ⚠️  Store example privacy and provenance on items ([619cda80](https://github.com/thedannywahl/cssdoc/commit/619cda80))
- **core:** ⚠️  Preserve inherited prose privacy and origins ([2bb81d44](https://github.com/thedannywahl/cssdoc/commit/2bb81d44))
- **eslint:** ⚠️  Preserve configured diagnostic severities ([c7cb8c91](https://github.com/thedannywahl/cssdoc/commit/c7cb8c91))
- **config:** Migrate 0.18 and 0.19 source aliases ([db4a6286](https://github.com/thedannywahl/cssdoc/commit/db4a6286))
- **docs:** Add archived 0.19 documentation ([2b37e7a2](https://github.com/thedannywahl/cssdoc/commit/2b37e7a2))
- **index:** Resolve prose links with source context ([d3a1eb28](https://github.com/thedannywahl/cssdoc/commit/d3a1eb28))
- **index:** Merge resolved workspace inheritance ([ba81c188](https://github.com/thedannywahl/cssdoc/commit/ba81c188))
- **index:** Retain provider inheritance provenance ([d18f3db5](https://github.com/thedannywahl/cssdoc/commit/d18f3db5))
- **core:** Define structured prose link model ([45f4d5d5](https://github.com/thedannywahl/cssdoc/commit/45f4d5d5))
- **index:** Resolve links on authored prose ([3f4ad8e9](https://github.com/thedannywahl/cssdoc/commit/3f4ad8e9))
- **config:** Resolve project authoring models ([8007f8d2](https://github.com/thedannywahl/cssdoc/commit/8007f8d2))
- **core:** Record inheritance resolution status ([0676f2dc](https://github.com/thedannywahl/cssdoc/commit/0676f2dc))
- **index:** Project structured links safely ([cbf8452b](https://github.com/thedannywahl/cssdoc/commit/cbf8452b))
- **index:** Retain public structured prose links ([7abcb3cd](https://github.com/thedannywahl/cssdoc/commit/7abcb3cd))
- **config:** Cache project source parsing ([dd67c345](https://github.com/thedannywahl/cssdoc/commit/dd67c345))
- **cli:** Lint against configured project sources ([3a3d1b55](https://github.com/thedannywahl/cssdoc/commit/3a3d1b55))
- **config:** Resolve projects with live source overrides ([8dbda2c0](https://github.com/thedannywahl/cssdoc/commit/8dbda2c0))
- **lint:** Share project scope across linter hosts ([3826e5d0](https://github.com/thedannywahl/cssdoc/commit/3826e5d0))
- **index:** Retain links in default public snapshots ([0c5538ac](https://github.com/thedannywahl/cssdoc/commit/0c5538ac))
- **index:** Retain resolved link source identity ([f1084464](https://github.com/thedannywahl/cssdoc/commit/f1084464))
- **emitters:** Build from resolved project models ([9f4b218f](https://github.com/thedannywahl/cssdoc/commit/9f4b218f))
- **typedoc:** Forward resolved project builds ([be099a84](https://github.com/thedannywahl/cssdoc/commit/be099a84))
- **typedoc:** Load sources from the cssdoc project ([d7af8a88](https://github.com/thedannywahl/cssdoc/commit/d7af8a88))
- **emitters:** Accept projects in JSON and llms output ([c901349e](https://github.com/thedannywahl/cssdoc/commit/c901349e))
- **generators:** Consume resolved project models ([62a463da](https://github.com/thedannywahl/cssdoc/commit/62a463da))
- **language-server:** Lint with live project scopes ([4068a03b](https://github.com/thedannywahl/cssdoc/commit/4068a03b))
- **language-server:** Index configured project sources ([5ea67ddf](https://github.com/thedannywahl/cssdoc/commit/5ea67ddf))
- **language-server:** ⚠️  Use configured project sources ([37f3e477](https://github.com/thedannywahl/cssdoc/commit/37f3e477))
- **emitters:** ⚠️  Require identified single-source builds ([334fae8d](https://github.com/thedannywahl/cssdoc/commit/334fae8d))
- **config:** Retain provider page prefixes in project scopes ([db4f0f24](https://github.com/thedannywahl/cssdoc/commit/db4f0f24))
- **config:** Migrate legacy tag synonyms ([7ff21da3](https://github.com/thedannywahl/cssdoc/commit/7ff21da3))
- **config:** Migrate tag-scoped synonym settings ([75407343](https://github.com/thedannywahl/cssdoc/commit/75407343))
- **spec:** ⚠️  Remove legacy category synonym ([617da4fa](https://github.com/thedannywahl/cssdoc/commit/617da4fa))
- **spec:** ⚠️  Remove legacy noextend synonym ([f77b0f4b](https://github.com/thedannywahl/cssdoc/commit/f77b0f4b))
- **spec:** ⚠️  Remove legacy media and keyframes synonyms ([4a737800](https://github.com/thedannywahl/cssdoc/commit/4a737800))
- **spec:** ⚠️  Make property the canonical documentation tag ([cedfe2ce](https://github.com/thedannywahl/cssdoc/commit/cedfe2ce))
- **config:** Migrate legacy tokens synonym ([d780f4d8](https://github.com/thedannywahl/cssdoc/commit/d780f4d8))
- **spec:** ⚠️  Remove legacy tokens synonym ([cb0f1f40](https://github.com/thedannywahl/cssdoc/commit/cb0f1f40))
- **spec:** ⚠️  Remove legacy visibility tag ([5c370700](https://github.com/thedannywahl/cssdoc/commit/5c370700))
- **spec:** ⚠️  Remove legacy defaultValue tag ([4735457c](https://github.com/thedannywahl/cssdoc/commit/4735457c))
- **spec:** ⚠️  Remove legacy privateRemarks tag ([5473c855](https://github.com/thedannywahl/cssdoc/commit/5473c855))
- **index:** Derive safe structured reference destinations ([71fd1d68](https://github.com/thedannywahl/cssdoc/commit/71fd1d68))
- **markdown:** Render projected prose references ([dbd02ea5](https://github.com/thedannywahl/cssdoc/commit/dbd02ea5))
- **html:** Render projected prose references ([fdfd5a94](https://github.com/thedannywahl/cssdoc/commit/fdfd5a94))
- **llms:** Render projected summary references ([d9894b1a](https://github.com/thedannywahl/cssdoc/commit/d9894b1a))
- **markdown:** Render member description references ([f1edc705](https://github.com/thedannywahl/cssdoc/commit/f1edc705))
- **html:** Render member description references ([d0a24409](https://github.com/thedannywahl/cssdoc/commit/d0a24409))
- **llms:** Render member description references ([b1b13fde](https://github.com/thedannywahl/cssdoc/commit/b1b13fde))
- **providers:** Render record hover references ([67d39b6d](https://github.com/thedannywahl/cssdoc/commit/67d39b6d))
- **language-server:** Use project hover link destinations ([f9f322f3](https://github.com/thedannywahl/cssdoc/commit/f9f322f3))
- **editor:** Distinguish author and public record views ([45f510ce](https://github.com/thedannywahl/cssdoc/commit/45f510ce))
- **spec:** ⚠️  Remove legacy accessibility tag alias ([1a89d017](https://github.com/thedannywahl/cssdoc/commit/1a89d017))
- **spec:** ⚠️  Replace accessibility blocks with remarks ([9d06fc9e](https://github.com/thedannywahl/cssdoc/commit/9d06fc9e))
- **spec:** ⚠️  Replace compatibility blocks with remarks ([eda082f6](https://github.com/thedannywahl/cssdoc/commit/eda082f6))
- **spec:** ⚠️  Replace usage blocks with remarks ([169d2b4f](https://github.com/thedannywahl/cssdoc/commit/169d2b4f))
- **spec:** ⚠️  Replace see blocks with remarks ([43fcc0ef](https://github.com/thedannywahl/cssdoc/commit/43fcc0ef))
- **spec:** ⚠️  Replace todo blocks with remarks ([5d4b6cd6](https://github.com/thedannywahl/cssdoc/commit/5d4b6cd6))
- **spec:** ⚠️  Restrict modifier metadata to headers ([4c35e6ed](https://github.com/thedannywahl/cssdoc/commit/4c35e6ed))
- **core:** ⚠️  Require example prose dividers ([fc0399a7](https://github.com/thedannywahl/cssdoc/commit/fc0399a7))
- **spec:** ⚠️  Remove legacy annotation legends ([4c32c0bc](https://github.com/thedannywahl/cssdoc/commit/4c32c0bc))
- ⚠️  Remove legacy summary tags ([ee919f73](https://github.com/thedannywahl/cssdoc/commit/ee919f73))
- **docs:** Keep next documentation URL available ([f1fc820f](https://github.com/thedannywahl/cssdoc/commit/f1fc820f))
- **embedded:** Recover unfinished comments explicitly ([a47ee2c1](https://github.com/thedannywahl/cssdoc/commit/a47ee2c1))
- **docs:** Publish stable schema line aliases ([3f135da7](https://github.com/thedannywahl/cssdoc/commit/3f135da7))
- **docs:** Freeze arbitrary VitePress snippets ([dca1a437](https://github.com/thedannywahl/cssdoc/commit/dca1a437))
- **docs:** Freeze arbitrary data loaders ([bba176a1](https://github.com/thedannywahl/cssdoc/commit/bba176a1))
- **docs:** Refresh current docs on release branches ([29a46912](https://github.com/thedannywahl/cssdoc/commit/29a46912))
- **docs:** Retire inactive previews without redirects ([771a1a4a](https://github.com/thedannywahl/cssdoc/commit/771a1a4a))
- **docs:** Enforce site size budget ([86a4b1e5](https://github.com/thedannywahl/cssdoc/commit/86a4b1e5))
- **vscode:** Ship the language server as an ES module ([946663cb](https://github.com/thedannywahl/cssdoc/commit/946663cb))
- **rules:** Add shared diagnostic catalog ([df9b1b2e](https://github.com/thedannywahl/cssdoc/commit/df9b1b2e))
- **rules:** Add pass and fail examples for every rule ([f0f6bc64](https://github.com/thedannywahl/cssdoc/commit/f0f6bc64))
- **docs:** Show each rule's examples on the lint reference ([5a31e082](https://github.com/thedannywahl/cssdoc/commit/5a31e082))
- **providers:** Use webref data for CSS and elements ([7789bc4f](https://github.com/thedannywahl/cssdoc/commit/7789bc4f))
- **rules:** ⚠️  Remove alias-requires-canonical ([fa48fb61](https://github.com/thedannywahl/cssdoc/commit/fa48fb61))
- **regex:** Add CSS_VENDOR_PREFIX ([b06a1984](https://github.com/thedannywahl/cssdoc/commit/b06a1984))
- Configure generator documentation links ([47f8576c](https://github.com/thedannywahl/cssdoc/commit/47f8576c))
- Align HTML section ordering and remarks ([f6578e4b](https://github.com/thedannywahl/cssdoc/commit/f6578e4b))
- Render related records in HTML ([7c40119b](https://github.com/thedannywahl/cssdoc/commit/7c40119b))
- Resolve membership and inherit surface documentation ([6b733b32](https://github.com/thedannywahl/cssdoc/commit/6b733b32))
- **docs:** Add PreviewNotFound component for unavailable previews ([9c240607](https://github.com/thedannywahl/cssdoc/commit/9c240607))
- **tests:** Enhance structure highlighting and add tests for multiline at-rules ([f457f5b8](https://github.com/thedannywahl/cssdoc/commit/f457f5b8))
- **config:** Add style rules for vitest matchers ([d7f9beb5](https://github.com/thedannywahl/cssdoc/commit/d7f9beb5))
- **docs:** In-memory next preview for local authoring ([c47751df](https://github.com/thedannywahl/cssdoc/commit/c47751df))
- Enhance button example rendering with syntax highlighting ([dbcf3c91](https://github.com/thedannywahl/cssdoc/commit/dbcf3c91))
- Enhance commitlint configuration and CI workflows for legacy support ([7da4b788](https://github.com/thedannywahl/cssdoc/commit/7da4b788))

### 🔥 Performance

- Avoid css parser in prose helpers ([74ebe3e9](https://github.com/thedannywahl/cssdoc/commit/74ebe3e9))
- **regex:** Hoist stateless parser and provider matchers ([646ab582](https://github.com/thedannywahl/cssdoc/commit/646ab582))
- **regex:** Prevent quadratic token rescanning ([06e6d3b9](https://github.com/thedannywahl/cssdoc/commit/06e6d3b9))
- **regex:** Omit unused pattern registry from bundles ([47bcbd77](https://github.com/thedannywahl/cssdoc/commit/47bcbd77))
- **providers:** Avoid semantic parsing for highlighting ([eb5df627](https://github.com/thedannywahl/cssdoc/commit/eb5df627))
- **core:** Index doc block source segments ([8ccc2d6a](https://github.com/thedannywahl/cssdoc/commit/8ccc2d6a))
- **providers:** Skip unused diagnostic tag lookups ([8be35f85](https://github.com/thedannywahl/cssdoc/commit/8be35f85))
- **index:** Index duplicate record references ([4f63ae02](https://github.com/thedannywahl/cssdoc/commit/4f63ae02))
- **core:** Cache selector identities ([011516d8](https://github.com/thedannywahl/cssdoc/commit/011516d8))
- **config:** Reuse valid diamond ancestors ([db5d2783](https://github.com/thedannywahl/cssdoc/commit/db5d2783))
- **config:** Cache invalid acyclic config layers ([0194a9b6](https://github.com/thedannywahl/cssdoc/commit/0194a9b6))
- **config:** Share compiled schema validator ([49eb2370](https://github.com/thedannywahl/cssdoc/commit/49eb2370))
- **config:** Skip repeated diagnostic branches ([539a2726](https://github.com/thedannywahl/cssdoc/commit/539a2726))
- **config:** Cache ordered configuration layers ([587276ff](https://github.com/thedannywahl/cssdoc/commit/587276ff))
- **core:** Scan prose blocks in source order ([6ddb3320](https://github.com/thedannywahl/cssdoc/commit/6ddb3320))
- **language-server:** Debounce document diagnostics ([4382a95c](https://github.com/thedannywahl/cssdoc/commit/4382a95c))
- **language-server:** Reuse configs within rebuilds ([eec79454](https://github.com/thedannywahl/cssdoc/commit/eec79454))
- **index:** Cache occurrence normalization ([f3830481](https://github.com/thedannywahl/cssdoc/commit/f3830481))
- **config:** Cache parsed provider files ([93302d20](https://github.com/thedannywahl/cssdoc/commit/93302d20))
- **core:** Index example prose during extraction ([9f53689d](https://github.com/thedannywahl/cssdoc/commit/9f53689d))
- Benchmark shared scenario projects ([9dd43d38](https://github.com/thedannywahl/cssdoc/commit/9dd43d38))
- **language-server:** Skip discovery for content edits ([1c75c93d](https://github.com/thedannywahl/cssdoc/commit/1c75c93d))
- **language-server:** Refresh affected scopes only ([b4925694](https://github.com/thedannywahl/cssdoc/commit/b4925694))
- **core:** Cache destination reference parsing ([9b8563ff](https://github.com/thedannywahl/cssdoc/commit/9b8563ff))
- **language-server:** Cache open document indexes ([f32e3445](https://github.com/thedannywahl/cssdoc/commit/f32e3445))
- **language-server:** Skip unrelated save refreshes ([43f3b8e4](https://github.com/thedannywahl/cssdoc/commit/43f3b8e4))
- **language-server:** Reuse document value analysis ([246159ee](https://github.com/thedannywahl/cssdoc/commit/246159ee))
- **config:** Cache live project source overrides ([5244c3ab](https://github.com/thedannywahl/cssdoc/commit/5244c3ab))
- **language-server:** Skip unrelated JSON save refreshes ([0759d543](https://github.com/thedannywahl/cssdoc/commit/0759d543))
- **language-server:** Refresh dependent provider scopes ([8964092f](https://github.com/thedannywahl/cssdoc/commit/8964092f))
- **language-server:** Scope JSON provider refreshes ([8aa4c28a](https://github.com/thedannywahl/cssdoc/commit/8aa4c28a))
- **language-server:** Scope known config refreshes ([fd488452](https://github.com/thedannywahl/cssdoc/commit/fd488452))
- **language-server:** Track resolved package providers ([dfc27dd4](https://github.com/thedannywahl/cssdoc/commit/dfc27dd4))
- **cli:** Reuse resolved project per configuration ([0dd864ea](https://github.com/thedannywahl/cssdoc/commit/0dd864ea))
- **language-server:** Index semantic token positions ([4317b290](https://github.com/thedannywahl/cssdoc/commit/4317b290))
- **core:** Index record selector subjects ([b2d61c25](https://github.com/thedannywahl/cssdoc/commit/b2d61c25))
- **language-server:** Avoid needless completion indexing ([23fd586d](https://github.com/thedannywahl/cssdoc/commit/23fd586d))
- **core:** Reuse record comment blocks ([3116b2d2](https://github.com/thedannywahl/cssdoc/commit/3116b2d2))
- **language-server:** Coalesce scoped edit validation ([fd8fd706](https://github.com/thedannywahl/cssdoc/commit/fd8fd706))
- **language-server:** Reuse scope inputs on source edits ([e9daa3dd](https://github.com/thedannywahl/cssdoc/commit/e9daa3dd))
- **language-server:** Defer embedded parser construction ([f09c630f](https://github.com/thedannywahl/cssdoc/commit/f09c630f))
- **core:** Cache CSS identity normalization ([b4d55ce9](https://github.com/thedannywahl/cssdoc/commit/b4d55ce9))
- **docs:** Compact archived API navigation ([3091ad60](https://github.com/thedannywahl/cssdoc/commit/3091ad60))
- **docs:** Omit symbol trees from sidebars ([0e81cf6f](https://github.com/thedannywahl/cssdoc/commit/0e81cf6f))
- **docs:** Skip preview API generation without preview ([6f173b93](https://github.com/thedannywahl/cssdoc/commit/6f173b93))

### 🩹 Fixes

- **docs:** Document completion text edits ([94e986e6](https://github.com/thedannywahl/cssdoc/commit/94e986e6))
- **docs:** Clarify release process and include docs build in command ([6f9fc3be](https://github.com/thedannywahl/cssdoc/commit/6f9fc3be))
- **zed:** Pin language server 0.20.1 ([1d50d59e](https://github.com/thedannywahl/cssdoc/commit/1d50d59e))
- **zed:** Update language server version to 0.20.1 ([011ee86b](https://github.com/thedannywahl/cssdoc/commit/011ee86b))
- **gitignore:** Add .claude/plans/ to ignore list ([0030a32d](https://github.com/thedannywahl/cssdoc/commit/0030a32d))
- **config:** Preserve inherited global precedence ([6b37e799](https://github.com/thedannywahl/cssdoc/commit/6b37e799))
- **lint:** Honor directive diagnostic severity ([26ad87ee](https://github.com/thedannywahl/cssdoc/commit/26ad87ee))
- **lint:** Pass configured rule options to authoring checks ([105f7330](https://github.com/thedannywahl/cssdoc/commit/105f7330))
- **language-server:** Apply file rule overrides ([b4929677](https://github.com/thedannywahl/cssdoc/commit/b4929677))
- **core:** Preserve unframed prose markers ([47f6afa1](https://github.com/thedannywahl/cssdoc/commit/47f6afa1))
- **core:** Track nested structure record boundaries ([01244e24](https://github.com/thedannywahl/cssdoc/commit/01244e24))
- **embedded:** Surface parsing failures ([0dc12e5e](https://github.com/thedannywahl/cssdoc/commit/0dc12e5e))
- **core:** Retain structure at-rules and header spacing ([81d71ae9](https://github.com/thedannywahl/cssdoc/commit/81d71ae9))
- **html:** Restrict navigation link destinations ([5b20f578](https://github.com/thedannywahl/cssdoc/commit/5b20f578))
- Close unfinished Markdown prose fences ([dd267fb9](https://github.com/thedannywahl/cssdoc/commit/dd267fb9))
- Preserve blockquotes in Markdown prose ([1785dd99](https://github.com/thedannywahl/cssdoc/commit/1785dd99))
- Keep Vue interpolation literal in Markdown code ([833a8fc1](https://github.com/thedannywahl/cssdoc/commit/833a8fc1))
- Protect generated Markdown structure and fences ([253ec451](https://github.com/thedannywahl/cssdoc/commit/253ec451))
- Preserve plain text in inline link labels ([9197fe91](https://github.com/thedannywahl/cssdoc/commit/9197fe91))
- Keep inline link labels plain in highlighting ([51b52d67](https://github.com/thedannywahl/cssdoc/commit/51b52d67))
- Render escaped inline openers literally ([eacb240b](https://github.com/thedannywahl/cssdoc/commit/eacb240b))
- Respect markdown example prose in hover ([cedf5fa9](https://github.com/thedannywahl/cssdoc/commit/cedf5fa9))
- Sanitize unsafe markdown links in hover ([1598184c](https://github.com/thedannywahl/cssdoc/commit/1598184c))
- Prevent inline text from becoming vue attributes ([244d8c4b](https://github.com/thedannywahl/cssdoc/commit/244d8c4b))
- Omit private notes from public JSON ([52cf5199](https://github.com/thedannywahl/cssdoc/commit/52cf5199))
- Treat unkeyed reference candidates as unavailable ([c54c3856](https://github.com/thedannywahl/cssdoc/commit/c54c3856))
- Synchronize private tag consumers ([29a1311d](https://github.com/thedannywahl/cssdoc/commit/29a1311d))
- Expose css parser in bundled language server ([6fb302ae](https://github.com/thedannywahl/cssdoc/commit/6fb302ae))
- Preserve whitespace in member reference subjects ([70a668ce](https://github.com/thedannywahl/cssdoc/commit/70a668ce))
- Expose selector helpers in bundled server ([9262844e](https://github.com/thedannywahl/cssdoc/commit/9262844e))
- Align index record boundaries with parser ([505af668](https://github.com/thedannywahl/cssdoc/commit/505af668))
- Compare media numbers without precision loss ([a8dcc62f](https://github.com/thedannywahl/cssdoc/commit/a8dcc62f))
- Validate media type condition operators ([66508a66](https://github.com/thedannywahl/cssdoc/commit/66508a66))
- Preserve query number token types ([61d8c8fa](https://github.com/thedannywahl/cssdoc/commit/61d8c8fa))
- Close phase two projection gaps ([f49fb19a](https://github.com/thedannywahl/cssdoc/commit/f49fb19a))
- Preserve unmatched inline backtick ownership ([f1fe446d](https://github.com/thedannywahl/cssdoc/commit/f1fe446d))
- **providers:** Report annotation reference IDs ([2c2d5f72](https://github.com/thedannywahl/cssdoc/commit/2c2d5f72))
- **types:** Preserve ambient parser declarations ([1c426408](https://github.com/thedannywahl/cssdoc/commit/1c426408))
- **config:** Validate provider models against the shared core schema ([0c7d31be](https://github.com/thedannywahl/cssdoc/commit/0c7d31be))
- **lint:** Inherit shared TSDoc tags in core ([071932b6](https://github.com/thedannywahl/cssdoc/commit/071932b6))
- **lint:** Enforce Vue category policy in scoped runs ([f15453a7](https://github.com/thedannywahl/cssdoc/commit/f15453a7))
- **lint:** Align native and plugin regex contracts ([016b2c31](https://github.com/thedannywahl/cssdoc/commit/016b2c31))
- **docs:** Remove redundant CodeMirror state import ([16783438](https://github.com/thedannywahl/cssdoc/commit/16783438))
- **docs:** Split client bundles and enforce payload budgets ([897162ba](https://github.com/thedannywahl/cssdoc/commit/897162ba))
- **lint:** Preserve JSON checks in the docs config ([a9d626d4](https://github.com/thedannywahl/cssdoc/commit/a9d626d4))
- **regex:** Synchronize generated schemas and grammars ([39f81894](https://github.com/thedannywahl/cssdoc/commit/39f81894))
- **lint:** Keep native regex autofixes consistent ([c03755f2](https://github.com/thedannywahl/cssdoc/commit/c03755f2))
- **regex:** Simplify captures and prefer complete token alternatives ([c83e0a09](https://github.com/thedannywahl/cssdoc/commit/c83e0a09))
- **regex:** Enforce capture contracts in readers and generation ([4e598daa](https://github.com/thedannywahl/cssdoc/commit/4e598daa))
- **regex:** Clear capture generator lint warnings ([eb546e1a](https://github.com/thedannywahl/cssdoc/commit/eb546e1a))
- **fallow:** Model tooling consumers and resolve editor imports ([3792b6e6](https://github.com/thedannywahl/cssdoc/commit/3792b6e6))
- **fallow:** Isolate native mutation runner scopes ([f1832635](https://github.com/thedannywahl/cssdoc/commit/f1832635))
- **tooling:** Exclude coverage reports from JSON lint ([640809a1](https://github.com/thedannywahl/cssdoc/commit/640809a1))
- **index:** Resolve visibility without name shortcuts ([9a9ae159](https://github.com/thedannywahl/cssdoc/commit/9a9ae159))
- **index:** Distinguish legacy modifier canonical links ([1cc47f17](https://github.com/thedannywahl/cssdoc/commit/1cc47f17))
- **providers:** Validate directive rule applicability ([89b95fe5](https://github.com/thedannywahl/cssdoc/commit/89b95fe5))
- **eslint:** Remove ineffective preset rule settings ([e5d8be05](https://github.com/thedannywahl/cssdoc/commit/e5d8be05))
- **config:** Identify unknown schema properties ([f7f50091](https://github.com/thedannywahl/cssdoc/commit/f7f50091))
- **config:** Resolve diamond inheritance in layer order ([04f6bd4a](https://github.com/thedannywahl/cssdoc/commit/04f6bd4a))
- **config:** Apply rule overrides in inheritance order ([fe4005c7](https://github.com/thedannywahl/cssdoc/commit/fe4005c7))
- **config:** Merge inherited rule option fields ([47781106](https://github.com/thedannywahl/cssdoc/commit/47781106))
- **lint:** Reject invalid authoring configurations ([26f5fdd5](https://github.com/thedannywahl/cssdoc/commit/26f5fdd5))
- **lint:** Report unavailable provider context ([30a5641b](https://github.com/thedannywahl/cssdoc/commit/30a5641b))
- **core:** Parse CSS-aware description boundaries ([6c6ace02](https://github.com/thedannywahl/cssdoc/commit/6c6ace02))
- **config:** Validate versioned migration inputs ([3c10b3b1](https://github.com/thedannywahl/cssdoc/commit/3c10b3b1))
- **benchmarks:** Type migrated benchmark scripts ([56571139](https://github.com/thedannywahl/cssdoc/commit/56571139))
- **tooling:** Track script regex capture contracts ([5b7e744b](https://github.com/thedannywahl/cssdoc/commit/5b7e744b))
- **language-server:** Respect incomplete provider scopes ([ed130b65](https://github.com/thedannywahl/cssdoc/commit/ed130b65))
- **model:** Preserve authored property descriptor provenance ([bbd44dc4](https://github.com/thedannywahl/cssdoc/commit/bbd44dc4))
- **model:** Separate initial values from defaults ([4e1e38f0](https://github.com/thedannywahl/cssdoc/commit/4e1e38f0))
- **generators:** Export registered initial values ([41115ec9](https://github.com/thedannywahl/cssdoc/commit/41115ec9))
- **core:** Keep consumed tokens AST-derived ([225c7966](https://github.com/thedannywahl/cssdoc/commit/225c7966))
- **core:** Keep condition entries AST-derived ([270eb49a](https://github.com/thedannywahl/cssdoc/commit/270eb49a))
- **index:** Reconcile authored scope preludes ([ab92d9f3](https://github.com/thedannywahl/cssdoc/commit/ab92d9f3))
- **providers:** Validate shadow part subjects ([1e661cae](https://github.com/thedannywahl/cssdoc/commit/1e661cae))
- **providers:** Resolve shadow parts by CSS identifier ([126f8ae0](https://github.com/thedannywahl/cssdoc/commit/126f8ae0))
- **providers:** Resolve named at-rule surfaces ([adaef362](https://github.com/thedannywahl/cssdoc/commit/adaef362))
- **index:** Reconcile authored condition preludes ([62d30f55](https://github.com/thedannywahl/cssdoc/commit/62d30f55))
- **providers:** Resolve pseudo-elements with CSS selectors ([e3f8fd99](https://github.com/thedannywahl/cssdoc/commit/e3f8fd99))
- **providers:** Validate authored part selectors ([760b16ef](https://github.com/thedannywahl/cssdoc/commit/760b16ef))
- **core:** Normalize attribute modifier identities ([f8cb22c1](https://github.com/thedannywahl/cssdoc/commit/f8cb22c1))
- **providers:** Require CSS-backed guidance targets ([bef27532](https://github.com/thedannywahl/cssdoc/commit/bef27532))
- **providers:** Resolve targeted guidance by selector ([55c2c75f](https://github.com/thedannywahl/cssdoc/commit/55c2c75f))
- **providers:** Match attribute part selectors canonically ([ecba09b0](https://github.com/thedannywahl/cssdoc/commit/ecba09b0))
- **providers:** Normalize authored part selector identities ([c45586bc](https://github.com/thedannywahl/cssdoc/commit/c45586bc))
- **providers:** Resolve escaped part selector names ([0d188990](https://github.com/thedannywahl/cssdoc/commit/0d188990))
- **markdown:** Honor targeted remark prose modes ([bbcf36c3](https://github.com/thedannywahl/cssdoc/commit/bbcf36c3))
- **eslint:** Extract custom property names from registrations ([b86228d4](https://github.com/thedannywahl/cssdoc/commit/b86228d4))
- Preserve valid JSONC during rule migration ([8f0278da](https://github.com/thedannywahl/cssdoc/commit/8f0278da))
- Report legacy CSS doc syntax during migration ([3329e97e](https://github.com/thedannywahl/cssdoc/commit/3329e97e))
- Report removed demo integrations during migration ([c1d68dd4](https://github.com/thedannywahl/cssdoc/commit/c1d68dd4))
- Report unrecognized remark kinds during migration ([d0e4899f](https://github.com/thedannywahl/cssdoc/commit/d0e4899f))
- Report legacy standalone modifier metadata ([3f29224a](https://github.com/thedannywahl/cssdoc/commit/3f29224a))
- Add dividers to legacy example tags ([1bba459d](https://github.com/thedannywahl/cssdoc/commit/1bba459d))
- Migrate private remarks to private remark blocks ([528916b9](https://github.com/thedannywahl/cssdoc/commit/528916b9))
- Preserve member lists during migration ([4c2d77d3](https://github.com/thedannywahl/cssdoc/commit/4c2d77d3))
- Lint aliased structure part selectors ([6e338739](https://github.com/thedannywahl/cssdoc/commit/6e338739))
- **config:** Locate unsupported migration keys ([a58a3fbc](https://github.com/thedannywahl/cssdoc/commit/a58a3fbc))
- **docs:** Stop recursive TypeDoc validation warnings ([8c380ac5](https://github.com/thedannywahl/cssdoc/commit/8c380ac5))
- Update minimumReleaseAgeExclude to simplify peer dependency rules ([6ed5aa28](https://github.com/thedannywahl/cssdoc/commit/6ed5aa28))
- **docs:** Use 0.20 version route ([ff213004](https://github.com/thedannywahl/cssdoc/commit/ff213004))
- **docs:** Mark latest and next version banners ([a1701f21](https://github.com/thedannywahl/cssdoc/commit/a1701f21))
- **docs:** Remove unnecessary styles from version banner ([63089300](https://github.com/thedannywahl/cssdoc/commit/63089300))
- **docs:** Remove beta badge from Playground documentation ([d38357e2](https://github.com/thedannywahl/cssdoc/commit/d38357e2))
- **docs:** Own schema validation dependencies and publishing steps ([b612a5b4](https://github.com/thedannywahl/cssdoc/commit/b612a5b4))
- **tooling:** Align Fallow ownership with released documentation ([f98a92ea](https://github.com/thedannywahl/cssdoc/commit/f98a92ea))
- **core:** Interpret modifier header metadata ([d8d9ce24](https://github.com/thedannywahl/cssdoc/commit/d8d9ce24))
- **core:** Parse element profile metadata ([00faba2c](https://github.com/thedannywahl/cssdoc/commit/00faba2c))
- **core:** Handle duplicate element profile metadata ([343e8340](https://github.com/thedannywahl/cssdoc/commit/343e8340))
- **gitignore:** Add patterns to ignore pnpm-store and probe files ([6df15c86](https://github.com/thedannywahl/cssdoc/commit/6df15c86))
- **config:** Migrate legacy modifier flags ([e057e7f8](https://github.com/thedannywahl/cssdoc/commit/e057e7f8))
- **core:** Keep modifier flags out of prose semantics ([7ae5333e](https://github.com/thedannywahl/cssdoc/commit/7ae5333e))
- **config:** Flag legacy modifier relationships for review ([2a589418](https://github.com/thedannywahl/cssdoc/commit/2a589418))
- **core:** Keep modifier relationships out of prose ([633283b4](https://github.com/thedannywahl/cssdoc/commit/633283b4))
- **providers:** Diagnose unbacked modifier metadata ([3e70b9c0](https://github.com/thedannywahl/cssdoc/commit/3e70b9c0))
- **config:** Migrate bare modifier deprecation ([0f64d7ac](https://github.com/thedannywahl/cssdoc/commit/0f64d7ac))
- **config:** Migrate direct modifier relationship links ([53b4bc0a](https://github.com/thedannywahl/cssdoc/commit/53b4bc0a))
- **core:** Scan selector metadata outside CSS syntax ([3451ba06](https://github.com/thedannywahl/cssdoc/commit/3451ba06))
- **core:** Require CSS backing for authored surfaces ([5d5d3656](https://github.com/thedannywahl/cssdoc/commit/5d5d3656))
- **providers:** Preserve authored modifier subjects ([a0d29472](https://github.com/thedannywahl/cssdoc/commit/a0d29472))
- **providers:** Validate modifier relationship targets ([563cbd9a](https://github.com/thedannywahl/cssdoc/commit/563cbd9a))
- **core:** Resolve modifier relationships against CSS ([b17c0080](https://github.com/thedannywahl/cssdoc/commit/b17c0080))
- **spec:** Describe scoped metadata and block effects ([38eea862](https://github.com/thedannywahl/cssdoc/commit/38eea862))
- **core:** Preserve nested selector list scope ([618b0264](https://github.com/thedannywahl/cssdoc/commit/618b0264))
- **core:** Preserve colliding surface annotations ([8cbdbeba](https://github.com/thedannywahl/cssdoc/commit/8cbdbeba))
- **core:** Detect wrapper structure name collisions ([3b9aeb4a](https://github.com/thedannywahl/cssdoc/commit/3b9aeb4a))
- **providers:** Resolve CSS-backed wrapper effect targets ([89f5dace](https://github.com/thedannywahl/cssdoc/commit/89f5dace))
- **providers:** Avoid obsolete summary scaffold ([66a79f65](https://github.com/thedannywahl/cssdoc/commit/66a79f65))
- **providers:** Suggest scoped relationship metadata ([bdb0cde2](https://github.com/thedannywahl/cssdoc/commit/bdb0cde2))
- **config:** Verify migrated modifier relationship endpoints ([0ee6feb1](https://github.com/thedannywahl/cssdoc/commit/0ee6feb1))
- **config:** Flag doc-only modifiers during migration ([e47535cb](https://github.com/thedannywahl/cssdoc/commit/e47535cb))
- **config:** Preserve conflicting legacy replacements for review ([e8ecaab4](https://github.com/thedannywahl/cssdoc/commit/e8ecaab4))
- **config:** Flag authored alias migrations for review ([2593ca69](https://github.com/thedannywahl/cssdoc/commit/2593ca69))
- **core:** Separate stage and version headers from prose ([4c4dba82](https://github.com/thedannywahl/cssdoc/commit/4c4dba82))
- **spec:** Remove legacy inline inheritance ([5098f11a](https://github.com/thedannywahl/cssdoc/commit/5098f11a))
- **syntax:** Sync generated tag vocabulary ([7a414ee7](https://github.com/thedannywahl/cssdoc/commit/7a414ee7))
- **docs:** Restore TypeDoc generation ([f2804749](https://github.com/thedannywahl/cssdoc/commit/f2804749))
- **providers:** Scaffold safe record header descriptions ([1a5d4628](https://github.com/thedannywahl/cssdoc/commit/1a5d4628))
- **toolchain:** Align integration fixtures with 1.0 grammar ([195b210f](https://github.com/thedannywahl/cssdoc/commit/195b210f))
- **config:** Preserve legacy summaries and report property defaults ([3d61baf2](https://github.com/thedannywahl/cssdoc/commit/3d61baf2))
- **generators:** Project public content before export ([83483a0b](https://github.com/thedannywahl/cssdoc/commit/83483a0b))
- **core:** Preserve inherited example privacy ([ce8c0682](https://github.com/thedannywahl/cssdoc/commit/ce8c0682))
- **emitters:** Preflight nested output destinations ([ccb5ac39](https://github.com/thedannywahl/cssdoc/commit/ccb5ac39))
- **llms:** Sanitize authored digest prose ([59b83d51](https://github.com/thedannywahl/cssdoc/commit/59b83d51))
- **core:** Parse empty slot and deprecation dividers ([fdd02f67](https://github.com/thedannywahl/cssdoc/commit/fdd02f67))
- **core:** Preserve descendant part selectors ([328f8457](https://github.com/thedannywahl/cssdoc/commit/328f8457))
- **config:** Migrate CSS-backed positional aliases ([8803f774](https://github.com/thedannywahl/cssdoc/commit/8803f774))
- **core:** Parse complete modifier subjects ([d54cd469](https://github.com/thedannywahl/cssdoc/commit/d54cd469))
- **config:** Migrate positional modifier names ([09f72360](https://github.com/thedannywahl/cssdoc/commit/09f72360))
- **json:** Project links using complete snapshots ([a707c4ce](https://github.com/thedannywahl/cssdoc/commit/a707c4ce))
- **providers:** Apply tag severities to empty prose ([423788a4](https://github.com/thedannywahl/cssdoc/commit/423788a4))
- **lint:** Honor host severity precedence ([8f702f9e](https://github.com/thedannywahl/cssdoc/commit/8f702f9e))
- **core:** Retain elements with invalid profiles ([42515dbe](https://github.com/thedannywahl/cssdoc/commit/42515dbe))
- **embedded:** Match complete style tag names ([04255a5d](https://github.com/thedannywahl/cssdoc/commit/04255a5d))
- **providers:** Align membership reciprocity defaults ([6d4fd2a5](https://github.com/thedannywahl/cssdoc/commit/6d4fd2a5))
- **typedoc:** Forward markdown builder options ([03d92fc5](https://github.com/thedannywahl/cssdoc/commit/03d92fc5))
- **core:** Close fences when containers end ([ffdbc502](https://github.com/thedannywahl/cssdoc/commit/ffdbc502))
- **json:** Preflight per-record destinations ([ebbb8fa6](https://github.com/thedannywahl/cssdoc/commit/ebbb8fa6))
- **config:** Migrate aliases with header metadata ([f3f5ee52](https://github.com/thedannywahl/cssdoc/commit/f3f5ee52))
- **config:** Allow tag-only file overrides ([f9ccdf83](https://github.com/thedannywahl/cssdoc/commit/f9ccdf83))
- **config:** Match relative override globs ([7140d2bf](https://github.com/thedannywahl/cssdoc/commit/7140d2bf))
- **release:** Preserve prerelease flags on asset uploads ([5462349d](https://github.com/thedannywahl/cssdoc/commit/5462349d))
- **config:** Clear reset example filters ([35eb6159](https://github.com/thedannywahl/cssdoc/commit/35eb6159))
- **release:** Label patch previews correctly ([75c14a88](https://github.com/thedannywahl/cssdoc/commit/75c14a88))
- **config:** Guard migration edits and map review ranges ([4c47785d](https://github.com/thedannywahl/cssdoc/commit/4c47785d))
- **release:** Reject reused release versions ([07043e8f](https://github.com/thedannywahl/cssdoc/commit/07043e8f))
- **config:** Reject invalid migration input encoding ([bdceb3d7](https://github.com/thedannywahl/cssdoc/commit/bdceb3d7))
- **config:** Include new files when resuming migration ([20b18eff](https://github.com/thedannywahl/cssdoc/commit/20b18eff))
- **config:** Report legacy element profiles ([44f072bc](https://github.com/thedannywahl/cssdoc/commit/44f072bc))
- **tmlanguage:** Shield inline code from tag highlighting ([2d8c5cf5](https://github.com/thedannywahl/cssdoc/commit/2d8c5cf5))
- **providers:** Validate wildcard modifier families ([79f5003f](https://github.com/thedannywahl/cssdoc/commit/79f5003f))
- **config:** Show complete extends cycle ([e90e5a05](https://github.com/thedannywahl/cssdoc/commit/e90e5a05))
- **config:** Invalidate cached config layers ([6b336dd6](https://github.com/thedannywahl/cssdoc/commit/6b336dd6))
- **core:** Reject incomplete inheritance chains ([466aa29e](https://github.com/thedannywahl/cssdoc/commit/466aa29e))
- **config:** Retain journal source version during recovery ([0cee26e5](https://github.com/thedannywahl/cssdoc/commit/0cee26e5))
- **providers:** Prioritize missing remark dividers ([bbb07366](https://github.com/thedannywahl/cssdoc/commit/bbb07366))
- **config:** Preserve portable provider source keys ([0ee75d97](https://github.com/thedannywahl/cssdoc/commit/0ee75d97))
- **config:** Reject nonportable provider provenance ([46763d2e](https://github.com/thedannywahl/cssdoc/commit/46763d2e))
- **core:** Honor remark-kind inheritance policies ([25c40e08](https://github.com/thedannywahl/cssdoc/commit/25c40e08))
- **config:** Reject invalid UTF-8 project inputs ([88cdb434](https://github.com/thedannywahl/cssdoc/commit/88cdb434))
- **config:** Reject incomplete project configurations ([a29a85fb](https://github.com/thedannywahl/cssdoc/commit/a29a85fb))
- **providers:** Resolve inheritance diagnostic references ([732f569d](https://github.com/thedannywahl/cssdoc/commit/732f569d))
- **index:** Project prose in its owning scope ([b9564012](https://github.com/thedannywahl/cssdoc/commit/b9564012))
- **core:** Honor destination reference scopes ([56a38f58](https://github.com/thedannywahl/cssdoc/commit/56a38f58))
- **index:** Preserve public annotation references ([febab866](https://github.com/thedannywahl/cssdoc/commit/febab866))
- **providers:** Clarify directive reason separator ([749ecb48](https://github.com/thedannywahl/cssdoc/commit/749ecb48))
- **core:** Validate metadata as CSS identifiers ([485169ad](https://github.com/thedannywahl/cssdoc/commit/485169ad))
- **embedded:** Recognize Markdown fence boundaries ([e8a8b87a](https://github.com/thedannywahl/cssdoc/commit/e8a8b87a))
- **eslint:** Expose package version in plugin metadata ([4f75060d](https://github.com/thedannywahl/cssdoc/commit/4f75060d))
- **emitters:** Validate portable output destinations ([5f5f542f](https://github.com/thedannywahl/cssdoc/commit/5f5f542f))
- **json:** Preflight empty record output directory ([abf7d749](https://github.com/thedannywahl/cssdoc/commit/abf7d749))
- **lint:** Canonicalize host tag severity overrides ([052f045b](https://github.com/thedannywahl/cssdoc/commit/052f045b))
- **lint:** Reject unknown host rule names ([54fd5d2c](https://github.com/thedannywahl/cssdoc/commit/54fd5d2c))
- **providers:** Escape authored HTML in hover prose ([c9e4d1a1](https://github.com/thedannywahl/cssdoc/commit/c9e4d1a1))
- **providers:** Retain authored diagnostic tag scopes ([9f2ac004](https://github.com/thedannywahl/cssdoc/commit/9f2ac004))
- **providers:** Tag remaining authored diagnostics ([fe7335dc](https://github.com/thedannywahl/cssdoc/commit/fe7335dc))
- **providers:** Diagnose malformed directive reasons once ([78e37af5](https://github.com/thedannywahl/cssdoc/commit/78e37af5))
- **core:** Reject legacy element profile prefixes ([3f826bf1](https://github.com/thedannywahl/cssdoc/commit/3f826bf1))
- **core:** Restrict element groups to own keys ([adfe0d63](https://github.com/thedannywahl/cssdoc/commit/adfe0d63))
- **providers:** Report unattached leading prose ([9d06918d](https://github.com/thedannywahl/cssdoc/commit/9d06918d))
- **core:** Preserve structure at-rule statements ([cc78ea23](https://github.com/thedannywahl/cssdoc/commit/cc78ea23))
- **core:** Preserve bodies after malformed example headers ([8c4080e4](https://github.com/thedannywahl/cssdoc/commit/8c4080e4))
- **core:** Retain configured example metadata ([4ae76ee8](https://github.com/thedannywahl/cssdoc/commit/4ae76ee8))
- **markdown:** Preserve safe prose autolinks ([c0d0fcb6](https://github.com/thedannywahl/cssdoc/commit/c0d0fcb6))
- **eslint:** Apply configuration to class usage index ([a7a82ce9](https://github.com/thedannywahl/cssdoc/commit/a7a82ce9))
- **release:** Use major-minor keys for stable docs ([adcd26a8](https://github.com/thedannywahl/cssdoc/commit/adcd26a8))
- **docs:** Allow removing legacy archive from registry ([f7e59033](https://github.com/thedannywahl/cssdoc/commit/f7e59033))
- **core:** Normalize documented scope preludes ([37cc4a67](https://github.com/thedannywahl/cssdoc/commit/37cc4a67))
- **core:** Normalize documented condition preludes ([6cd769b0](https://github.com/thedannywahl/cssdoc/commit/6cd769b0))
- **index:** Preserve inherited field provenance ([0080a630](https://github.com/thedannywahl/cssdoc/commit/0080a630))
- **config:** Preserve comments when migrating rules ([ec44f283](https://github.com/thedannywahl/cssdoc/commit/ec44f283))
- **config:** Pin migrated schema to release ([fcf9092e](https://github.com/thedannywahl/cssdoc/commit/fcf9092e))
- **editor:** Recognize multiline directive reasons ([c50ee930](https://github.com/thedannywahl/cssdoc/commit/c50ee930))
- **config:** Validate tag-scoped rule applicability ([fd64224b](https://github.com/thedannywahl/cssdoc/commit/fd64224b))
- **lint:** Validate host tag-scoped rule options ([9b19d174](https://github.com/thedannywahl/cssdoc/commit/9b19d174))
- **lint:** Scope membership and deprecation diagnostics ([a3cd6a86](https://github.com/thedannywahl/cssdoc/commit/a3cd6a86))
- **lint:** Attribute structure and inheritance diagnostics ([a139afe4](https://github.com/thedannywahl/cssdoc/commit/a139afe4))
- **config:** Validate example source provenance ([c33b460f](https://github.com/thedannywahl/cssdoc/commit/c33b460f))
- **release:** Preserve newer previews during stable patches ([9252a0c0](https://github.com/thedannywahl/cssdoc/commit/9252a0c0))
- **core:** Ignore escaped inline code openers ([0cb9a362](https://github.com/thedannywahl/cssdoc/commit/0cb9a362))
- **core:** Inherit documentation from internal records ([01ce096b](https://github.com/thedannywahl/cssdoc/commit/01ce096b))
- **emitters:** Honor private example output ([6182c033](https://github.com/thedannywahl/cssdoc/commit/6182c033))
- **config:** Report invalid migrated surface subjects ([a2b21ddb](https://github.com/thedannywahl/cssdoc/commit/a2b21ddb))
- **tmlanguage:** Honor escaped inline-code openers ([ab9551df](https://github.com/thedannywahl/cssdoc/commit/ab9551df))
- **providers:** Accept private remark metadata ([c61c7e05](https://github.com/thedannywahl/cssdoc/commit/c61c7e05))
- **docs:** Restore 0.20 API search ([79485ba7](https://github.com/thedannywahl/cssdoc/commit/79485ba7))
- **config:** Report migrated grammar errors ([25ecbed7](https://github.com/thedannywahl/cssdoc/commit/25ecbed7))
- **language-server:** Surface invalid configuration ([f4625d5f](https://github.com/thedannywahl/cssdoc/commit/f4625d5f))
- **config:** Validate journals with their source version ([9d4a1834](https://github.com/thedannywahl/cssdoc/commit/9d4a1834))
- **config:** Code migration state failures ([7e917456](https://github.com/thedannywahl/cssdoc/commit/7e917456))
- **providers:** Retain unclosed metadata arguments ([2fe95378](https://github.com/thedannywahl/cssdoc/commit/2fe95378))
- **config:** Validate provider link source keys ([fbe9d096](https://github.com/thedannywahl/cssdoc/commit/fbe9d096))
- **core:** Remove prose divider from see text ([3e151928](https://github.com/thedannywahl/cssdoc/commit/3e151928))
- **index:** Safely render unresolved prose references ([edbfaeb9](https://github.com/thedannywahl/cssdoc/commit/edbfaeb9))
- **eslint:** Report CSS diagnostic columns accurately ([a900cbbe](https://github.com/thedannywahl/cssdoc/commit/a900cbbe))
- **language-server:** Retain hints outside workspaces ([85142349](https://github.com/thedannywahl/cssdoc/commit/85142349))
- **language-server:** Honor opened nested project scopes ([5ad0dcf1](https://github.com/thedannywahl/cssdoc/commit/5ad0dcf1))
- **language-server:** Resolve external document projects ([130755b7](https://github.com/thedannywahl/cssdoc/commit/130755b7))
- **index:** Preserve source keys in snapshot lookups ([6543f2e8](https://github.com/thedannywahl/cssdoc/commit/6543f2e8))
- **emitters:** Resolve links in authoring snapshots ([21461df5](https://github.com/thedannywahl/cssdoc/commit/21461df5))
- Render links in targeted modifier remarks ([ab12550a](https://github.com/thedannywahl/cssdoc/commit/ab12550a))
- **llms:** Retain links in targeted guidance ([45e28550](https://github.com/thedannywahl/cssdoc/commit/45e28550))
- Render equivalent repeated prose references ([48007d1f](https://github.com/thedannywahl/cssdoc/commit/48007d1f))
- **providers:** Resolve inherited hover references in source scope ([42e3156e](https://github.com/thedannywahl/cssdoc/commit/42e3156e))
- **index:** Rebase inherited author link targets ([d9373e39](https://github.com/thedannywahl/cssdoc/commit/d9373e39))
- **providers:** Project modifier hover prose by view ([41efae07](https://github.com/thedannywahl/cssdoc/commit/41efae07))
- **providers:** Project property and function hover prose ([72ffc9c1](https://github.com/thedannywahl/cssdoc/commit/72ffc9c1))
- **editor:** Project class completion documentation ([6fd4588c](https://github.com/thedannywahl/cssdoc/commit/6fd4588c))
- **providers:** Project modifier completion documentation ([498b7987](https://github.com/thedannywahl/cssdoc/commit/498b7987))
- **providers:** Project property and function completions ([7fa0361b](https://github.com/thedannywahl/cssdoc/commit/7fa0361b))
- **providers:** Render links in record hover lists ([50d9b3a1](https://github.com/thedannywahl/cssdoc/commit/50d9b3a1))
- **providers:** Label per-record private modifier prose ([f1b2bde5](https://github.com/thedannywahl/cssdoc/commit/f1b2bde5))
- **config:** Report legacy annotation legends ([3a54cc53](https://github.com/thedannywahl/cssdoc/commit/3a54cc53))
- **markdown:** Render private summary labels once ([eed29b4c](https://github.com/thedannywahl/cssdoc/commit/eed29b4c))
- Project single-value prose in its own mode ([0abb2519](https://github.com/thedannywahl/cssdoc/commit/0abb2519))
- Report removed tags in host migration ([947137e5](https://github.com/thedannywahl/cssdoc/commit/947137e5))
- Report removed directive tag scopes ([15895e48](https://github.com/thedannywahl/cssdoc/commit/15895e48))
- Update live playground examples to 1.0 grammar ([090eacfd](https://github.com/thedannywahl/cssdoc/commit/090eacfd))
- Keep playground examples version-specific ([12f686af](https://github.com/thedannywahl/cssdoc/commit/12f686af))
- Freeze examples in stable release snapshots ([4b61274d](https://github.com/thedannywahl/cssdoc/commit/4b61274d))
- Update runtime workload for summary grammar ([c4841e6b](https://github.com/thedannywahl/cssdoc/commit/c4841e6b))
- Include consumed tokens in HTML and digest output ([ce32b35b](https://github.com/thedannywahl/cssdoc/commit/ce32b35b))
- **migrate:** Report ambiguous legacy structure tags ([6a2028b7](https://github.com/thedannywahl/cssdoc/commit/6a2028b7))
- **migrate:** Preserve prose following structure ([b60715f0](https://github.com/thedannywahl/cssdoc/commit/b60715f0))
- **embedded:** Skip JavaScript regex literals ([dfab6e28](https://github.com/thedannywahl/cssdoc/commit/dfab6e28))
- **tmlanguage:** Suppress tags in multiline code spans ([258f1321](https://github.com/thedannywahl/cssdoc/commit/258f1321))
- **core:** Preserve private annotation reference ids ([be431530](https://github.com/thedannywahl/cssdoc/commit/be431530))
- **parser:** Scope escaped-backtick decoding to embedded JS ([d6ce7dd8](https://github.com/thedannywahl/cssdoc/commit/d6ce7dd8))
- **parser:** Use shared divider parsing for doc tags ([7c916844](https://github.com/thedannywahl/cssdoc/commit/7c916844))
- **parser:** Ignore record metadata when resolving names ([5049e555](https://github.com/thedannywahl/cssdoc/commit/5049e555))
- **parser:** Preserve authored description formatting ([24c7259c](https://github.com/thedannywahl/cssdoc/commit/24c7259c))
- **eslint:** ⚠️  Use configured project for class usage ([96f84478](https://github.com/thedannywahl/cssdoc/commit/96f84478))
- **language-server:** Refresh saved provider inputs ([7fe9f550](https://github.com/thedannywahl/cssdoc/commit/7fe9f550))
- **language-server:** Rebuild scopes for provider changes ([a287c1e6](https://github.com/thedannywahl/cssdoc/commit/a287c1e6))
- **markdown:** Render legacy-looking aliases as prose ([d6eb2b8b](https://github.com/thedannywahl/cssdoc/commit/d6eb2b8b))
- **emitters:** Preserve modifier relationship descriptions ([def60e8e](https://github.com/thedannywahl/cssdoc/commit/def60e8e))
- **release:** Accept formatted readme link markers ([8f80dbd7](https://github.com/thedannywahl/cssdoc/commit/8f80dbd7))
- Align tsdoc tags with 1.0 vocabulary ([4f071d20](https://github.com/thedannywahl/cssdoc/commit/4f071d20))
- **tooling:** Parse Vue suppression comments accurately ([940f127c](https://github.com/thedannywahl/cssdoc/commit/940f127c))
- **release:** Cut an untagged prepared preview ([69c04d59](https://github.com/thedannywahl/cssdoc/commit/69c04d59))
- **config:** Migrate coincident source edits safely ([cc874d66](https://github.com/thedannywahl/cssdoc/commit/cc874d66))
- **markdown:** Escape index group headings ([a31e50dc](https://github.com/thedannywahl/cssdoc/commit/a31e50dc))
- **markdown:** Track generated pages before cleanup ([e5b19dc1](https://github.com/thedannywahl/cssdoc/commit/e5b19dc1))
- **index:** Hide private relationship targets ([60e7b305](https://github.com/thedannywahl/cssdoc/commit/60e7b305))
- **core:** Read annotation privacy from headers ([2f8b1f05](https://github.com/thedannywahl/cssdoc/commit/2f8b1f05))
- **core:** Index records nested in at-rules ([22b059be](https://github.com/thedannywahl/cssdoc/commit/22b059be))
- **providers:** Validate layer lists individually ([8e2b90c1](https://github.com/thedannywahl/cssdoc/commit/8e2b90c1))
- **markdown:** Resolve related page destinations ([5ba60e47](https://github.com/thedannywahl/cssdoc/commit/5ba60e47))
- **eslint:** Honor configured usage severities ([eaea49c2](https://github.com/thedannywahl/cssdoc/commit/eaea49c2))
- **core:** Reject ambiguous functional part subjects ([0b4a2246](https://github.com/thedannywahl/cssdoc/commit/0b4a2246))
- **emitters:** Require identified single-source input ([25a95809](https://github.com/thedannywahl/cssdoc/commit/25a95809))
- **llms:** Preserve safe autolinks and escape syntax ([9b27b307](https://github.com/thedannywahl/cssdoc/commit/9b27b307))
- **emitters:** Render structured guidance links ([d1583202](https://github.com/thedannywahl/cssdoc/commit/d1583202))
- **markdown:** Render annotation line breaks ([e95a499f](https://github.com/thedannywahl/cssdoc/commit/e95a499f))
- **llms:** Include declared property descriptions ([54789aca](https://github.com/thedannywahl/cssdoc/commit/54789aca))
- **providers:** Update unknown annotation wording ([ac67c7fb](https://github.com/thedannywahl/cssdoc/commit/ac67c7fb))
- **language-server:** Respect discovery settings ([7eeb9e97](https://github.com/thedannywahl/cssdoc/commit/7eeb9e97))
- **textmate:** Inject record at-rules in CSS hosts ([bf3ab945](https://github.com/thedannywahl/cssdoc/commit/bf3ab945))
- **language-server:** Complete inline tags in context ([761dead6](https://github.com/thedannywahl/cssdoc/commit/761dead6))
- **language-server:** Leave tag prose unstyled ([958053c8](https://github.com/thedannywahl/cssdoc/commit/958053c8))
- **language-server:** Ignore unrelated watched files ([afee1d62](https://github.com/thedannywahl/cssdoc/commit/afee1d62))
- **providers:** Parse asterisks in directive reasons ([58bb6fc8](https://github.com/thedannywahl/cssdoc/commit/58bb6fc8))
- **language-server:** Scope refreshes on document close ([81464e8a](https://github.com/thedannywahl/cssdoc/commit/81464e8a))
- **language-server:** Warn about removed initialization options ([cc108def](https://github.com/thedannywahl/cssdoc/commit/cc108def))
- **cli:** Lint embedded CSS and dialects ([8ad1b8e0](https://github.com/thedannywahl/cssdoc/commit/8ad1b8e0))
- **language-server:** Project untitled host semantic tokens ([6756f649](https://github.com/thedannywahl/cssdoc/commit/6756f649))
- **migrate:** Rewrite directive reason separators ([9b97d590](https://github.com/thedannywahl/cssdoc/commit/9b97d590))
- **codemirror:** Ignore ordinary comment prose ([0e031e0f](https://github.com/thedannywahl/cssdoc/commit/0e031e0f))
- **language-server:** Handle mixed line endings in offsets ([8f7bda71](https://github.com/thedannywahl/cssdoc/commit/8f7bda71))
- **textmate:** Highlight only doc and directive comments ([1607c5c1](https://github.com/thedannywahl/cssdoc/commit/1607c5c1))
- **core:** Ignore negated selector subjects ([8f4041f3](https://github.com/thedannywahl/cssdoc/commit/8f4041f3))
- **config:** Report unknown tag support settings ([6b0d2ee4](https://github.com/thedannywahl/cssdoc/commit/6b0d2ee4))
- **migrate:** Update legacy parser tag settings ([c4cd69bb](https://github.com/thedannywahl/cssdoc/commit/c4cd69bb))
- **core:** Require annotation prose dividers ([72a7c243](https://github.com/thedannywahl/cssdoc/commit/72a7c243))
- **config:** Validate naming regex patterns ([b88c9dac](https://github.com/thedannywahl/cssdoc/commit/b88c9dac))
- **vscode-custom-data:** Preserve modifier class names ([0b13eebf](https://github.com/thedannywahl/cssdoc/commit/0b13eebf))
- **llms:** Preserve modifier names in digest ([fbca9f6a](https://github.com/thedannywahl/cssdoc/commit/fbca9f6a))
- **typedoc:** Remove unused emit precedence option ([88bbb885](https://github.com/thedannywahl/cssdoc/commit/88bbb885))
- **markdown:** Protect Vue syntax in table code ([9762fb3a](https://github.com/thedannywahl/cssdoc/commit/9762fb3a))
- **json:** Version per-record output ([f05e52b2](https://github.com/thedannywahl/cssdoc/commit/f05e52b2))
- **generators:** Render structured description links ([6bb3a483](https://github.com/thedannywahl/cssdoc/commit/6bb3a483))
- **language-server:** Target inlay hints to CSS references ([bcaa2d14](https://github.com/thedannywahl/cssdoc/commit/bcaa2d14))
- **eslint:** Read property registrations from CSS AST ([44b58ce3](https://github.com/thedannywahl/cssdoc/commit/44b58ce3))
- **embedded:** Skip style markup inside scripts ([8f627f98](https://github.com/thedannywahl/cssdoc/commit/8f627f98))
- **grammar:** Migrate and reject positional property syntax ([b47ca455](https://github.com/thedannywahl/cssdoc/commit/b47ca455))
- **embedded:** Respect script raw-text boundaries ([4233d9f9](https://github.com/thedannywahl/cssdoc/commit/4233d9f9))
- **providers:** Validate var reference argument boundaries ([77fb9cc4](https://github.com/thedannywahl/cssdoc/commit/77fb9cc4))
- **core:** Derive part identity from selector AST ([1ca67ea0](https://github.com/thedannywahl/cssdoc/commit/1ca67ea0))
- **core:** Parse selector headers with CSS AST ([9d2adf59](https://github.com/thedannywahl/cssdoc/commit/9d2adf59))
- **lint:** Reject legacy boolean rule severities ([39594500](https://github.com/thedannywahl/cssdoc/commit/39594500))
- **docs:** Select legacy navigation from registry ([c54ad1d5](https://github.com/thedannywahl/cssdoc/commit/c54ad1d5))
- **lint:** Keep parser policy in project configuration ([2e3afc1c](https://github.com/thedannywahl/cssdoc/commit/2e3afc1c))
- **providers:** Avoid cascades for unclosed profiles ([28278a61](https://github.com/thedannywahl/cssdoc/commit/28278a61))
- **providers:** Recover invalid shadow part metadata ([8df58c55](https://github.com/thedannywahl/cssdoc/commit/8df58c55))
- **cli:** Structure migration failure diagnostics ([d2799ca9](https://github.com/thedannywahl/cssdoc/commit/d2799ca9))
- **config:** Retain fingerprints for missing migration inputs ([51c164e9](https://github.com/thedannywahl/cssdoc/commit/51c164e9))
- **tooling:** Recognize expanded test size baseline ([fb3af13a](https://github.com/thedannywahl/cssdoc/commit/fb3af13a))
- **migrate:** Report undocumented surface warnings ([1a6cfd9a](https://github.com/thedannywahl/cssdoc/commit/1a6cfd9a))
- **config:** Preserve indentation of migrated comments ([f6e609b2](https://github.com/thedannywahl/cssdoc/commit/f6e609b2))
- **config:** Report local migration prose warnings ([a46d44c5](https://github.com/thedannywahl/cssdoc/commit/a46d44c5))
- **language-server:** Bound edit refresh latency ([ea55cc15](https://github.com/thedannywahl/cssdoc/commit/ea55cc15))
- **language-server:** Ignore dialect line comments in inlay hints ([b9a83230](https://github.com/thedannywahl/cssdoc/commit/b9a83230))
- **providers:** Validate record visibility placement ([82f5ecb1](https://github.com/thedannywahl/cssdoc/commit/82f5ecb1))
- **config:** Report additional local migration warnings ([e82f7fc1](https://github.com/thedannywahl/cssdoc/commit/e82f7fc1))
- **tooling:** Detect embedded CSS suppression comments ([15b0d60b](https://github.com/thedannywahl/cssdoc/commit/15b0d60b))
- **tooling:** Scan Vue preprocessor comments ([a9b6f3a4](https://github.com/thedannywahl/cssdoc/commit/a9b6f3a4))
- **config:** Retain provenance for missing migration files ([6044b328](https://github.com/thedannywahl/cssdoc/commit/6044b328))
- **language-server:** Invalidate symlinked providers ([f35939ec](https://github.com/thedannywahl/cssdoc/commit/f35939ec))
- **config:** Support explicit migration report moves ([665f0cc0](https://github.com/thedannywahl/cssdoc/commit/665f0cc0))
- **core:** Reconcile compound part identities ([c57acad7](https://github.com/thedannywahl/cssdoc/commit/c57acad7))
- **providers:** Retain part identity across aliases ([6bd7e295](https://github.com/thedannywahl/cssdoc/commit/6bd7e295))
- **embedded:** Parse mixed stylesheet dialects ([1a0ec5bd](https://github.com/thedannywahl/cssdoc/commit/1a0ec5bd))
- **embedded:** Ignore nested detector overlaps ([c1ee5966](https://github.com/thedannywahl/cssdoc/commit/c1ee5966))
- **config:** Report migration stage and descriptor warnings ([6cad106c](https://github.com/thedannywahl/cssdoc/commit/6cad106c))
- **language-server:** Report unsupported Sass syntax ([6e1ffe49](https://github.com/thedannywahl/cssdoc/commit/6e1ffe49))
- **config:** Review migrated sources against project rules ([0e22a37b](https://github.com/thedannywahl/cssdoc/commit/0e22a37b))
- **config:** Use project parsers for migration warnings ([a15d7dcc](https://github.com/thedannywahl/cssdoc/commit/a15d7dcc))
- **docs:** Render current property initial values ([160de0dd](https://github.com/thedannywahl/cssdoc/commit/160de0dd))
- **dialects:** Report unsupported indented Sass ([00d80440](https://github.com/thedannywahl/cssdoc/commit/00d80440))
- **embedded:** Isolate unclosed region comments ([69909cc1](https://github.com/thedannywahl/cssdoc/commit/69909cc1))
- **embedded:** Skip nested comment checks ([423aac7e](https://github.com/thedannywahl/cssdoc/commit/423aac7e))
- **language-server:** Recover embedded authoring records ([a09f2ff9](https://github.com/thedannywahl/cssdoc/commit/a09f2ff9))
- **embedded:** Report unfinished host doc comments ([3156eec8](https://github.com/thedannywahl/cssdoc/commit/3156eec8))
- **docs:** Check links and forward dev flags ([aaac1a9c](https://github.com/thedannywahl/cssdoc/commit/aaac1a9c))
- **docs:** Restrict search indexing to current release ([ec0e25be](https://github.com/thedannywahl/cssdoc/commit/ec0e25be))
- **docs:** Reject live root aliases in snapshots ([07af9618](https://github.com/thedannywahl/cssdoc/commit/07af9618))
- **docs:** Keep published regex readme fence-free ([74f1aac9](https://github.com/thedannywahl/cssdoc/commit/74f1aac9))
- **docs:** Restore workspace verification gates ([b58ec9fb](https://github.com/thedannywahl/cssdoc/commit/b58ec9fb))
- **docs:** Load snapshot plugin in native node ([d1c9f404](https://github.com/thedannywahl/cssdoc/commit/d1c9f404))
- **docs:** Retire playgrounds when versions are archived ([f6d85953](https://github.com/thedannywahl/cssdoc/commit/f6d85953))
- **docs:** Close docs-site review gaps ([16f07e50](https://github.com/thedannywahl/cssdoc/commit/16f07e50))
- **eslint:** Keep valid-custom-properties from crashing on unparsable CSS ([55241523](https://github.com/thedannywahl/cssdoc/commit/55241523))
- **language-server:** Apply pushed settings for clients without configuration requests ([3fcdea4e](https://github.com/thedannywahl/cssdoc/commit/3fcdea4e))
- **providers:** Validate auto against property syntax ([4eec5ffb](https://github.com/thedannywahl/cssdoc/commit/4eec5ffb))
- **lint:** Check unknown-custom-property against ruleOptions.propertyNamespaces ([fd25260d](https://github.com/thedannywahl/cssdoc/commit/fd25260d))
- **core:** Keep core/lite off css-tree's lexer ([f6dd1de2](https://github.com/thedannywahl/cssdoc/commit/f6dd1de2))
- **vscode:** Alias css-tree/utils to the bundled css-tree entry ([adf74a91](https://github.com/thedannywahl/cssdoc/commit/adf74a91))
- **providers:** Keep css-tree's url grammar and accept relative color everywhere ([6ec7a98b](https://github.com/thedannywahl/cssdoc/commit/6ec7a98b))
- **providers:** Skip every substitution function, including escaped names ([25db2687](https://github.com/thedannywahl/cssdoc/commit/25db2687))
- **providers:** Skip mismatches the lexer can't judge ([22baa6bc](https://github.com/thedannywahl/cssdoc/commit/22baa6bc))
- **providers:** Give each color function its own relative color channels ([9c33b7bd](https://github.com/thedannywahl/cssdoc/commit/9c33b7bd))
- **providers:** Keep spec links for the parts of url ([37dd95c9](https://github.com/thedannywahl/cssdoc/commit/37dd95c9))
- **core:** Preserve remark privacy and section ownership ([dcbb14ad](https://github.com/thedannywahl/cssdoc/commit/dcbb14ad))
- **index:** Hide private relationship targets in public models ([17f5acdf](https://github.com/thedannywahl/cssdoc/commit/17f5acdf))
- **emitters:** Remove stale generated HTML and JSON pages ([800d2950](https://github.com/thedannywahl/cssdoc/commit/800d2950))
- **emitters:** Hide unverified single-record link targets ([f04f1f05](https://github.com/thedannywahl/cssdoc/commit/f04f1f05))
- **core:** Parse prose dividers in text headers ([2b696cd3](https://github.com/thedannywahl/cssdoc/commit/2b696cd3))
- Preserve leading BOMs across parsing and migration ([7b93bc40](https://github.com/thedannywahl/cssdoc/commit/7b93bc40))
- **core:** Preserve unframed comment content ([00a7bf9b](https://github.com/thedannywahl/cssdoc/commit/00a7bf9b))
- **core:** Preserve deprecation replacement and guidance ([21074553](https://github.com/thedannywahl/cssdoc/commit/21074553))
- **core:** Parse membership reference headers ([22c592a2](https://github.com/thedannywahl/cssdoc/commit/22c592a2))
- **core:** Resolve local inheritance references ([4b5cede8](https://github.com/thedannywahl/cssdoc/commit/4b5cede8))
- **core:** Honor stylesheet-wide property registrations ([5700118e](https://github.com/thedannywahl/cssdoc/commit/5700118e))
- **syntax:** Highlight structure member tags ([1f2f4f61](https://github.com/thedannywahl/cssdoc/commit/1f2f4f61))
- **index:** Preflight portable output destinations ([6e9bf980](https://github.com/thedannywahl/cssdoc/commit/6e9bf980))
- **editor:** Support untitled and virtual documents ([f524d146](https://github.com/thedannywahl/cssdoc/commit/f524d146))
- **core:** Preserve code during prose mode inference ([4f342034](https://github.com/thedannywahl/cssdoc/commit/4f342034))
- **markdown:** Render public annotations by default ([fd61a3b6](https://github.com/thedannywahl/cssdoc/commit/fd61a3b6))
- **markdown:** Honor explicit member overrides ([8d87ac66](https://github.com/thedannywahl/cssdoc/commit/8d87ac66))
- **markdown:** Order custom remarks before related ([3723bcfb](https://github.com/thedannywahl/cssdoc/commit/3723bcfb))
- **markdown:** Protect Vue-sensitive code labels ([de9196e1](https://github.com/thedannywahl/cssdoc/commit/de9196e1))
- **json:** Include record paths in output index ([f58c7511](https://github.com/thedannywahl/cssdoc/commit/f58c7511))
- **emitters:** Render attribute state selectors ([5785dae2](https://github.com/thedannywahl/cssdoc/commit/5785dae2))
- **markdown:** Avoid unresolved fallback links ([86498ab5](https://github.com/thedannywahl/cssdoc/commit/86498ab5))
- **cli:** Report invalid configuration cleanly ([d5769922](https://github.com/thedannywahl/cssdoc/commit/d5769922))
- **config:** Prevent cross-drive override matches ([b460cee2](https://github.com/thedannywahl/cssdoc/commit/b460cee2))
- **migration:** Preserve committed writes and normalize paths ([b976014b](https://github.com/thedannywahl/cssdoc/commit/b976014b))
- **config:** Migrate safe single-parent configurations ([5cc2ddbd](https://github.com/thedannywahl/cssdoc/commit/5cc2ddbd))
- **providers:** Respect custom property boundaries ([5bd2a450](https://github.com/thedannywahl/cssdoc/commit/5bd2a450))
- **language-server:** Tokenize doc comments before highlighting ([4f0509eb](https://github.com/thedannywahl/cssdoc/commit/4f0509eb))
- **vscode:** Restrict comment formatting to edited blocks ([4b3656d0](https://github.com/thedannywahl/cssdoc/commit/4b3656d0))
- **language-server:** Refresh computed editor features ([9160d26e](https://github.com/thedannywahl/cssdoc/commit/9160d26e))
- **cli:** Remove unused direct index dependency ([43fe1192](https://github.com/thedannywahl/cssdoc/commit/43fe1192))
- **spec:** Align grammar with supported tag forms ([ddb4a8c4](https://github.com/thedannywahl/cssdoc/commit/ddb4a8c4))
- **textmate:** Stop highlighting positional private ([d6860170](https://github.com/thedannywahl/cssdoc/commit/d6860170))
- **release:** Report Marketplace publish failures ([3f35a3b3](https://github.com/thedannywahl/cssdoc/commit/3f35a3b3))
- **plugins:** Bound peer ranges to tested releases ([634ebac9](https://github.com/thedannywahl/cssdoc/commit/634ebac9))
- **textmate:** Suppress tags in indented code ([91a6002e](https://github.com/thedannywahl/cssdoc/commit/91a6002e))
- Preserve preview docs on stable patch releases ([f168a110](https://github.com/thedannywahl/cssdoc/commit/f168a110))
- Validate tag order remark kind names ([4ffda3fe](https://github.com/thedannywahl/cssdoc/commit/4ffda3fe))
- Deduplicate config migration issues ([bb2f4121](https://github.com/thedannywahl/cssdoc/commit/bb2f4121))
- Ship declaration map sources ([ad081cfb](https://github.com/thedannywahl/cssdoc/commit/ad081cfb))
- Share CodeMirror dependencies with consumers ([b11a194f](https://github.com/thedannywahl/cssdoc/commit/b11a194f))
- Declare package side effects ([a95dabc9](https://github.com/thedannywahl/cssdoc/commit/a95dabc9))
- Render portable design token descriptions ([2f7f9d9e](https://github.com/thedannywahl/cssdoc/commit/2f7f9d9e))
- Enforce versioned JSON model envelopes ([b3549f26](https://github.com/thedannywahl/cssdoc/commit/b3549f26))
- Highlight nested structure blocks ([39053c65](https://github.com/thedannywahl/cssdoc/commit/39053c65))
- Restrict cssdoc highlighting to comments ([d9106225](https://github.com/thedannywahl/cssdoc/commit/d9106225))
- Preserve reference scopes in effect diagnostics ([a35e9eba](https://github.com/thedannywahl/cssdoc/commit/a35e9eba))
- Resolve surface documentation by record kind ([fbe7f582](https://github.com/thedannywahl/cssdoc/commit/fbe7f582))
- Match surface prose by canonical prelude ([3ad03b99](https://github.com/thedannywahl/cssdoc/commit/3ad03b99))
- Report unknown reference providers ([cbce0a5f](https://github.com/thedannywahl/cssdoc/commit/cbce0a5f))
- Keep migration reports within frozen vocabulary ([0c226900](https://github.com/thedannywahl/cssdoc/commit/0c226900))
- Report legacy inherited configurations ([d929e629](https://github.com/thedannywahl/cssdoc/commit/d929e629))
- Preserve conflicting child membership claims ([192e1210](https://github.com/thedannywahl/cssdoc/commit/192e1210))
- Keep section option documentation resolvable ([c6dc15d4](https://github.com/thedannywahl/cssdoc/commit/c6dc15d4))
- **core:** Preserve repeated parent membership claims ([a5298b93](https://github.com/thedannywahl/cssdoc/commit/a5298b93))
- **providers:** Coalesce repeated membership diagnostics ([e2018892](https://github.com/thedannywahl/cssdoc/commit/e2018892))
- **core:** Share selector parsing with lite ([b6f18678](https://github.com/thedannywahl/cssdoc/commit/b6f18678))
- **vscode:** Bundle the selector parser entry ([5cc97056](https://github.com/thedannywahl/cssdoc/commit/5cc97056))
- **docs:** Render imported diagnostic examples without offset drift ([fd6f773a](https://github.com/thedannywahl/cssdoc/commit/fd6f773a))
- **docs:** Split search indexes without dropping content ([6cee06b6](https://github.com/thedannywahl/cssdoc/commit/6cee06b6))
- **coverage:** Align staged and CI source collection ([7f945df4](https://github.com/thedannywahl/cssdoc/commit/7f945df4))
- **language-server:** Normalize relative watcher patterns ([d3167789](https://github.com/thedannywahl/cssdoc/commit/d3167789))
- **release:** Isolate model schema generation ([5c0dace4](https://github.com/thedannywahl/cssdoc/commit/5c0dace4))
- **ci:** Measure root configs and support Windows checkouts ([fc63a6c2](https://github.com/thedannywahl/cssdoc/commit/fc63a6c2))
- **ci:** Build before collecting Fallow baseline ([69ffa3e2](https://github.com/thedannywahl/cssdoc/commit/69ffa3e2))

### 💅 Refactors

- **core:** Compose framing pattern from regex tiers ([0d401f70](https://github.com/thedannywahl/cssdoc/commit/0d401f70))
- **core:** Use tiered comment delimiters ([d2f8e009](https://github.com/thedannywahl/cssdoc/commit/d2f8e009))
- **core:** Scope framing patterns locally ([d9c54cd0](https://github.com/thedannywahl/cssdoc/commit/d9c54cd0))
- **core:** Remove legacy framing mode ([6e6f4f59](https://github.com/thedannywahl/cssdoc/commit/6e6f4f59))
- **core:** Retain source ranges for doc blocks ([1fd1c921](https://github.com/thedannywahl/cssdoc/commit/1fd1c921))
- Reuse shared prose character patterns ([5623e418](https://github.com/thedannywahl/cssdoc/commit/5623e418))
- Sanitize HTML prose with hast ([7fb5ae62](https://github.com/thedannywahl/cssdoc/commit/7fb5ae62))
- Share code-aware inline scanning ([de94d478](https://github.com/thedannywahl/cssdoc/commit/de94d478))
- Share parsed header ranges across prose paths ([9ab3a7ca](https://github.com/thedannywahl/cssdoc/commit/9ab3a7ca))
- **lint:** Prefer native import.meta paths ([92bfe165](https://github.com/thedannywahl/cssdoc/commit/92bfe165))
- **lint:** Prefer flat for array flattening ([ace03df5](https://github.com/thedannywahl/cssdoc/commit/ace03df5))
- **lint:** Improve repeated membership checks ([2bc00a7b](https://github.com/thedannywahl/cssdoc/commit/2bc00a7b))
- **lint:** Prefer replaceAll for global replacements ([992872b5](https://github.com/thedannywahl/cssdoc/commit/992872b5))
- **lint:** Make return paths explicit ([7617bcaf](https://github.com/thedannywahl/cssdoc/commit/7617bcaf))
- **lint:** Check template interpolation types ([406cb6c0](https://github.com/thedannywahl/cssdoc/commit/406cb6c0))
- **lint:** Make iterator callback arguments explicit ([931cc5d7](https://github.com/thedannywahl/cssdoc/commit/931cc5d7))
- **lint:** Use Unicode code point APIs ([7c32ba09](https://github.com/thedannywahl/cssdoc/commit/7c32ba09))
- **lint:** Prefer safe nullish defaults ([05db035d](https://github.com/thedannywahl/cssdoc/commit/05db035d))
- **lint:** Use Promise.withResolvers for event replies ([ac3c13fe](https://github.com/thedannywahl/cssdoc/commit/ac3c13fe))
- **lint:** Prefer await for asynchronous control flow ([74d622b3](https://github.com/thedannywahl/cssdoc/commit/74d622b3))
- **lint:** Remove redundant type assertions ([94202c43](https://github.com/thedannywahl/cssdoc/commit/94202c43))
- **lint:** Use TypeError for invalid input types ([2a4ac6d7](https://github.com/thedannywahl/cssdoc/commit/2a4ac6d7))
- **lint:** Use at for end-relative array access ([c677374f](https://github.com/thedannywahl/cssdoc/commit/c677374f))
- **lint:** Coerce validated numeric references with Number ([62e62a93](https://github.com/thedannywahl/cssdoc/commit/62e62a93))
- **lint:** Use explicit search-index sentinels ([17737857](https://github.com/thedannywahl/cssdoc/commit/17737857))
- **lint:** Hoist independent production helpers ([923277cc](https://github.com/thedannywahl/cssdoc/commit/923277cc))
- **lint:** Enforce callback parameter variance ([8674d81a](https://github.com/thedannywahl/cssdoc/commit/8674d81a))
- **lint:** Execute nonglobal regex matches directly ([e9213487](https://github.com/thedannywahl/cssdoc/commit/e9213487))
- **lint:** Use raw templates for literal backslashes ([d85a6ce8](https://github.com/thedannywahl/cssdoc/commit/d85a6ce8))
- **lint:** Make collection predicates explicit ([17d1d4b5](https://github.com/thedannywahl/cssdoc/commit/17d1d4b5))
- **lint:** Combine redundant nested guards ([ed3b88db](https://github.com/thedannywahl/cssdoc/commit/ed3b88db))
- **lint:** Group adjacent collection writes ([4dfb82a9](https://github.com/thedannywahl/cssdoc/commit/4dfb82a9))
- **lint:** Simplify operand-preserving fallbacks ([70d45fe2](https://github.com/thedannywahl/cssdoc/commit/70d45fe2))
- **lint:** Let CLI error output drain before exiting ([90dfccb6](https://github.com/thedannywahl/cssdoc/commit/90dfccb6))
- **lint:** Spread simple iterable copies ([1d231c86](https://github.com/thedannywahl/cssdoc/commit/1d231c86))
- **core:** Derive model validation and JSON schemas from ArkType ([2c9d1525](https://github.com/thedannywahl/cssdoc/commit/2c9d1525))
- **lint:** Enforce safe model-layer type narrowing ([513ad779](https://github.com/thedannywahl/cssdoc/commit/513ad779))
- **lint:** Enforce safe type narrowing workspace-wide ([2c998238](https://github.com/thedannywahl/cssdoc/commit/2c998238))
- **lint:** Reject unnecessary generic parameters ([de5e5c3e](https://github.com/thedannywahl/cssdoc/commit/de5e5c3e))
- **lint:** Reject misleading empty object types ([1b8a35df](https://github.com/thedannywahl/cssdoc/commit/1b8a35df))
- **lint:** Simplify strict boolean comparisons ([ef8b395d](https://github.com/thedannywahl/cssdoc/commit/ef8b395d))
- **lint:** Standardize simple and complex array types ([07d1a356](https://github.com/thedannywahl/cssdoc/commit/07d1a356))
- **vscode:** Type-check browser examples separately ([772103f0](https://github.com/thedannywahl/cssdoc/commit/772103f0))
- Normalize literal spelling and error names ([e4e52939](https://github.com/thedannywahl/cssdoc/commit/e4e52939))
- **lint:** Finish remaining installed-rule evaluations ([b65bb371](https://github.com/thedannywahl/cssdoc/commit/b65bb371))
- **lint:** Enforce supported filename conventions ([09c821fa](https://github.com/thedannywahl/cssdoc/commit/09c821fa))
- **lint:** Evaluate and enable compatible Oxc rules ([f75f76ec](https://github.com/thedannywahl/cssdoc/commit/f75f76ec))
- **lint:** Keep switch blocks only for lexical scope ([a0c71bbf](https://github.com/thedannywahl/cssdoc/commit/a0c71bbf))
- **lint:** Promote verified runtime contract checks ([70c0d8b8](https://github.com/thedannywahl/cssdoc/commit/70c0d8b8))
- **lint:** Scope explicit JSX semantic checks ([4f674777](https://github.com/thedannywahl/cssdoc/commit/4f674777))
- **lint:** Reject undefined names in Node ESM scripts ([180ae7ea](https://github.com/thedannywahl/cssdoc/commit/180ae7ea))
- **lint:** Keep variable declarations separate ([c267adc7](https://github.com/thedannywahl/cssdoc/commit/c267adc7))
- **lint:** Evaluate every e18e rule and enable compatible checks ([4d225c52](https://github.com/thedannywahl/cssdoc/commit/4d225c52))
- **regex:** ⚠️  Replace ArkRegex with native declarations ([cceb058c](https://github.com/thedannywahl/cssdoc/commit/cceb058c))
- **regex:** Group capture assertion lint exceptions ([8af156f7](https://github.com/thedannywahl/cssdoc/commit/8af156f7))
- **lint:** Bound suppression groups throughout the workspace ([c05e41f8](https://github.com/thedannywahl/cssdoc/commit/c05e41f8))
- **fallow:** Remove redundant dependencies and the unused regex barrel ([effe5bf7](https://github.com/thedannywahl/cssdoc/commit/effe5bf7))
- **fallow:** Close private surfaces and separate the CLI program ([0332297e](https://github.com/thedannywahl/cssdoc/commit/0332297e))
- **fallow:** Enforce public package and core layer boundaries ([b61ce7d3](https://github.com/thedannywahl/cssdoc/commit/b61ce7d3))
- **fallow:** Share model and rendering pipelines while preserving source contracts ([60370a90](https://github.com/thedannywahl/cssdoc/commit/60370a90))
- **fallow:** Split canonical grammar dispatch into typed handlers ([1460c217](https://github.com/thedannywahl/cssdoc/commit/1460c217))
- **fallow:** Make grammar phase and structure cursor ownership explicit ([00ab070d](https://github.com/thedannywahl/cssdoc/commit/00ab070d))
- **fallow:** Separate AST-to-model merge and assembly phases ([e81501d8](https://github.com/thedannywahl/cssdoc/commit/e81501d8))
- **fallow:** Make AST traversal scope and prose ownership explicit ([17b5a815](https://github.com/thedannywahl/cssdoc/commit/17b5a815))
- **fallow:** Bound core scanners and share lexical boundaries ([2f444f6d](https://github.com/thedannywahl/cssdoc/commit/2f444f6d))
- **fallow:** Phase index resolution and provider aspects ([e30f73c7](https://github.com/thedannywahl/cssdoc/commit/e30f73c7))
- **fallow:** Simplify output assembly and rendering ([0a3215c7](https://github.com/thedannywahl/cssdoc/commit/0a3215c7))
- **fallow:** Bound tooling and playground phases ([9a8f6a85](https://github.com/thedannywahl/cssdoc/commit/9a8f6a85))
- **fallow:** Clear production length and control-flow warnings ([d0aa3f01](https://github.com/thedannywahl/cssdoc/commit/d0aa3f01))
- **core:** Simplify doc comment block scanning ([7539f1c1](https://github.com/thedannywahl/cssdoc/commit/7539f1c1))
- **core:** Simplify Markdown boundary state ([d4df9e84](https://github.com/thedannywahl/cssdoc/commit/d4df9e84))
- **index:** Split selector reference normalization ([32b82e2b](https://github.com/thedannywahl/cssdoc/commit/32b82e2b))
- Reduce Stage 7 complexity blockers ([0329e2f5](https://github.com/thedannywahl/cssdoc/commit/0329e2f5))
- Reduce Mermaid complexity blockers ([582ac286](https://github.com/thedannywahl/cssdoc/commit/582ac286))
- Reduce Markdown link complexity blockers ([fdef84db](https://github.com/thedannywahl/cssdoc/commit/fdef84db))
- Reduce prose URL complexity blockers ([2cb631d9](https://github.com/thedannywahl/cssdoc/commit/2cb631d9))
- Reduce prose configuration complexity blockers ([12a5fbc7](https://github.com/thedannywahl/cssdoc/commit/12a5fbc7))
- Reduce entry assembly complexity blockers ([8c6726c4](https://github.com/thedannywahl/cssdoc/commit/8c6726c4))
- Reduce structure boundary complexity blockers ([40d41a6e](https://github.com/thedannywahl/cssdoc/commit/40d41a6e))
- Reduce comment framing complexity blockers ([68a85a9d](https://github.com/thedannywahl/cssdoc/commit/68a85a9d))
- Reduce modifier complexity blockers ([125adc21](https://github.com/thedannywahl/cssdoc/commit/125adc21))
- Reduce Markdown status rendering complexity ([3c67eb38](https://github.com/thedannywahl/cssdoc/commit/3c67eb38))
- Reduce Markdown renderer complexity blockers ([eb1b20d3](https://github.com/thedannywahl/cssdoc/commit/eb1b20d3))
- Reduce Markdown structure complexity blockers ([b25dc9a7](https://github.com/thedannywahl/cssdoc/commit/b25dc9a7))
- **markdown:** Split rendering complexity hotspots ([5611bf10](https://github.com/thedannywahl/cssdoc/commit/5611bf10))
- **eslint:** Decompose rule visitors ([c2a1d2d1](https://github.com/thedannywahl/cssdoc/commit/c2a1d2d1))
- **providers:** Split measured aspect hotspots ([279c8056](https://github.com/thedannywahl/cssdoc/commit/279c8056))
- **regex:** Split local capture discovery ([341ecb0c](https://github.com/thedannywahl/cssdoc/commit/341ecb0c))
- **markdown:** Split build lookup passes ([e3168e25](https://github.com/thedannywahl/cssdoc/commit/e3168e25))
- **html:** Split page composition and sanitization ([156a6a67](https://github.com/thedannywahl/cssdoc/commit/156a6a67))
- **embedded:** Split source scanning helpers ([e4fd155b](https://github.com/thedannywahl/cssdoc/commit/e4fd155b))
- **index:** Split source span collection ([180d13e6](https://github.com/thedannywahl/cssdoc/commit/180d13e6))
- **core:** Split parser collection paths ([ac659916](https://github.com/thedannywahl/cssdoc/commit/ac659916))
- **language-server:** Split service complexity hotspots ([93aef134](https://github.com/thedannywahl/cssdoc/commit/93aef134))
- **regex:** Split dimension fragment validation ([a691d41f](https://github.com/thedannywahl/cssdoc/commit/a691d41f))
- **config:** Separate JSON parsing and validation ([a57d7714](https://github.com/thedannywahl/cssdoc/commit/a57d7714))
- **core:** Split private link projection ([fd458997](https://github.com/thedannywahl/cssdoc/commit/fd458997))
- **markdown:** Split prose code escaping ([fc3d9f4e](https://github.com/thedannywahl/cssdoc/commit/fc3d9f4e))
- **providers:** Split inline tag highlighting ([a08e9e94](https://github.com/thedannywahl/cssdoc/commit/a08e9e94))
- **language-server:** Split workspace discovery ([4c4e3842](https://github.com/thedannywahl/cssdoc/commit/4c4e3842))
- **llms:** Split modifier metadata rendering ([e80b29b5](https://github.com/thedannywahl/cssdoc/commit/e80b29b5))
- **cli:** Split pretty output formatting ([128e47dc](https://github.com/thedannywahl/cssdoc/commit/128e47dc))
- **codemirror:** Split highlight role mapping ([b90a1c59](https://github.com/thedannywahl/cssdoc/commit/b90a1c59))
- **grammarkdown:** Split constraint transitions ([5b8a2e7f](https://github.com/thedannywahl/cssdoc/commit/5b8a2e7f))
- **docs:** Split pattern reference loading ([0bb17a1e](https://github.com/thedannywahl/cssdoc/commit/0bb17a1e))
- **dtcg:** Split record and token mapping ([14ad7d4f](https://github.com/thedannywahl/cssdoc/commit/14ad7d4f))
- **cli:** Split interactive lint presentation ([f23c5452](https://github.com/thedannywahl/cssdoc/commit/f23c5452))
- **language-server:** Split scope rebuild phases ([40bf9900](https://github.com/thedannywahl/cssdoc/commit/40bf9900))
- **docs:** Split playground member rows ([63e86445](https://github.com/thedannywahl/cssdoc/commit/63e86445))
- **docs:** Split declared property rows ([c45603c5](https://github.com/thedannywahl/cssdoc/commit/c45603c5))
- **docs:** Split playground view components ([3fed5bf0](https://github.com/thedannywahl/cssdoc/commit/3fed5bf0))
- Enhance type definitions and improve linting rules ([b0b08cef](https://github.com/thedannywahl/cssdoc/commit/b0b08cef))
- Consolidate Vite configuration into shared file ([5908457d](https://github.com/thedannywahl/cssdoc/commit/5908457d))
- **docs:** Simplify syntax type replacement ([53c48163](https://github.com/thedannywahl/cssdoc/commit/53c48163))
- Centralize existing diagnostic rule catalog ([645d4633](https://github.com/thedannywahl/cssdoc/commit/645d4633))
- **tooling:** Migrate workspace scripts to TypeScript ([ec3ddff6](https://github.com/thedannywahl/cssdoc/commit/ec3ddff6))
- **bench:** Simplify result validation and private types ([86dacc63](https://github.com/thedannywahl/cssdoc/commit/86dacc63))
- **cli:** Share journaled migration command registration ([07a2146a](https://github.com/thedannywahl/cssdoc/commit/07a2146a))
- **markdown:** Separate remark body rendering ([4a4b1398](https://github.com/thedannywahl/cssdoc/commit/4a4b1398))
- **core:** Share protected prose traversal ([4e8ea46a](https://github.com/thedannywahl/cssdoc/commit/4e8ea46a))
- **emitters:** Share record destination resolution ([8744e9e2](https://github.com/thedannywahl/cssdoc/commit/8744e9e2))
- **core:** Simplify grammar validation and share AST facts ([4e5f7737](https://github.com/thedannywahl/cssdoc/commit/4e5f7737))
- **index:** Share occurrence prose and source position handling ([e5f74c46](https://github.com/thedannywahl/cssdoc/commit/e5f74c46))
- **providers:** Share typed surface diagnostic traversal ([acba945b](https://github.com/thedannywahl/cssdoc/commit/acba945b))
- **config:** Simplify validated settings and journaled migrations ([f1287299](https://github.com/thedannywahl/cssdoc/commit/f1287299))
- **docs:** Share playground UI across pinned runtimes ([8bac3bec](https://github.com/thedannywahl/cssdoc/commit/8bac3bec))
- **markdown:** Separate per-section remark assembly ([918b4d34](https://github.com/thedannywahl/cssdoc/commit/918b4d34))
- **release:** Store version registry as JSONC ([de5422a8](https://github.com/thedannywahl/cssdoc/commit/de5422a8))
- **docs:** Separate current and preview source trees ([8c692978](https://github.com/thedannywahl/cssdoc/commit/8c692978))
- **core:** Share selector normalization with index ([fa854954](https://github.com/thedannywahl/cssdoc/commit/fa854954))
- **core:** Remove obsolete relationship parser ([675077c2](https://github.com/thedannywahl/cssdoc/commit/675077c2))
- **core:** Share selector header processing ([7f34691f](https://github.com/thedannywahl/cssdoc/commit/7f34691f))
- **config:** Move migration to dedicated entry ([55e44bca](https://github.com/thedannywahl/cssdoc/commit/55e44bca))
- **core:** Centralize legacy rule mappings ([a52fdb25](https://github.com/thedannywahl/cssdoc/commit/a52fdb25))
- **providers:** Reuse inheritance graph for cycles ([0d4cb6e6](https://github.com/thedannywahl/cssdoc/commit/0d4cb6e6))
- **core:** Extract documentation inheritance merging ([dbda98a7](https://github.com/thedannywahl/cssdoc/commit/dbda98a7))
- **providers:** Tokenize scoped directive entries ([a8c18cb3](https://github.com/thedannywahl/cssdoc/commit/a8c18cb3))
- **lint-core:** Share file lint policy resolution ([5a5cd2e7](https://github.com/thedannywahl/cssdoc/commit/5a5cd2e7))
- **language-server:** Share authoring lint pipeline ([903e6b53](https://github.com/thedannywahl/cssdoc/commit/903e6b53))
- **codemirror:** Share provider highlighting ([65912a2d](https://github.com/thedannywahl/cssdoc/commit/65912a2d))
- **config:** Confine legacy rule mappings to migration ([2e62d0c1](https://github.com/thedannywahl/cssdoc/commit/2e62d0c1))
- **config:** Read legacy summaries from source ([d56de356](https://github.com/thedannywahl/cssdoc/commit/d56de356))
- Share project-shaped documentation examples ([749f4183](https://github.com/thedannywahl/cssdoc/commit/749f4183))
- **docs:** Load historical presets from version registry ([c11121d4](https://github.com/thedannywahl/cssdoc/commit/c11121d4))
- **embedded:** Isolate escaped backtick predicate ([3e6fc0f5](https://github.com/thedannywahl/cssdoc/commit/3e6fc0f5))
- **parser:** Share fenced code scanning ([58224880](https://github.com/thedannywahl/cssdoc/commit/58224880))
- **config:** Share string map reset semantics ([9dfd4fdc](https://github.com/thedannywahl/cssdoc/commit/9dfd4fdc))
- **config:** Unify optional setting resets ([c6d233da](https://github.com/thedannywahl/cssdoc/commit/c6d233da))
- **config:** Declare layered field merge policies ([1d84fc70](https://github.com/thedannywahl/cssdoc/commit/1d84fc70))
- **parser:** Reuse scanned header boundaries ([9339d50e](https://github.com/thedannywahl/cssdoc/commit/9339d50e))
- **emitters:** Share render projection policy ([57a4a31f](https://github.com/thedannywahl/cssdoc/commit/57a4a31f))
- **index:** Share modifier remark span handling ([d7762f56](https://github.com/thedannywahl/cssdoc/commit/d7762f56))
- **config:** Reuse migration settings traversal ([a0db2386](https://github.com/thedannywahl/cssdoc/commit/a0db2386))
- **emitters:** Share modifier relationship formatting ([889fc602](https://github.com/thedannywahl/cssdoc/commit/889fc602))
- **config:** Share nullable settings merger ([db840f55](https://github.com/thedannywahl/cssdoc/commit/db840f55))
- **emitters:** Share project input selection ([8cb0b970](https://github.com/thedannywahl/cssdoc/commit/8cb0b970))
- **cli:** Share migration report output ([d392e646](https://github.com/thedannywahl/cssdoc/commit/d392e646))
- Simplify feedback quality gate hotspots ([afae391d](https://github.com/thedannywahl/cssdoc/commit/afae391d))
- **regex:** Split tier zero punctuation primitives ([52a65f1c](https://github.com/thedannywahl/cssdoc/commit/52a65f1c))
- **html:** Extract standalone document rendering ([64ec82c4](https://github.com/thedannywahl/cssdoc/commit/64ec82c4))
- **core:** Separate selector and query normalization ([30dfcd25](https://github.com/thedannywahl/cssdoc/commit/30dfcd25))
- **providers:** Extract selector matching helpers ([15eb760c](https://github.com/thedannywahl/cssdoc/commit/15eb760c))
- **providers:** Separate consumer usage checks ([5b76c5db](https://github.com/thedannywahl/cssdoc/commit/5b76c5db))
- **providers:** Extract class part diagnostics ([54dd9eb7](https://github.com/thedannywahl/cssdoc/commit/54dd9eb7))
- **providers:** Extract record diagnostic context ([dae5e5a7](https://github.com/thedannywahl/cssdoc/commit/dae5e5a7))
- **providers:** Extract structure diagnostics ([22b26899](https://github.com/thedannywahl/cssdoc/commit/22b26899))
- **providers:** Extract hover formatting helpers ([7342ea56](https://github.com/thedannywahl/cssdoc/commit/7342ea56))
- **providers:** Extract record hover rendering ([17f61a9a](https://github.com/thedannywahl/cssdoc/commit/17f61a9a))
- **providers:** Extract surface diagnostics ([fc9d4e8e](https://github.com/thedannywahl/cssdoc/commit/fc9d4e8e))
- **providers:** Extract modifier aspect ([4b8c3a1d](https://github.com/thedannywahl/cssdoc/commit/4b8c3a1d))
- **providers:** Extract record relationships ([679be0b3](https://github.com/thedannywahl/cssdoc/commit/679be0b3))
- **providers:** Separate modifier relationships ([be1cca61](https://github.com/thedannywahl/cssdoc/commit/be1cca61))
- **providers:** Extract grammar diagnostics ([6820e771](https://github.com/thedannywahl/cssdoc/commit/6820e771))
- **providers:** Separate surface diagnostics ([b9752c1c](https://github.com/thedannywahl/cssdoc/commit/b9752c1c))
- **providers:** Separate provider operations ([faa14830](https://github.com/thedannywahl/cssdoc/commit/faa14830))
- **config:** Extract migration report handling ([87f8f54b](https://github.com/thedannywahl/cssdoc/commit/87f8f54b))
- **config:** Extract migration JSONC helpers ([2d2e4527](https://github.com/thedannywahl/cssdoc/commit/2d2e4527))
- **config:** Extract migration rule mappings ([df0d6f1e](https://github.com/thedannywahl/cssdoc/commit/df0d6f1e))
- **config:** Extract config text migration ([0ce76a74](https://github.com/thedannywahl/cssdoc/commit/0ce76a74))
- **config:** Extract host config migration ([747a3ea0](https://github.com/thedannywahl/cssdoc/commit/747a3ea0))
- **config:** Extract pre-0.20 source migration ([d4d29395](https://github.com/thedannywahl/cssdoc/commit/d4d29395))
- **config:** Extract modifier source migration ([6fca40c8](https://github.com/thedannywahl/cssdoc/commit/6fca40c8))
- **config:** Extract member source migration ([6a03246b](https://github.com/thedannywahl/cssdoc/commit/6a03246b))
- **config:** Extract example source migration ([55f6683a](https://github.com/thedannywahl/cssdoc/commit/55f6683a))
- **config:** Extract directive rule migration ([d75e3355](https://github.com/thedannywahl/cssdoc/commit/d75e3355))
- **config:** Extract migration inheritance context ([9638a818](https://github.com/thedannywahl/cssdoc/commit/9638a818))
- **config:** Extract migration state IO ([d8ac7e2a](https://github.com/thedannywahl/cssdoc/commit/d8ac7e2a))
- **core:** Extract structure grammar parsing ([6e300466](https://github.com/thedannywahl/cssdoc/commit/6e300466))
- **core:** Extract grammar model types ([b1357eb4](https://github.com/thedannywahl/cssdoc/commit/b1357eb4))
- **core:** Extract example grammar handling ([238450e8](https://github.com/thedannywahl/cssdoc/commit/238450e8))
- **core:** Extract grammar header parsing ([4962d3c5](https://github.com/thedannywahl/cssdoc/commit/4962d3c5))
- **core:** Extract property grammar handling ([27748394](https://github.com/thedannywahl/cssdoc/commit/27748394))
- **core:** Move documentation inheritance resolution ([e4e30e37](https://github.com/thedannywahl/cssdoc/commit/e4e30e37))
- **core:** Extract scoped selector matching ([02b8a118](https://github.com/thedannywahl/cssdoc/commit/02b8a118))
- **core:** Extract CSS AST collectors ([a5de03db](https://github.com/thedannywahl/cssdoc/commit/a5de03db))
- **core:** Extract authored surface merging ([a0968a3f](https://github.com/thedannywahl/cssdoc/commit/a0968a3f))
- **language-server:** Extract semantic token helpers ([28207a8d](https://github.com/thedannywahl/cssdoc/commit/28207a8d))
- **language-server:** Extract selector lookup helpers ([73192906](https://github.com/thedannywahl/cssdoc/commit/73192906))
- **language-server:** Separate service types ([d0cd5122](https://github.com/thedannywahl/cssdoc/commit/d0cd5122))
- **language-server:** Extract usage scanning helpers ([e95665c9](https://github.com/thedannywahl/cssdoc/commit/e95665c9))
- **language-server:** Extract authoring completions ([b48b493c](https://github.com/thedannywahl/cssdoc/commit/b48b493c))
- **language-server:** Extract hover helpers ([e3b109d6](https://github.com/thedannywahl/cssdoc/commit/e3b109d6))
- **language-server:** Isolate usage diagnostics ([3d02a4f0](https://github.com/thedannywahl/cssdoc/commit/3d02a4f0))
- **language-server:** Isolate CSS diagnostics ([2f7fb752](https://github.com/thedannywahl/cssdoc/commit/2f7fb752))
- **language-server:** Isolate definition lookup ([b70dda8d](https://github.com/thedannywahl/cssdoc/commit/b70dda8d))
- **language-server:** Extract usage and inlay helpers ([7dc280c9](https://github.com/thedannywahl/cssdoc/commit/7dc280c9))
- **index:** Separate index model types ([d4570d98](https://github.com/thedannywahl/cssdoc/commit/d4570d98))
- **index:** Isolate CSS value analysis ([7c283b12](https://github.com/thedannywahl/cssdoc/commit/7c283b12))
- **index:** Extract authored tag tracking ([2e405083](https://github.com/thedannywahl/cssdoc/commit/2e405083))
- **index:** Separate source record collection ([f3cd778d](https://github.com/thedannywahl/cssdoc/commit/f3cd778d))
- **markdown:** Extract entry grouping ([dbdb855a](https://github.com/thedannywahl/cssdoc/commit/dbdb855a))
- **markdown:** Consolidate prose helpers ([902018e3](https://github.com/thedannywahl/cssdoc/commit/902018e3))
- **markdown:** Extract structure helpers ([bdd5bae9](https://github.com/thedannywahl/cssdoc/commit/bdd5bae9))
- **markdown:** Extract remarks rendering ([a88ebf9e](https://github.com/thedannywahl/cssdoc/commit/a88ebf9e))
- **markdown:** Isolate structure sections ([ca1017ce](https://github.com/thedannywahl/cssdoc/commit/ca1017ce))
- **markdown:** Isolate modifier rendering ([1f38c8e7](https://github.com/thedannywahl/cssdoc/commit/1f38c8e7))
- **config:** Extract config discovery ([3d3eda8c](https://github.com/thedannywahl/cssdoc/commit/3d3eda8c))
- **config:** Separate config types and validator ([fe634737](https://github.com/thedannywahl/cssdoc/commit/fe634737))
- **config:** Extract layered setting merges ([eb0fd77c](https://github.com/thedannywahl/cssdoc/commit/eb0fd77c))
- **config:** Isolate config text validation ([c81fd734](https://github.com/thedannywahl/cssdoc/commit/c81fd734))
- **config:** Isolate policy validation ([ecafab97](https://github.com/thedannywahl/cssdoc/commit/ecafab97))
- **config:** Isolate override policy helpers ([c6ed3aef](https://github.com/thedannywahl/cssdoc/commit/c6ed3aef))
- **index:** Isolate targeted modifier remarks ([50859555](https://github.com/thedannywahl/cssdoc/commit/50859555))
- **index:** Separate reference contracts ([9ca36cc6](https://github.com/thedannywahl/cssdoc/commit/9ca36cc6))
- **language-server:** Separate feature handlers ([d02f271c](https://github.com/thedannywahl/cssdoc/commit/d02f271c))
- **language-server:** Isolate watcher patterns ([263fd924](https://github.com/thedannywahl/cssdoc/commit/263fd924))
- **language-server:** Isolate watcher change classification ([f246bf5e](https://github.com/thedannywahl/cssdoc/commit/f246bf5e))
- **language-server:** Isolate scope construction ([01c5e8fe](https://github.com/thedannywahl/cssdoc/commit/01c5e8fe))
- **embedded:** Isolate class usage scanning ([8d4c2db7](https://github.com/thedannywahl/cssdoc/commit/8d4c2db7))
- **config:** Reuse migration record guard ([6fd60860](https://github.com/thedannywahl/cssdoc/commit/6fd60860))
- **markdown:** Keep prose sanitizer internal ([f6a3757a](https://github.com/thedannywahl/cssdoc/commit/f6a3757a))
- **language-server:** Share embedded authoring projection ([0c3f9848](https://github.com/thedannywahl/cssdoc/commit/0c3f9848))
- **index:** Mark PostCSS imports type-only ([07a4e16a](https://github.com/thedannywahl/cssdoc/commit/07a4e16a))
- **index:** Isolate snapshot projection ([06f524f2](https://github.com/thedannywahl/cssdoc/commit/06f524f2))
- **core:** Remove legacy property default field ([50b8f0c3](https://github.com/thedannywahl/cssdoc/commit/50b8f0c3))
- **regex:** Remove legacy modifier annotation pattern ([ad5b5580](https://github.com/thedannywahl/cssdoc/commit/ad5b5580))
- **core:** Remove legacy record prose fields ([292f20c7](https://github.com/thedannywahl/cssdoc/commit/292f20c7))
- **core:** Use kebab-case for custom media module ([ddfb93c1](https://github.com/thedannywahl/cssdoc/commit/ddfb93c1))
- **config:** Group project loader modules ([552fac55](https://github.com/thedannywahl/cssdoc/commit/552fac55))
- **config:** Group configuration modules ([ba81a6d8](https://github.com/thedannywahl/cssdoc/commit/ba81a6d8))
- **language-server:** Group server modules ([49b3bd54](https://github.com/thedannywahl/cssdoc/commit/49b3bd54))
- **language-server:** Split service utilities by role ([8843f7ae](https://github.com/thedannywahl/cssdoc/commit/8843f7ae))
- **language-server:** Group service modules ([eeb12c59](https://github.com/thedannywahl/cssdoc/commit/eeb12c59))
- **core:** Group prose modules ([29e5c75a](https://github.com/thedannywahl/cssdoc/commit/29e5c75a))
- **core:** Group grammar modules ([5b1cdd1d](https://github.com/thedannywahl/cssdoc/commit/5b1cdd1d))
- **core:** Group parser modules ([5328a84b](https://github.com/thedannywahl/cssdoc/commit/5328a84b))
- **providers:** Separate property and function aspects ([c13abb68](https://github.com/thedannywahl/cssdoc/commit/c13abb68))
- **eslint:** Separate adapter rule modules ([d361b978](https://github.com/thedannywahl/cssdoc/commit/d361b978))
- **language-server:** Keep position helper internal ([4dd55a50](https://github.com/thedannywahl/cssdoc/commit/4dd55a50))
- Consolidate feedback duplicate paths ([d1f862f2](https://github.com/thedannywahl/cssdoc/commit/d1f862f2))
- **docs:** Group data and version registry ([c5893bee](https://github.com/thedannywahl/cssdoc/commit/c5893bee))
- **docs:** Extract markdown configuration ([75f9c4d7](https://github.com/thedannywahl/cssdoc/commit/75f9c4d7))
- **docs:** Organize VitePress plugins ([ae6b3853](https://github.com/thedannywahl/cssdoc/commit/ae6b3853))
- **docs:** Extract page metadata configuration ([d5eddb87](https://github.com/thedannywahl/cssdoc/commit/d5eddb87))
- **docs:** Consolidate ambient types ([b913eb81](https://github.com/thedannywahl/cssdoc/commit/b913eb81))
- **docs:** Extract version configuration ([d3e26e08](https://github.com/thedannywahl/cssdoc/commit/d3e26e08))
- **docs:** Extract site head configuration ([cc00a71c](https://github.com/thedannywahl/cssdoc/commit/cc00a71c))
- **docs:** Extract theme and search configuration ([bbf6df31](https://github.com/thedannywahl/cssdoc/commit/bbf6df31))
- **docs:** Group theme styles ([d2ec120a](https://github.com/thedannywahl/cssdoc/commit/d2ec120a))
- **docs:** Group shared layout banner ([8421f4c1](https://github.com/thedannywahl/cssdoc/commit/8421f4c1))
- **docs:** Group playground model modules ([91ad5a9d](https://github.com/thedannywahl/cssdoc/commit/91ad5a9d))
- **docs:** Group playground components ([0eb07923](https://github.com/thedannywahl/cssdoc/commit/0eb07923))
- **docs:** Group workspace playground runtime ([d655853d](https://github.com/thedannywahl/cssdoc/commit/d655853d))
- **docs:** Retire archived playgrounds ([1212abce](https://github.com/thedannywahl/cssdoc/commit/1212abce))
- **docs:** Unify version banner layout ([b1306557](https://github.com/thedannywahl/cssdoc/commit/b1306557))
- **docs:** Rename current release tree ([33196d1c](https://github.com/thedannywahl/cssdoc/commit/33196d1c))
- **docs:** Discover archives with version plugin ([2afe3cdb](https://github.com/thedannywahl/cssdoc/commit/2afe3cdb))
- **docs:** Inline release example inputs ([b70e2090](https://github.com/thedannywahl/cssdoc/commit/b70e2090))
- **docs:** Stage current snapshots for promotion ([e450e48a](https://github.com/thedannywahl/cssdoc/commit/e450e48a))
- **docs:** Remove example paths from registry ([48f2eaa2](https://github.com/thedannywahl/cssdoc/commit/48f2eaa2))
- **docs:** Derive playground runtime from release ([750ae21f](https://github.com/thedannywahl/cssdoc/commit/750ae21f))
- **docs:** Derive version source paths ([06bd2b86](https://github.com/thedannywahl/cssdoc/commit/06bd2b86))
- **release:** Derive editor previews from git tags ([9ccede10](https://github.com/thedannywahl/cssdoc/commit/9ccede10))
- **release:** Record publication channel separately ([a19e0a51](https://github.com/thedannywahl/cssdoc/commit/a19e0a51))
- **release:** Derive next tag without docs registry ([8cd07b75](https://github.com/thedannywahl/cssdoc/commit/8cd07b75))
- **docs:** Organize guides and reference routes ([45d79c57](https://github.com/thedannywahl/cssdoc/commit/45d79c57))
- **docs:** Use version-aware navigation ([cf13e901](https://github.com/thedannywahl/cssdoc/commit/cf13e901))
- **language-server:** Move server capabilities into their own module ([fd356ae3](https://github.com/thedannywahl/cssdoc/commit/fd356ae3))
- Share migration retry handling ([40ab72b5](https://github.com/thedannywahl/cssdoc/commit/40ab72b5))
- Reuse strict migration report reader ([93fa839f](https://github.com/thedannywahl/cssdoc/commit/93fa839f))
- Rename docsVersions to siteDocsVersions for consistency ([9b962b30](https://github.com/thedannywahl/cssdoc/commit/9b962b30))
- **coverage:** Simplify source alias resolution ([41fa020d](https://github.com/thedannywahl/cssdoc/commit/41fa020d))
- **docs:** Simplify include detection ([6ce62ef0](https://github.com/thedannywahl/cssdoc/commit/6ce62ef0))
- **docs:** Separate API redirects ([7d54566b](https://github.com/thedannywahl/cssdoc/commit/7d54566b))
- **docs:** Simplify sidebar validation test ([edeb5eb9](https://github.com/thedannywahl/cssdoc/commit/edeb5eb9))
- **providers:** Simplify syntax validation ([06d959ba](https://github.com/thedannywahl/cssdoc/commit/06d959ba))
- **test:** Separate declaration map checks ([660567f4](https://github.com/thedannywahl/cssdoc/commit/660567f4))
- **test:** Separate package side-effect checks ([886d382a](https://github.com/thedannywahl/cssdoc/commit/886d382a))
- **test:** Isolate declaration smoke simulation ([6ed07d23](https://github.com/thedannywahl/cssdoc/commit/6ed07d23))
- **providers:** Separate authored diagnostics ([63d1a857](https://github.com/thedannywahl/cssdoc/commit/63d1a857))
- **providers:** Isolate fallback validation ([81d9d84d](https://github.com/thedannywahl/cssdoc/commit/81d9d84d))
- **docs:** Isolate frozen import validation ([78d16b25](https://github.com/thedannywahl/cssdoc/commit/78d16b25))
- **webref:** Separate grammar discovery steps ([09c50c4b](https://github.com/thedannywahl/cssdoc/commit/09c50c4b))
- **release:** Isolate promotion rollback ([36c3aed4](https://github.com/thedannywahl/cssdoc/commit/36c3aed4))
- **embedded:** Use native class match iteration ([767c5051](https://github.com/thedannywahl/cssdoc/commit/767c5051))
- **tooling:** Share root version validation ([ba8721db](https://github.com/thedannywahl/cssdoc/commit/ba8721db))
- **docs:** Share preview action styles ([aff2443a](https://github.com/thedannywahl/cssdoc/commit/aff2443a))

### 📖 Documentation

- Record 1.0 contract review fixtures ([051420e4](https://github.com/thedannywahl/cssdoc/commit/051420e4))
- Refine 1.0 contract and review fixtures ([b00a6b5d](https://github.com/thedannywahl/cssdoc/commit/b00a6b5d))
- Clarify remaining 1.0 contract decisions ([406105bb](https://github.com/thedannywahl/cssdoc/commit/406105bb))
- Move 1.0 contract out of public docs ([1d9bcf3d](https://github.com/thedannywahl/cssdoc/commit/1d9bcf3d))
- **lint:** Explain retained plugin rule exceptions ([ff2812fb](https://github.com/thedannywahl/cssdoc/commit/ff2812fb))
- **lint:** Record modernized rules and pending boundary reviews ([560b4d8d](https://github.com/thedannywahl/cssdoc/commit/560b4d8d))
- **lint:** Retain TypeScript void callback compatibility ([666cdb70](https://github.com/thedannywahl/cssdoc/commit/666cdb70))
- **lint:** Preserve explicit undefined return paths ([00064ad4](https://github.com/thedannywahl/cssdoc/commit/00064ad4))
- **lint:** Retain valid awaited-result and relative-URL syntax ([3c570258](https://github.com/thedannywahl/cssdoc/commit/3c570258))
- Document public parser and reference result members ([6d5e6f3f](https://github.com/thedannywahl/cssdoc/commit/6d5e6f3f))
- Record complete lint rule audit decisions ([0ae47b01](https://github.com/thedannywahl/cssdoc/commit/0ae47b01))
- **lint:** Record retained-rule option decisions ([6fb56a81](https://github.com/thedannywahl/cssdoc/commit/6fb56a81))
- **lint:** Clarify the e18e code-point rule decision ([1232648f](https://github.com/thedannywahl/cssdoc/commit/1232648f))
- **regex:** Document the narrowed exec signature ([ba858e79](https://github.com/thedannywahl/cssdoc/commit/ba858e79))
- **fallow:** Record pilot outcomes and explicit limitations ([5d55128c](https://github.com/thedannywahl/cssdoc/commit/5d55128c))
- **fallow:** Record Stage 7 baseline ([6e10cfde](https://github.com/thedannywahl/cssdoc/commit/6e10cfde))
- **spec:** Describe record header summaries ([87fb24ca](https://github.com/thedannywahl/cssdoc/commit/87fb24ca))
- **lint:** Describe planned 1.0 rules ([11cc6b20](https://github.com/thedannywahl/cssdoc/commit/11cc6b20))
- Remove out-of-workspace scan references ([5a5627b0](https://github.com/thedannywahl/cssdoc/commit/5a5627b0))
- **rules:** Clarify token description conflicts ([a16b0fa6](https://github.com/thedannywahl/cssdoc/commit/a16b0fa6))
- Document CSS state surface checks ([10322ab7](https://github.com/thedannywahl/cssdoc/commit/10322ab7))
- Clarify CSS state subject validation ([562fe338](https://github.com/thedannywahl/cssdoc/commit/562fe338))
- Migrate VS Code playground examples to 1.0 ([ae4c9dd0](https://github.com/thedannywahl/cssdoc/commit/ae4c9dd0))
- Align preview guides with 1.0 grammar ([fd138f11](https://github.com/thedannywahl/cssdoc/commit/fd138f11))
- **schema:** Clarify stable and preview schema publishing ([ea3b9276](https://github.com/thedannywahl/cssdoc/commit/ea3b9276))
- **config:** Clarify source discovery order ([415a274f](https://github.com/thedannywahl/cssdoc/commit/415a274f))
- **index:** Clarify unresolved link projection ([ef81f91e](https://github.com/thedannywahl/cssdoc/commit/ef81f91e))
- Use record-header summaries in editor examples ([3555cabb](https://github.com/thedannywahl/cssdoc/commit/3555cabb))
- **core:** Update grammar examples to record summaries ([a2815a5d](https://github.com/thedannywahl/cssdoc/commit/a2815a5d))
- Align lint references with 1.0 grammar ([4fc9f84e](https://github.com/thedannywahl/cssdoc/commit/4fc9f84e))
- Include the shared authoring scenario ([6a417c02](https://github.com/thedannywahl/cssdoc/commit/6a417c02))
- Show generated output for the shared example ([87a1e1f9](https://github.com/thedannywahl/cssdoc/commit/87a1e1f9))
- **guide:** Clarify private annotation references ([c3ec2a1c](https://github.com/thedannywahl/cssdoc/commit/c3ec2a1c))
- Add 1.0 migration guide ([b104aa86](https://github.com/thedannywahl/cssdoc/commit/b104aa86))
- Expand next integration guides ([db26af66](https://github.com/thedannywahl/cssdoc/commit/db26af66))
- Document CLI lint options ([345531db](https://github.com/thedannywahl/cssdoc/commit/345531db))
- Manage release links for package readmes ([22bce782](https://github.com/thedannywahl/cssdoc/commit/22bce782))
- Move regex authoring guide out of package readme ([bbfe5c05](https://github.com/thedannywahl/cssdoc/commit/bbfe5c05))
- Streamline config readme and update project guidance ([eed04166](https://github.com/thedannywahl/cssdoc/commit/eed04166))
- Move contributor guidance from root readme ([dd4e2ee6](https://github.com/thedannywahl/cssdoc/commit/dd4e2ee6))
- Streamline umbrella spec and stylelint readmes ([5103b3a4](https://github.com/thedannywahl/cssdoc/commit/5103b3a4))
- Streamline emitter and generator readmes ([1379310d](https://github.com/thedannywahl/cssdoc/commit/1379310d))
- Document syntax highlighting integrations ([1141a3dc](https://github.com/thedannywahl/cssdoc/commit/1141a3dc))
- Move model and provider guidance into guides ([676f58dc](https://github.com/thedannywahl/cssdoc/commit/676f58dc))
- Align editor setup with project sources ([b2d0b19e](https://github.com/thedannywahl/cssdoc/commit/b2d0b19e))
- Explain declaration bundle differences ([5788a4d2](https://github.com/thedannywahl/cssdoc/commit/5788a4d2))
- Correct eslint rule names in agent guide ([fcd849af](https://github.com/thedannywahl/cssdoc/commit/fcd849af))
- Clarify custom naming patterns ([068e6df2](https://github.com/thedannywahl/cssdoc/commit/068e6df2))
- **zed:** Link current language server reference ([2d72ba24](https://github.com/thedannywahl/cssdoc/commit/2d72ba24))
- Move contributor notes out of site ([59446d8b](https://github.com/thedannywahl/cssdoc/commit/59446d8b))
- Explain documentation package workflows ([06e177a2](https://github.com/thedannywahl/cssdoc/commit/06e177a2))
- **regex:** Separate user and contributor guidance ([25a2d92a](https://github.com/thedannywahl/cssdoc/commit/25a2d92a))
- **api:** Move package guidance into module documentation ([329af798](https://github.com/thedannywahl/cssdoc/commit/329af798))
- **examples:** Share guide scenarios as projects ([483372b8](https://github.com/thedannywahl/cssdoc/commit/483372b8))
- **examples:** Share configuration and generator scenarios ([62885dd9](https://github.com/thedannywahl/cssdoc/commit/62885dd9))
- Describe reorganized site and examples ([349b34bf](https://github.com/thedannywahl/cssdoc/commit/349b34bf))
- **contributing:** List the steps for adding a lint rule ([56c14ab2](https://github.com/thedannywahl/cssdoc/commit/56c14ab2))
- Complete workspace package map ([cf52879b](https://github.com/thedannywahl/cssdoc/commit/cf52879b))
- Include public subpaths in API reference ([ed380336](https://github.com/thedannywahl/cssdoc/commit/ed380336))
- State browser RegExp.escape requirement ([a6eec0d9](https://github.com/thedannywahl/cssdoc/commit/a6eec0d9))
- Rewrite beta guides and reference with shared examples ([d9297bcf](https://github.com/thedannywahl/cssdoc/commit/d9297bcf))
- **api:** Expand public contracts and internal invariants ([ea6f434e](https://github.com/thedannywahl/cssdoc/commit/ea6f434e))
- Update linting and doc-comment tags for clarity and consistency ([080a9530](https://github.com/thedannywahl/cssdoc/commit/080a9530))
- Remove legacy anchors from configuration documentation ([182ada49](https://github.com/thedannywahl/cssdoc/commit/182ada49))

### 📦 Build

- **vscode:** Target the bundled Node 24 runtime ([c1032b63](https://github.com/thedannywahl/cssdoc/commit/c1032b63))
- Hoist direct dependencies to pnpm catalog ([3df20830](https://github.com/thedannywahl/cssdoc/commit/3df20830))
- Split docs dependencies from package catalog ([524bfa97](https://github.com/thedannywahl/cssdoc/commit/524bfa97))
- Split root-only dependencies into catalog ([e50bed7a](https://github.com/thedannywahl/cssdoc/commit/e50bed7a))
- Remove redundant CodeMirror view override ([76a63fe9](https://github.com/thedannywahl/cssdoc/commit/76a63fe9))
- Deduplicate docs catalog entries ([c2931dd5](https://github.com/thedannywahl/cssdoc/commit/c2931dd5))
- Remove redundant Lezer common override ([a4270552](https://github.com/thedannywahl/cssdoc/commit/a4270552))
- Ratchet file length exceptions ([37c46718](https://github.com/thedannywahl/cssdoc/commit/37c46718))
- Enforce file length limits ([99eb87a7](https://github.com/thedannywahl/cssdoc/commit/99eb87a7))
- Exempt both webref packages from the release-age gate ([c7e3c35d](https://github.com/thedannywahl/cssdoc/commit/c7e3c35d))

### 🏡 Chore

- **fmt:** Enable sorting imports ([04e80d8b](https://github.com/thedannywahl/cssdoc/commit/04e80d8b))
- **lint:** Remediate suspicious warnings ([131cea4a](https://github.com/thedannywahl/cssdoc/commit/131cea4a))
- **lint:** Enable pedantic warnings ([bff10f02](https://github.com/thedannywahl/cssdoc/commit/bff10f02))
- **lint:** Enabled perf rules to 'warn' ([ea9b9233](https://github.com/thedannywahl/cssdoc/commit/ea9b9233))
- **lint:** Config styles to 'warn' ([f5126091](https://github.com/thedannywahl/cssdoc/commit/f5126091))
- **lint:** Remove redundant warning for prefer-importing-vitest-globals rule ([75efd444](https://github.com/thedannywahl/cssdoc/commit/75efd444))
- **lint:** Enable restriction to 'warn' ([c74fca7d](https://github.com/thedannywahl/cssdoc/commit/c74fca7d))
- **lint:** Update nursery rules to warn for control flow, imports, and Node ESM globals ([a6a0c9c7](https://github.com/thedannywahl/cssdoc/commit/a6a0c9c7))
- **lint:** Integrate eslint-plugin-regexp for regex linting and add related rules ([24b69b97](https://github.com/thedannywahl/cssdoc/commit/24b69b97))
- **lint:** Activate type-aware promise checks ([3d19c618](https://github.com/thedannywahl/cssdoc/commit/3d19c618))
- **lint:** Reject misused promises ([91642aa2](https://github.com/thedannywahl/cssdoc/commit/91642aa2))
- **lint:** Require exhaustive switches ([91c29637](https://github.com/thedannywahl/cssdoc/commit/91c29637))
- **lint:** Enforce consistent type imports ([8b6f8fd3](https://github.com/thedannywahl/cssdoc/commit/8b6f8fd3))
- **lint:** Reject unsafe TypeScript assignments ([8d5092d7](https://github.com/thedannywahl/cssdoc/commit/8d5092d7))
- **lint:** Reject unsafe TypeScript arguments ([4348135e](https://github.com/thedannywahl/cssdoc/commit/4348135e))
- **lint:** Reject unsafe TypeScript calls ([f2ce1818](https://github.com/thedannywahl/cssdoc/commit/f2ce1818))
- **lint:** Reject unsafe TypeScript member access ([32abc16b](https://github.com/thedannywahl/cssdoc/commit/32abc16b))
- **lint:** Reject unsafe TypeScript returns ([83a752fa](https://github.com/thedannywahl/cssdoc/commit/83a752fa))
- **lint:** Require Node import protocol ([5a6ec8b4](https://github.com/thedannywahl/cssdoc/commit/5a6ec8b4))
- **lint:** Prevent type-only import side effects ([8f56e85e](https://github.com/thedannywahl/cssdoc/commit/8f56e85e))
- **lint:** Reject unbound methods ([d6319c2f](https://github.com/thedannywahl/cssdoc/commit/d6319c2f))
- **lint:** Avoid redundant collection arguments ([ee47f0ff](https://github.com/thedannywahl/cssdoc/commit/ee47f0ff))
- **lint:** Avoid unnecessary template expressions ([c01e43de](https://github.com/thedannywahl/cssdoc/commit/c01e43de))
- **lint:** Prefer includes for existence checks ([18938368](https://github.com/thedannywahl/cssdoc/commit/18938368))
- **lint:** Check includes in JavaScript ([4cc710a6](https://github.com/thedannywahl/cssdoc/commit/4cc710a6))
- **lint:** Check builtin constructor usage ([9b0f25e0](https://github.com/thedannywahl/cssdoc/commit/9b0f25e0))
- **lint:** Avoid redundant spreads ([fce0d522](https://github.com/thedannywahl/cssdoc/commit/fce0d522))
- **lint:** Prefer direct array iteration ([61e266b0](https://github.com/thedannywahl/cssdoc/commit/61e266b0))
- **lint:** Allow explicit exported types ([38cdf8fb](https://github.com/thedannywahl/cssdoc/commit/38cdf8fb))
- **lint:** Remove redundant reference directive ([5e1922a6](https://github.com/thedannywahl/cssdoc/commit/5e1922a6))
- **lint:** Reject unsafe TypeScript suppressions ([56c795b7](https://github.com/thedannywahl/cssdoc/commit/56c795b7))
- **lint:** Reject TypeScript require imports ([85958413](https://github.com/thedannywahl/cssdoc/commit/85958413))
- **lint:** Document redundant require rule ([e256f9ce](https://github.com/thedannywahl/cssdoc/commit/e256f9ce))
- **lint:** Require explicit API boundary types ([67209b67](https://github.com/thedannywahl/cssdoc/commit/67209b67))
- **lint:** Reject misused spreads ([31dd7fce](https://github.com/thedannywahl/cssdoc/commit/31dd7fce))
- **lint:** Allow dynamic property removal ([dd78ce70](https://github.com/thedannywahl/cssdoc/commit/dd78ce70))
- **lint:** Allow explicit boolean comparisons ([a010506d](https://github.com/thedannywahl/cssdoc/commit/a010506d))
- **lint:** Allow mutable parameters ([ba5bc48c](https://github.com/thedannywahl/cssdoc/commit/ba5bc48c))
- **lint:** Allow idiomatic truthiness checks ([e424cfc7](https://github.com/thedannywahl/cssdoc/commit/e424cfc7))
- **lint:** Allow invariant assertions ([30d5571d](https://github.com/thedannywahl/cssdoc/commit/30d5571d))
- **lint:** Allow protocol null values ([f9428d3d](https://github.com/thedannywahl/cssdoc/commit/f9428d3d))
- **lint:** Allow array forEach callbacks ([0d0a8e92](https://github.com/thedannywahl/cssdoc/commit/0d0a8e92))
- **lint:** Allow concise switch cases ([fe79107e](https://github.com/thedannywahl/cssdoc/commit/fe79107e))
- **lint:** Allow in-place sorting ([a948907e](https://github.com/thedannywahl/cssdoc/commit/a948907e))
- **lint:** Allow in-place reversal ([cffa9afd](https://github.com/thedannywahl/cssdoc/commit/cffa9afd))
- **lint:** Allow inferred local return types ([4f16fe73](https://github.com/thedannywahl/cssdoc/commit/4f16fe73))
- **lint:** Reject explicit any types ([df257956](https://github.com/thedannywahl/cssdoc/commit/df257956))
- **lint:** Allow intentional empty object types ([40d1bccf](https://github.com/thedannywahl/cssdoc/commit/40d1bccf))
- **lint:** Permit empty component placeholders ([25ddb210](https://github.com/thedannywahl/cssdoc/commit/25ddb210))
- **lint:** Add Vue linting rules for documentation site ([0c60a05c](https://github.com/thedannywahl/cssdoc/commit/0c60a05c))
- **lint:** Reject accidental switch fallthrough ([77de58b9](https://github.com/thedannywahl/cssdoc/commit/77de58b9))
- **lint:** Reject unreachable loops ([c8da1bc7](https://github.com/thedannywahl/cssdoc/commit/c8da1bc7))
- **lint:** Reject useless assignments ([52d63f08](https://github.com/thedannywahl/cssdoc/commit/52d63f08))
- **lint:** Reject unsafe Function types ([d9d3b75b](https://github.com/thedannywahl/cssdoc/commit/d9d3b75b))
- **lint:** Reject unsafe enum assignments ([112422d3](https://github.com/thedannywahl/cssdoc/commit/112422d3))
- **lint:** Reject unsafe enum comparisons ([b40a482e](https://github.com/thedannywahl/cssdoc/commit/b40a482e))
- **lint:** Reject recursive accessors ([96108cde](https://github.com/thedannywahl/cssdoc/commit/96108cde))
- **lint:** Reject shared references in array fills ([c592c145](https://github.com/thedannywahl/cssdoc/commit/c592c145))
- **lint:** Require non-string sort comparators ([90db0017](https://github.com/thedannywahl/cssdoc/commit/90db0017))
- **lint:** Flag deprecated APIs ([db85ab5b](https://github.com/thedannywahl/cssdoc/commit/db85ab5b))
- **lint:** Flag confusing void expressions ([0e99e67a](https://github.com/thedannywahl/cssdoc/commit/0e99e67a))
- **lint:** Name default exports ([bcb2ac50](https://github.com/thedannywahl/cssdoc/commit/bcb2ac50))
- **lint:** Prefer catch for promise rejection ([e9e74ee2](https://github.com/thedannywahl/cssdoc/commit/e9e74ee2))
- **lint:** Require JSDoc parameter types in JavaScript ([7ea8067a](https://github.com/thedannywahl/cssdoc/commit/7ea8067a))
- **lint:** Require JSDoc return types in JavaScript ([11c4a3bf](https://github.com/thedannywahl/cssdoc/commit/11c4a3bf))
- **lint:** Require JSDoc exception types in JavaScript ([c36fc78a](https://github.com/thedannywahl/cssdoc/commit/c36fc78a))
- **lint:** Use consistent test declarations ([df65c336](https://github.com/thedannywahl/cssdoc/commit/df65c336))
- **lint:** Clarify type-only import syntax ([0c0fa0f0](https://github.com/thedannywahl/cssdoc/commit/0c0fa0f0))
- **lint:** Distinguish non-null assertions from type casts ([1f6bdba8](https://github.com/thedannywahl/cssdoc/commit/1f6bdba8))
- **lint:** Prefer native cloning and test emitted JSON directly ([94f7859f](https://github.com/thedannywahl/cssdoc/commit/94f7859f))
- **lint:** Keep default public accessibility implicit ([9a1d23bf](https://github.com/thedannywahl/cssdoc/commit/9a1d23bf))
- **lint:** Require async promise-owning declarations ([f284a58b](https://github.com/thedannywahl/cssdoc/commit/f284a58b))
- **lint:** Prefer ESM outside the bundled parser shim ([531cbc7b](https://github.com/thedannywahl/cssdoc/commit/531cbc7b))
- **lint:** Add the e18e plugin for rule evaluation ([65e41a9a](https://github.com/thedannywahl/cssdoc/commit/65e41a9a))
- **lint:** Add the official JSON language plugin ([1a78a39f](https://github.com/thedannywahl/cssdoc/commit/1a78a39f))
- **docs:** Add Markdown lint tooling ([07079e2c](https://github.com/thedannywahl/cssdoc/commit/07079e2c))
- **fallow:** Pin native analysis and record discovery baselines ([92b27be0](https://github.com/thedannywahl/cssdoc/commit/92b27be0))
- **fallow:** Require verified full and production dead-code checks ([69dcf0ee](https://github.com/thedannywahl/cssdoc/commit/69dcf0ee))
- **fallow:** Require the verified architecture gate ([7f6cf945](https://github.com/thedannywahl/cssdoc/commit/7f6cf945))
- **fallow:** Enforce reviewed exact and near clone budgets ([4c7edca7](https://github.com/thedannywahl/cssdoc/commit/4c7edca7))
- **fallow:** Define graph-only structural health policy ([c7fdd52a](https://github.com/thedannywahl/cssdoc/commit/c7fdd52a))
- **fallow:** Enforce structural health and complexity gates ([6d3b79ff](https://github.com/thedannywahl/cssdoc/commit/6d3b79ff))
- **fallow:** Rename config to jsonc ([3c7e11bd](https://github.com/thedannywahl/cssdoc/commit/3c7e11bd))
- **lint:** Add missing tsdoc statements. ([1f997f07](https://github.com/thedannywahl/cssdoc/commit/1f997f07))
- Update pnpm workspace dependencies and improve coverage script ([43be6dce](https://github.com/thedannywahl/cssdoc/commit/43be6dce))
- Update dependencies in pnpm-workspace.yaml ([d7ac0e44](https://github.com/thedannywahl/cssdoc/commit/d7ac0e44))
- Migrate to vitepress-plugin-banner ([3cb35006](https://github.com/thedannywahl/cssdoc/commit/3cb35006))
- **tooling:** Refresh reviewed Fallow clone fingerprints ([6fe1e801](https://github.com/thedannywahl/cssdoc/commit/6fe1e801))
- **docs:** Mark version snapshots as generated ([6c7ffb41](https://github.com/thedannywahl/cssdoc/commit/6c7ffb41))
- **tooling:** Align project quality boundaries ([35c80c71](https://github.com/thedannywahl/cssdoc/commit/35c80c71))
- **tooling:** Record reviewed clone boundaries ([dbe4b9bb](https://github.com/thedannywahl/cssdoc/commit/dbe4b9bb))
- Introduce advisory file length limits ([d199daea](https://github.com/thedannywahl/cssdoc/commit/d199daea))
- Guard file length policy consistency ([a013bd76](https://github.com/thedannywahl/cssdoc/commit/a013bd76))
- **stylelint:** Remove unused core dependency ([58cdf8bf](https://github.com/thedannywahl/cssdoc/commit/58cdf8bf))
- **packages:** Declare supported Node runtime ([ddbe1aa3](https://github.com/thedannywahl/cssdoc/commit/ddbe1aa3))
- Avoid internal deprecated grammar warnings ([ff161785](https://github.com/thedannywahl/cssdoc/commit/ff161785))
- Align quality checks with workspace usage ([21cd673e](https://github.com/thedannywahl/cssdoc/commit/21cd673e))
- Update dependencies in pnpm-workspace.yaml ([3ea5fa90](https://github.com/thedannywahl/cssdoc/commit/3ea5fa90))
- **lint:** Enable vitest/padding-around-all ([c4d15b62](https://github.com/thedannywahl/cssdoc/commit/c4d15b62))
- **lint:** Run oxlint ([8c1eaadb](https://github.com/thedannywahl/cssdoc/commit/8c1eaadb))
- Add lint-check patterns to .gitignore ([5cc29b72](https://github.com/thedannywahl/cssdoc/commit/5cc29b72))
- **release:** Prepare v1.0.0-beta.1 ([60896bc7](https://github.com/thedannywahl/cssdoc/commit/60896bc7))

### ✅ Tests

- Verify cross-mode scanner boundary parity ([e9c428b5](https://github.com/thedannywahl/cssdoc/commit/e9c428b5))
- Cover integrated embedded prose boundaries ([25fd6581](https://github.com/thedannywahl/cssdoc/commit/25fd6581))
- Cover incomplete private link lookups ([01bc540e](https://github.com/thedannywahl/cssdoc/commit/01bc540e))
- Add integrated embedded projection fixture ([2b29e36d](https://github.com/thedannywahl/cssdoc/commit/2b29e36d))
- Add public output safety matrix ([cdf9c5d5](https://github.com/thedannywahl/cssdoc/commit/cdf9c5d5))
- Finalize lite dependency audit ([645dce1b](https://github.com/thedannywahl/cssdoc/commit/645dce1b))
- Add phase two bundle gate ([d3062122](https://github.com/thedannywahl/cssdoc/commit/d3062122))
- **lint:** Require explicit boolean matchers ([bb4bf2d9](https://github.com/thedannywahl/cssdoc/commit/bb4bf2d9))
- **lint:** Use resolves for async assertions ([d2a46702](https://github.com/thedannywahl/cssdoc/commit/d2a46702))
- **fallow:** Clear fixture warnings and avoid stale module caches ([0039ddb0](https://github.com/thedannywahl/cssdoc/commit/0039ddb0))
- **fallow:** Scope regex mutation to literal fixtures ([2fe05c9b](https://github.com/thedannywahl/cssdoc/commit/2fe05c9b))
- **core:** Simplify CommonMark boundary traversal ([826932f8](https://github.com/thedannywahl/cssdoc/commit/826932f8))
- **spec:** Split pattern association checks ([2a38e485](https://github.com/thedannywahl/cssdoc/commit/2a38e485))
- **syntax:** Iterate TextMate include graphs ([d4be900b](https://github.com/thedannywahl/cssdoc/commit/d4be900b))
- **core:** Split packed-lite audit helpers ([dd7fa1ec](https://github.com/thedannywahl/cssdoc/commit/dd7fa1ec))
- **vscode:** Split smoke message handling ([3b239fa3](https://github.com/thedannywahl/cssdoc/commit/3b239fa3))
- **docs:** Cover playground and Mermaid components ([16e226eb](https://github.com/thedannywahl/cssdoc/commit/16e226eb))
- **generators:** Cover CEM and DTCG output cases ([1316580b](https://github.com/thedannywahl/cssdoc/commit/1316580b))
- **vscode-custom-data:** Cover optional and duplicate entries ([6f1d53c2](https://github.com/thedannywahl/cssdoc/commit/6f1d53c2))
- **core:** Cover example filtering and privacy projection ([440fc4d4](https://github.com/thedannywahl/cssdoc/commit/440fc4d4))
- **core:** Cover cardinality and prose helpers ([c9f073c9](https://github.com/thedannywahl/cssdoc/commit/c9f073c9))
- **providers:** Cover rule settings and plaintext hovers ([cd0b7fa4](https://github.com/thedannywahl/cssdoc/commit/cd0b7fa4))
- Cover compilation, visibility, and directives ([587000ff](https://github.com/thedannywahl/cssdoc/commit/587000ff))
- **coverage:** Exercise summary validation and grouping ([88b393d6](https://github.com/thedannywahl/cssdoc/commit/88b393d6))
- **tooling:** Cover coverage ratchet and benchmark reporting ([c2e82a3e](https://github.com/thedannywahl/cssdoc/commit/c2e82a3e))
- **core:** Cover model validation and CLI errors ([8b16b791](https://github.com/thedannywahl/cssdoc/commit/8b16b791))
- **core:** Cover malformed URLs and CSS dialect parsing ([26fa03f8](https://github.com/thedannywahl/cssdoc/commit/26fa03f8))
- **docs:** Cover build plugins and lint reference data ([3de19baf](https://github.com/thedannywahl/cssdoc/commit/3de19baf))
- **index:** Cover public model projection ([928c2152](https://github.com/thedannywahl/cssdoc/commit/928c2152))
- **release:** Cover Zed version and registry commands ([ed8b73e4](https://github.com/thedannywahl/cssdoc/commit/ed8b73e4))
- **typedoc:** Exercise renderer lifecycle ([8c915d34](https://github.com/thedannywahl/cssdoc/commit/8c915d34))
- **providers:** Cover facade completions and diagnostics ([11fd1281](https://github.com/thedannywahl/cssdoc/commit/11fd1281))
- **docs:** Cover non-chunk bundle assets ([39a19e98](https://github.com/thedannywahl/cssdoc/commit/39a19e98))
- **config:** Cover provider resolution policies ([52f0b657](https://github.com/thedannywahl/cssdoc/commit/52f0b657))
- **lsp:** Exercise source server over LSP streams ([6464dbe8](https://github.com/thedannywahl/cssdoc/commit/6464dbe8))
- **docs:** Cover generated documentation assets ([1132d3f3](https://github.com/thedannywahl/cssdoc/commit/1132d3f3))
- **vscode:** Cover marketplace icon generation ([99017b20](https://github.com/thedannywahl/cssdoc/commit/99017b20))
- **markdown:** Cover embedded and dialect builds ([de21faad](https://github.com/thedannywahl/cssdoc/commit/de21faad))
- **stylelint:** Cover secondary option validation ([9bb33515](https://github.com/thedannywahl/cssdoc/commit/9bb33515))
- **codemirror:** Exercise editor decorations and token categories ([f46d76cc](https://github.com/thedannywahl/cssdoc/commit/f46d76cc))
- **embedded:** Cover explicit automatic host detection ([0e1b44d6](https://github.com/thedannywahl/cssdoc/commit/0e1b44d6))
- **core:** Cover selective tag support configuration ([29f4a65c](https://github.com/thedannywahl/cssdoc/commit/29f4a65c))
- **lsp:** Validate client settings edge cases ([a1d74281](https://github.com/thedannywahl/cssdoc/commit/a1d74281))
- **core:** Cover full Markdown grammar operations ([ecef3654](https://github.com/thedannywahl/cssdoc/commit/ecef3654))
- **benchmarks:** Cover comparison validation and CLI ([75656808](https://github.com/thedannywahl/cssdoc/commit/75656808))
- **fallow:** Cover malformed health configuration ([c54f708c](https://github.com/thedannywahl/cssdoc/commit/c54f708c))
- **fallow:** Exercise staged audit wrapper failures ([bbecc66d](https://github.com/thedannywahl/cssdoc/commit/bbecc66d))
- **toolchain:** Verify merged package build settings ([095dc8cc](https://github.com/thedannywahl/cssdoc/commit/095dc8cc))
- **syntaxes:** Verify TextMate asset generation ([8d7d0148](https://github.com/thedannywahl/cssdoc/commit/8d7d0148))
- **vscode:** Exercise bundled css-tree shim ([b75d1e20](https://github.com/thedannywahl/cssdoc/commit/b75d1e20))
- **vscode:** Cover extension lifecycle and edit handling ([1a80ecb7](https://github.com/thedannywahl/cssdoc/commit/1a80ecb7))
- **vscode:** Verify language server bootstrap ([8cc85be4](https://github.com/thedannywahl/cssdoc/commit/8cc85be4))
- **core:** Verify model schema generation and drift ([a437e00d](https://github.com/thedannywahl/cssdoc/commit/a437e00d))
- **config:** Verify schema mirror drift and regeneration ([47eb7518](https://github.com/thedannywahl/cssdoc/commit/47eb7518))
- **cli:** Exercise published executable ([52bf6f02](https://github.com/thedannywahl/cssdoc/commit/52bf6f02))
- **toolchain:** Exercise conventional commit policy ([7fe614c5](https://github.com/thedannywahl/cssdoc/commit/7fe614c5))
- **cli:** Cover interactive prompts and runtime adapters ([d881f54a](https://github.com/thedannywahl/cssdoc/commit/d881f54a))
- **docs:** Exercise site metadata and Markdown transforms ([ec6f15e9](https://github.com/thedannywahl/cssdoc/commit/ec6f15e9))
- **docs:** Verify theme component registration ([fd404695](https://github.com/thedannywahl/cssdoc/commit/fd404695))
- **providers:** Cover unscoped and incomplete highlights ([c9ec54ae](https://github.com/thedannywahl/cssdoc/commit/c9ec54ae))
- **regex:** Cover shared capture contract validation ([67174a8c](https://github.com/thedannywahl/cssdoc/commit/67174a8c))
- **release:** Verify changelog hook behavior ([a8a39b7f](https://github.com/thedannywahl/cssdoc/commit/a8a39b7f))
- **toolchain:** Cover package type checks and cleanup ([ab841921](https://github.com/thedannywahl/cssdoc/commit/ab841921))
- **llms:** Cover digest facets and file output ([29cc6f6e](https://github.com/thedannywahl/cssdoc/commit/29cc6f6e))
- **html:** Cover rendered component facets ([484d86ee](https://github.com/thedannywahl/cssdoc/commit/484d86ee))
- **core:** Cover Mermaid structure rendering ([93ec2dfb](https://github.com/thedannywahl/cssdoc/commit/93ec2dfb))
- **config:** Cover config errors and inheritance ([119d1328](https://github.com/thedannywahl/cssdoc/commit/119d1328))
- **eslint:** Cover rule options and usage edges ([c32b9f56](https://github.com/thedannywahl/cssdoc/commit/c32b9f56))
- **markdown:** Cover facets and structure variants ([8fd01edc](https://github.com/thedannywahl/cssdoc/commit/8fd01edc))
- **index:** Cover value sites and model queries ([2c6e5d80](https://github.com/thedannywahl/cssdoc/commit/2c6e5d80))
- **language-server:** Cover scope and property resolution ([eeb315a9](https://github.com/thedannywahl/cssdoc/commit/eeb315a9))
- **fallow:** Exercise runtime evidence capture ([45f84829](https://github.com/thedannywahl/cssdoc/commit/45f84829))
- **fallow:** Exercise runtime evidence workload ([0f5fc905](https://github.com/thedannywahl/cssdoc/commit/0f5fc905))
- **core:** Cover modifier convention matching ([4a0ad600](https://github.com/thedannywahl/cssdoc/commit/4a0ad600))
- **core:** Cover doc grammar edge cases ([9d158b59](https://github.com/thedannywahl/cssdoc/commit/9d158b59))
- **core:** Cover parsed facet merging ([4aab54a9](https://github.com/thedannywahl/cssdoc/commit/4aab54a9))
- **language-server:** Cover workspace and document events ([750b13c7](https://github.com/thedannywahl/cssdoc/commit/750b13c7))
- **providers:** Cover selector operators and hover facets ([4b04553c](https://github.com/thedannywahl/cssdoc/commit/4b04553c))
- **providers:** Exercise consumer diagnostics ([74def7fc](https://github.com/thedannywahl/cssdoc/commit/74def7fc))
- **providers:** Cover configured hover sections ([01804b17](https://github.com/thedannywahl/cssdoc/commit/01804b17))
- **language-server:** Cover dialects and error handling ([03c52fa3](https://github.com/thedannywahl/cssdoc/commit/03c52fa3))
- **providers:** Cover record variants and value handling ([e6dae6bb](https://github.com/thedannywahl/cssdoc/commit/e6dae6bb))
- **lint-core:** Verify diagnostic adapter boundaries ([10c3bfc9](https://github.com/thedannywahl/cssdoc/commit/10c3bfc9))
- **coverage:** Enforce workspace and per-file floors ([905729a8](https://github.com/thedannywahl/cssdoc/commit/905729a8))
- **core:** Define tag-first inline code boundaries ([ae2f2cb8](https://github.com/thedannywahl/cssdoc/commit/ae2f2cb8))
- **markdown:** Compile private labels in VitePress ([668a5edf](https://github.com/thedannywahl/cssdoc/commit/668a5edf))
- Integrate embedded parser and renderer safety ([b72b6619](https://github.com/thedannywahl/cssdoc/commit/b72b6619))
- **core:** Measure complete phase two bundles ([9c34cd67](https://github.com/thedannywahl/cssdoc/commit/9c34cd67))
- **markdown:** Verify embedded prose source spans ([0fca3eaf](https://github.com/thedannywahl/cssdoc/commit/0fca3eaf))
- **cli:** Exercise membership rule config overrides ([c0a38ba6](https://github.com/thedannywahl/cssdoc/commit/c0a38ba6))
- **json:** Cover record summary projection ([333092fe](https://github.com/thedannywahl/cssdoc/commit/333092fe))
- **config:** Cover missing versions in extends layers ([d56c2a8b](https://github.com/thedannywahl/cssdoc/commit/d56c2a8b))
- **lint:** Compare conformance across all hosts ([bb36b102](https://github.com/thedannywahl/cssdoc/commit/bb36b102))
- **language-server:** Refresh open document after config changes ([09ad1fae](https://github.com/thedannywahl/cssdoc/commit/09ad1fae))
- **providers:** Cover canonical host part selectors ([fa824140](https://github.com/thedannywahl/cssdoc/commit/fa824140))
- **config:** Align migration runner with remark sections ([63c76cff](https://github.com/thedannywahl/cssdoc/commit/63c76cff))
- **html:** Align remark mode assertion with config precedence ([dbfe33cf](https://github.com/thedannywahl/cssdoc/commit/dbfe33cf))
- Cover invalid config across lint hosts ([f4cdc2ec](https://github.com/thedannywahl/cssdoc/commit/f4cdc2ec))
- Cover host config override migration ([e31bc811](https://github.com/thedannywahl/cssdoc/commit/e31bc811))
- Preserve host migration review state on resume ([6890b55c](https://github.com/thedannywahl/cssdoc/commit/6890b55c))
- Verify migrated directive suppression scope ([cb51b24d](https://github.com/thedannywahl/cssdoc/commit/cb51b24d))
- Preserve inherited rule settings in migrations ([bcdaf3ef](https://github.com/thedannywahl/cssdoc/commit/bcdaf3ef))
- Cover unsupported legacy config migration ([18eff805](https://github.com/thedannywahl/cssdoc/commit/18eff805))
- **codemirror:** Stop highlighting removed members tag ([cd4be780](https://github.com/thedannywahl/cssdoc/commit/cd4be780))
- **config:** Add migration corpus acceptance ([a7e4d33f](https://github.com/thedannywahl/cssdoc/commit/a7e4d33f))
- **config:** Resolve schema checks from the repository root ([6d380ddf](https://github.com/thedannywahl/cssdoc/commit/6d380ddf))
- **config:** Separate docs lint coverage cases ([e721376a](https://github.com/thedannywahl/cssdoc/commit/e721376a))
- **providers:** Verify record description fix span ([ea6e235d](https://github.com/thedannywahl/cssdoc/commit/ea6e235d))
- **config:** Account for migration review issues ([9e4047a5](https://github.com/thedannywahl/cssdoc/commit/9e4047a5))
- **tooling:** Allow time for git-driven gates ([1e8dc39b](https://github.com/thedannywahl/cssdoc/commit/1e8dc39b))
- **core:** Audit published lite bundle graph ([273f180b](https://github.com/thedannywahl/cssdoc/commit/273f180b))
- **core:** Pin model schema version fingerprint ([0edff2a3](https://github.com/thedannywahl/cssdoc/commit/0edff2a3))
- **core:** Normalize model fingerprint line endings ([03342180](https://github.com/thedannywahl/cssdoc/commit/03342180))
- **config:** Cover source-qualified project records ([08abef6f](https://github.com/thedannywahl/cssdoc/commit/08abef6f))
- **core:** Audit lite entry source maps ([db200c27](https://github.com/thedannywahl/cssdoc/commit/db200c27))
- **lint:** Cover scoped directives across hosts ([7e4f5168](https://github.com/thedannywahl/cssdoc/commit/7e4f5168))
- **typedoc:** Cover render option forwarding ([a0678448](https://github.com/thedannywahl/cssdoc/commit/a0678448))
- **json:** Cover inherited internal documentation ([e814b754](https://github.com/thedannywahl/cssdoc/commit/e814b754))
- **emitters:** Cover private example builds ([a95ce360](https://github.com/thedannywahl/cssdoc/commit/a95ce360))
- **config:** Cover provider cache invalidation ([959ef530](https://github.com/thedannywahl/cssdoc/commit/959ef530))
- **config:** Avoid conflicting mock call lint rules ([69e7c111](https://github.com/thedannywahl/cssdoc/commit/69e7c111))
- **config:** Resolve mock assertion lint conflict ([add2767b](https://github.com/thedannywahl/cssdoc/commit/add2767b))
- **config:** Assert provider source read path ([e451c86e](https://github.com/thedannywahl/cssdoc/commit/e451c86e))
- **config:** Verify inherited provider settings refresh ([c0f9e1f0](https://github.com/thedannywahl/cssdoc/commit/c0f9e1f0))
- **language-server:** Cover embedded project definitions ([9046fcb2](https://github.com/thedannywahl/cssdoc/commit/9046fcb2))
- **index:** Cover qualified snapshot privacy ([451e274f](https://github.com/thedannywahl/cssdoc/commit/451e274f))
- **language-server:** Compare project diagnostic ranges ([b7283b5e](https://github.com/thedannywahl/cssdoc/commit/b7283b5e))
- **project:** Cover inherited provider links in emitters ([dd314ac0](https://github.com/thedannywahl/cssdoc/commit/dd314ac0))
- **config:** Cover linked legacy summary migration ([ba267bd4](https://github.com/thedannywahl/cssdoc/commit/ba267bd4))
- Update CLI and lint fixtures for 1.0 grammar ([a0065962](https://github.com/thedannywahl/cssdoc/commit/a0065962))
- **embedded:** Use 1.0 summary syntax ([d4e73f43](https://github.com/thedannywahl/cssdoc/commit/d4e73f43))
- Update generator and dialect summary fixtures ([9a9d3872](https://github.com/thedannywahl/cssdoc/commit/9a9d3872))
- **lint-core:** Replace legacy summary fixtures ([9a1f4526](https://github.com/thedannywahl/cssdoc/commit/9a1f4526))
- **providers:** Use record-header summaries ([a83a8648](https://github.com/thedannywahl/cssdoc/commit/a83a8648))
- **emitters:** Use record-header summaries ([1932f46c](https://github.com/thedannywahl/cssdoc/commit/1932f46c))
- **core:** Use record-header summaries in parsing fixtures ([4ac15bb9](https://github.com/thedannywahl/cssdoc/commit/4ac15bb9))
- Update index and plugin summary fixtures ([691fd656](https://github.com/thedannywahl/cssdoc/commit/691fd656))
- **language-server:** Use record-header summaries ([d15b5c4c](https://github.com/thedannywahl/cssdoc/commit/d15b5c4c))
- Modernize inline summary fixtures ([52ab7b41](https://github.com/thedannywahl/cssdoc/commit/52ab7b41))
- **language-server:** Avoid shadowing token source ([bb09c675](https://github.com/thedannywahl/cssdoc/commit/bb09c675))
- **core:** Use current tags in grammar boundary cases ([917e470c](https://github.com/thedannywahl/cssdoc/commit/917e470c))
- Exercise editor boundaries with current tags ([5e1b6fc1](https://github.com/thedannywahl/cssdoc/commit/5e1b6fc1))
- Update linked and private prose fixtures ([8c9678b0](https://github.com/thedannywahl/cssdoc/commit/8c9678b0))
- **benchmarks:** Advance corpus to 1.0 grammar ([23698bd2](https://github.com/thedannywahl/cssdoc/commit/23698bd2))
- Remove legacy summary fixture remnants ([06528be8](https://github.com/thedannywahl/cssdoc/commit/06528be8))
- Cover configured prose projection modes ([037f6b5b](https://github.com/thedannywahl/cssdoc/commit/037f6b5b))
- Snapshot frozen legacy corpus migrations ([24b150de](https://github.com/thedannywahl/cssdoc/commit/24b150de))
- Verify frozen corpus summary preservation ([b621b25a](https://github.com/thedannywahl/cssdoc/commit/b621b25a))
- **docs:** Validate CSS examples against 1.0 ([60300ede](https://github.com/thedannywahl/cssdoc/commit/60300ede))
- **docs:** Assert diagnostics for invalid examples ([c4dabac4](https://github.com/thedannywahl/cssdoc/commit/c4dabac4))
- Compare shared scenarios across lint hosts ([d7446b8c](https://github.com/thedannywahl/cssdoc/commit/d7446b8c))
- **typedoc:** Exercise shared scenario rendering options ([c24e0732](https://github.com/thedannywahl/cssdoc/commit/c24e0732))
- **migrate:** Exercise archived layout example ([eeabdb64](https://github.com/thedannywahl/cssdoc/commit/eeabdb64))
- **docs:** Check frozen example links ([c3663c3a](https://github.com/thedannywahl/cssdoc/commit/c3663c3a))
- **projection:** Cover unresolved references in outputs ([d5d42e31](https://github.com/thedannywahl/cssdoc/commit/d5d42e31))
- **config:** Snapshot migrated 0.20 project outputs ([a2799756](https://github.com/thedannywahl/cssdoc/commit/a2799756))
- **parser:** Cover unfinished doc comments ([479cc7e1](https://github.com/thedannywahl/cssdoc/commit/479cc7e1))
- **config:** Cover cross-output privacy projection ([b23a1af0](https://github.com/thedannywahl/cssdoc/commit/b23a1af0))
- **config:** Use supported tags in configuration tests ([61e88f17](https://github.com/thedannywahl/cssdoc/commit/61e88f17))
- **migrate:** Verify reviewed frozen scenarios ([029bf014](https://github.com/thedannywahl/cssdoc/commit/029bf014))
- **migrate:** Compare historical scenario outputs ([6f7138f4](https://github.com/thedannywahl/cssdoc/commit/6f7138f4))
- **typedoc:** Cover annotation and provider forwarding ([f4ef1a3a](https://github.com/thedannywahl/cssdoc/commit/f4ef1a3a))
- **typedoc:** Enforce complete render option forwarding ([57c674c6](https://github.com/thedannywahl/cssdoc/commit/57c674c6))
- Enforce published readme documentation policy ([9a6c4e52](https://github.com/thedannywahl/cssdoc/commit/9a6c4e52))
- **core:** Use supported tags in configuration coverage ([6883a0df](https://github.com/thedannywahl/cssdoc/commit/6883a0df))
- **vscode:** Update extension activation fixtures ([1dc49731](https://github.com/thedannywahl/cssdoc/commit/1dc49731))
- **markdown:** Separate prose rendering cases ([2c9b1aee](https://github.com/thedannywahl/cssdoc/commit/2c9b1aee))
- **index:** Separate reference resolution cases ([2258d4c4](https://github.com/thedannywahl/cssdoc/commit/2258d4c4))
- **providers:** Separate behavior suites ([a42e5102](https://github.com/thedannywahl/cssdoc/commit/a42e5102))
- **core:** Separate grammar and rendering suites ([7a480a27](https://github.com/thedannywahl/cssdoc/commit/7a480a27))
- **core:** Restore existing grammar cases ([b653fcf6](https://github.com/thedannywahl/cssdoc/commit/b653fcf6))
- **core:** Isolate prose safety cases ([81e9edff](https://github.com/thedannywahl/cssdoc/commit/81e9edff))
- **config:** Separate toolchain lint suites ([4bc58ed4](https://github.com/thedannywahl/cssdoc/commit/4bc58ed4))
- **language-server:** Separate feature integration cases ([37a8b090](https://github.com/thedannywahl/cssdoc/commit/37a8b090))
- **tooling:** Isolate lint policy fixtures ([dcb3ca1a](https://github.com/thedannywahl/cssdoc/commit/dcb3ca1a))
- **json:** Cover structured deprecation links ([f5480be3](https://github.com/thedannywahl/cssdoc/commit/f5480be3))
- **config:** Cover migration project scopes ([4fc4abe7](https://github.com/thedannywahl/cssdoc/commit/4fc4abe7))
- Align integration fixtures with 1.0 behavior ([2078d4ba](https://github.com/thedannywahl/cssdoc/commit/2078d4ba))
- **language-server:** Allow for loaded lifecycle runs ([464d6c2f](https://github.com/thedannywahl/cssdoc/commit/464d6c2f))
- **language-server:** Await initial scope validation ([4ae0f72c](https://github.com/thedannywahl/cssdoc/commit/4ae0f72c))
- **docs:** Relocate script tests ([129c52f5](https://github.com/thedannywahl/cssdoc/commit/129c52f5))
- **docs:** Relocate VitePress tests ([9733261c](https://github.com/thedannywahl/cssdoc/commit/9733261c))
- **docs:** Relocate theme and plugin tests ([5fda21c3](https://github.com/thedannywahl/cssdoc/commit/5fda21c3))
- **docs:** Mirror source layout in test tree ([388c88cd](https://github.com/thedannywahl/cssdoc/commit/388c88cd))
- **docs:** Relocate historical migration fixtures ([7c4b465f](https://github.com/thedannywahl/cssdoc/commit/7c4b465f))
- **config:** Own historical migration acceptance ([13387b64](https://github.com/thedannywahl/cssdoc/commit/13387b64))
- **config:** Relocate historical schema compatibility ([1e2692bd](https://github.com/thedannywahl/cssdoc/commit/1e2692bd))
- **docs:** Verify versioned search in browser ([819b348d](https://github.com/thedannywahl/cssdoc/commit/819b348d))
- **eslint:** Lock the rule ID prefix for every catalog host rule ([62b7fd6f](https://github.com/thedannywahl/cssdoc/commit/62b7fd6f))
- **lint-core:** Make the url() value test exercise the value checks ([b31c9600](https://github.com/thedannywahl/cssdoc/commit/b31c9600))
- **core:** Use valid scoped inheritance references ([1447e1d5](https://github.com/thedannywahl/cssdoc/commit/1447e1d5))
- **plugins:** Index conformance fixture source ([24626d33](https://github.com/thedannywahl/cssdoc/commit/24626d33))
- Provide realistic editor change ranges ([9318105e](https://github.com/thedannywahl/cssdoc/commit/9318105e))
- Smoke every public package and binary ([8b46ad27](https://github.com/thedannywahl/cssdoc/commit/8b46ad27))
- Discover rscss conformance fixture ([f1e5ca3a](https://github.com/thedannywahl/cssdoc/commit/f1e5ca3a))
- **docs:** Validate imported snippets and catalog rule metadata ([c600db99](https://github.com/thedannywahl/cssdoc/commit/c600db99))
- **index:** Cover section ordering and headings ([2cc35368](https://github.com/thedannywahl/cssdoc/commit/2cc35368))
- **coverage:** Attribute workspace imports to source ([08c10168](https://github.com/thedannywahl/cssdoc/commit/08c10168))
- **docs:** Cover preview and highlighting defaults ([f1a83454](https://github.com/thedannywahl/cssdoc/commit/f1a83454))
- **tooling:** Verify package build entry points ([441a25f1](https://github.com/thedannywahl/cssdoc/commit/441a25f1))
- **index:** Cover custom parser source spans ([b927f21f](https://github.com/thedannywahl/cssdoc/commit/b927f21f))
- **providers:** Cover missing diagnostic source spans ([1c5cfe64](https://github.com/thedannywahl/cssdoc/commit/1c5cfe64))
- **release:** Exercise model version CLI ([4921c672](https://github.com/thedannywahl/cssdoc/commit/4921c672))
- **coverage:** Reject malformed package reports ([df034a76](https://github.com/thedannywahl/cssdoc/commit/df034a76))
- **docs:** Cover snapshot provenance integrity ([230944b3](https://github.com/thedannywahl/cssdoc/commit/230944b3))
- **docs:** Verify committed snapshot guard ([1d87a17c](https://github.com/thedannywahl/cssdoc/commit/1d87a17c))
- **docs:** Cover search module resolution ([a26077a8](https://github.com/thedannywahl/cssdoc/commit/a26077a8))
- **core:** Cover normalization cache bounds ([d3e792be](https://github.com/thedannywahl/cssdoc/commit/d3e792be))
- **core:** Cover custom property escapes ([fac8d447](https://github.com/thedannywahl/cssdoc/commit/fac8d447))
- **core:** Validate generated model schema inputs ([e46f5c4e](https://github.com/thedannywahl/cssdoc/commit/e46f5c4e))
- **tooling:** Validate file length policy inputs ([9cbc4434](https://github.com/thedannywahl/cssdoc/commit/9cbc4434))
- **html:** Cover absent and escaped text ([cb0c5a31](https://github.com/thedannywahl/cssdoc/commit/cb0c5a31))
- **docs:** Cover playground version defaults ([081950e7](https://github.com/thedannywahl/cssdoc/commit/081950e7))
- **docs:** Cover theme integration and editor variants ([d56977bf](https://github.com/thedannywahl/cssdoc/commit/d56977bf))
- **core:** Cover invalid selector headers ([e7c92c41](https://github.com/thedannywahl/cssdoc/commit/e7c92c41))
- **config:** Reject invalid configuration roots ([88740979](https://github.com/thedannywahl/cssdoc/commit/88740979))
- **markdown:** Render bare modifier annotations ([85e3093c](https://github.com/thedannywahl/cssdoc/commit/85e3093c))
- **docs:** Exercise search isolation checks ([7d40104f](https://github.com/thedannywahl/cssdoc/commit/7d40104f))
- **docs:** Cover build preparation entry point ([80680762](https://github.com/thedannywahl/cssdoc/commit/80680762))
- **docs:** Cover schema publication failures ([60a5b833](https://github.com/thedannywahl/cssdoc/commit/60a5b833))
- **config:** Cover property syntax migration ([dac3b6e0](https://github.com/thedannywahl/cssdoc/commit/dac3b6e0))
- **config:** Cover inherited migration review failures ([3d2cb732](https://github.com/thedannywahl/cssdoc/commit/3d2cb732))
- **config:** Cover JSONC migration edge cases ([0bd602f6](https://github.com/thedannywahl/cssdoc/commit/0bd602f6))
- **config:** Reject stale example migration mappings ([7676e46e](https://github.com/thedannywahl/cssdoc/commit/7676e46e))
- **config:** Deduplicate equivalent rule migrations ([c60db59b](https://github.com/thedannywahl/cssdoc/commit/c60db59b))
- **config:** Validate inherited migration configs ([4999c273](https://github.com/thedannywahl/cssdoc/commit/4999c273))
- **docs:** Reject invalid frozen sidebars ([608e6673](https://github.com/thedannywahl/cssdoc/commit/608e6673))
- **docs:** Cover snippet freezing edge cases ([95baf782](https://github.com/thedannywahl/cssdoc/commit/95baf782))
- **docs:** Check archived version routing ([14b973b9](https://github.com/thedannywahl/cssdoc/commit/14b973b9))
- **release:** Detect missing schema mirrors ([b0326a65](https://github.com/thedannywahl/cssdoc/commit/b0326a65))
- **core:** Cover scope-root edge cases ([8fc50c9b](https://github.com/thedannywahl/cssdoc/commit/8fc50c9b))
- **language-server:** Cover virtual document overrides ([9d64ea3d](https://github.com/thedannywahl/cssdoc/commit/9d64ea3d))
- **docs:** Cover preview navigation defaults ([cc026a6a](https://github.com/thedannywahl/cssdoc/commit/cc026a6a))
- **config:** Retain atomic write cleanup errors ([8e122095](https://github.com/thedannywahl/cssdoc/commit/8e122095))
- **config:** Reject unsafe migration path components ([f4e3e3bb](https://github.com/thedannywahl/cssdoc/commit/f4e3e3bb))
- **core:** Cover authored selector resolution ([84db5506](https://github.com/thedannywahl/cssdoc/commit/84db5506))
- **language-server:** Cover selector lookup boundaries ([37e67131](https://github.com/thedannywahl/cssdoc/commit/37e67131))
- **benchmarks:** Validate result conversion ([eb76c128](https://github.com/thedannywahl/cssdoc/commit/eb76c128))
- **core:** Cover part selector identities ([48e93e44](https://github.com/thedannywahl/cssdoc/commit/48e93e44))
- **webref:** Verify generated data drift ([49dcc2e6](https://github.com/thedannywahl/cssdoc/commit/49dcc2e6))
- **providers:** Cover hover syntax formatting ([fe3dcf27](https://github.com/thedannywahl/cssdoc/commit/fe3dcf27))
- **config:** Validate migration journal entries ([cf8bbb53](https://github.com/thedannywahl/cssdoc/commit/cf8bbb53))
- **release:** Verify schema sync and version drift ([46fa3056](https://github.com/thedannywahl/cssdoc/commit/46fa3056))
- **providers:** Validate repeated privacy metadata ([896b38d6](https://github.com/thedannywahl/cssdoc/commit/896b38d6))
- **markdown:** Cover variant view combinations ([553c38dc](https://github.com/thedannywahl/cssdoc/commit/553c38dc))
- **config:** Validate migration source mapping ([b16ecbf9](https://github.com/thedannywahl/cssdoc/commit/b16ecbf9))
- **core:** Reject missing grammar captures ([ffaf0446](https://github.com/thedannywahl/cssdoc/commit/ffaf0446))
- **config:** Cover modifier migration safety ([3fcb29d4](https://github.com/thedannywahl/cssdoc/commit/3fcb29d4))
- **language-server:** Cover fallback scope indexes ([94259d2a](https://github.com/thedannywahl/cssdoc/commit/94259d2a))
- **language-server:** Cover usage cursor lookup ([dc27a7a4](https://github.com/thedannywahl/cssdoc/commit/dc27a7a4))
- **language-server:** Check attribute usage filtering ([9bd74c00](https://github.com/thedannywahl/cssdoc/commit/9bd74c00))
- **language-server:** Cover definition lookup ([113a9e0a](https://github.com/thedannywahl/cssdoc/commit/113a9e0a))
- **core:** Limit query exponent normalization ([99c07098](https://github.com/thedannywahl/cssdoc/commit/99c07098))
- **core:** Cover inherited CSS surfaces ([741a7b2f](https://github.com/thedannywahl/cssdoc/commit/741a7b2f))
- **index:** Validate targeted modifier guidance ([9f404d91](https://github.com/thedannywahl/cssdoc/commit/9f404d91))
- **embedded:** Cover nested interpolation boundaries ([551635e2](https://github.com/thedannywahl/cssdoc/commit/551635e2))
- **providers:** Report ambiguous surface records ([4cd292be](https://github.com/thedannywahl/cssdoc/commit/4cd292be))
- **config:** Verify legacy effect targets ([237aaaaa](https://github.com/thedannywahl/cssdoc/commit/237aaaaa))
- **language-server:** Cover hover lookup boundaries ([0703d392](https://github.com/thedannywahl/cssdoc/commit/0703d392))
- **language-server:** Cover unmatched selector ownership ([0754214b](https://github.com/thedannywahl/cssdoc/commit/0754214b))
- **tooling:** Reject failed runtime workload CLI ([004a18d1](https://github.com/thedannywahl/cssdoc/commit/004a18d1))
- **eslint:** Reject malformed rule contexts ([cdf16f76](https://github.com/thedannywahl/cssdoc/commit/cdf16f76))
- **eslint:** Handle unlocated property diagnostics ([b9ea1bf4](https://github.com/thedannywahl/cssdoc/commit/b9ea1bf4))
- **rules:** Handle missing documentation fixtures ([f0ad6020](https://github.com/thedannywahl/cssdoc/commit/f0ad6020))
- **config:** Validate migration runner state ([aa94fbed](https://github.com/thedannywahl/cssdoc/commit/aa94fbed))
- **config:** Cover source migration review cases ([b2291823](https://github.com/thedannywahl/cssdoc/commit/b2291823))
- **config:** Cover stale membership migration sources ([101f9cd1](https://github.com/thedannywahl/cssdoc/commit/101f9cd1))
- **core:** Cover record and property name boundaries ([e005d614](https://github.com/thedannywahl/cssdoc/commit/e005d614))
- **embedded:** Cover escaped JavaScript delimiters ([ec9795cb](https://github.com/thedannywahl/cssdoc/commit/ec9795cb))
- **index:** Cover missing source build metadata ([788e98d8](https://github.com/thedannywahl/cssdoc/commit/788e98d8))
- **part:** Add check for ambiguous parts when optional selector metadata is omitted ([b1ad6366](https://github.com/thedannywahl/cssdoc/commit/b1ad6366))
- **providers:** Cover part metadata fallbacks ([04d39596](https://github.com/thedannywahl/cssdoc/commit/04d39596))
- **providers:** Cover modifier guidance resolution ([90283fb3](https://github.com/thedannywahl/cssdoc/commit/90283fb3))
- **docs:** Reject unsafe release snapshot inputs ([23d3a08b](https://github.com/thedannywahl/cssdoc/commit/23d3a08b))
- **providers:** Cover surface resolution fallbacks ([cac9e43e](https://github.com/thedannywahl/cssdoc/commit/cac9e43e))
- **providers:** Cover empty token subjects ([5c3e80b4](https://github.com/thedannywahl/cssdoc/commit/5c3e80b4))
- **language-server:** Handle unknown diagnostic rules ([08931f1d](https://github.com/thedannywahl/cssdoc/commit/08931f1d))
- **core:** Reject selector parser fallback errors ([125e333e](https://github.com/thedannywahl/cssdoc/commit/125e333e))
- **core:** Cover model schema CLI failures ([757132f1](https://github.com/thedannywahl/cssdoc/commit/757132f1))
- **core:** Avoid shadowing schema helper ([0d98c313](https://github.com/thedannywahl/cssdoc/commit/0d98c313))
- **index:** Cover unnamed member keys ([16f8a3e5](https://github.com/thedannywahl/cssdoc/commit/16f8a3e5))
- **docs:** Cover snapshot CLI defaults ([f6006612](https://github.com/thedannywahl/cssdoc/commit/f6006612))
- **tooling:** Cover hidden peer metadata resolution ([d6ac2413](https://github.com/thedannywahl/cssdoc/commit/d6ac2413))
- **docs:** Isolate published preview state ([9e0e2463](https://github.com/thedannywahl/cssdoc/commit/9e0e2463))

### 🎨 Styles

- **config:** Apply lint spacing ([3598473b](https://github.com/thedannywahl/cssdoc/commit/3598473b))
- **core:** Use consistent selector walker returns ([613c22b7](https://github.com/thedannywahl/cssdoc/commit/613c22b7))
- **language-server:** Order test imports ([88a671ee](https://github.com/thedannywahl/cssdoc/commit/88a671ee))

### 🤖 CI

- **docs:** Guard current snapshot commits ([1d03d52b](https://github.com/thedannywahl/cssdoc/commit/1d03d52b))
- Test configuration and migration on Windows ([79904d16](https://github.com/thedannywahl/cssdoc/commit/79904d16))
- Bound jobs and configure dependency updates ([2271763b](https://github.com/thedannywahl/cssdoc/commit/2271763b))
- Pin actions and scope release permissions ([95806b0e](https://github.com/thedannywahl/cssdoc/commit/95806b0e))

#### ⚠️ Breaking Changes

- **spec:** ⚠️  Remove inline label tag ([8919784a](https://github.com/thedannywahl/cssdoc/commit/8919784a))
- **core:** ⚠️  Remove legacy example label parsing ([407554fd](https://github.com/thedannywahl/cssdoc/commit/407554fd))
- **core:** ⚠️  Add documentation inheritance ([84574475](https://github.com/thedannywahl/cssdoc/commit/84574475))
- **core:** ⚠️  Remove demo integration from 1.0 ([626e0856](https://github.com/thedannywahl/cssdoc/commit/626e0856))
- **core:** ⚠️  Store example privacy and provenance on items ([619cda80](https://github.com/thedannywahl/cssdoc/commit/619cda80))
- **core:** ⚠️  Preserve inherited prose privacy and origins ([2bb81d44](https://github.com/thedannywahl/cssdoc/commit/2bb81d44))
- **eslint:** ⚠️  Preserve configured diagnostic severities ([c7cb8c91](https://github.com/thedannywahl/cssdoc/commit/c7cb8c91))
- **language-server:** ⚠️  Use configured project sources ([37f3e477](https://github.com/thedannywahl/cssdoc/commit/37f3e477))
- **emitters:** ⚠️  Require identified single-source builds ([334fae8d](https://github.com/thedannywahl/cssdoc/commit/334fae8d))
- **spec:** ⚠️  Remove legacy category synonym ([617da4fa](https://github.com/thedannywahl/cssdoc/commit/617da4fa))
- **spec:** ⚠️  Remove legacy noextend synonym ([f77b0f4b](https://github.com/thedannywahl/cssdoc/commit/f77b0f4b))
- **spec:** ⚠️  Remove legacy media and keyframes synonyms ([4a737800](https://github.com/thedannywahl/cssdoc/commit/4a737800))
- **spec:** ⚠️  Make property the canonical documentation tag ([cedfe2ce](https://github.com/thedannywahl/cssdoc/commit/cedfe2ce))
- **spec:** ⚠️  Remove legacy tokens synonym ([cb0f1f40](https://github.com/thedannywahl/cssdoc/commit/cb0f1f40))
- **spec:** ⚠️  Remove legacy visibility tag ([5c370700](https://github.com/thedannywahl/cssdoc/commit/5c370700))
- **spec:** ⚠️  Remove legacy defaultValue tag ([4735457c](https://github.com/thedannywahl/cssdoc/commit/4735457c))
- **spec:** ⚠️  Remove legacy privateRemarks tag ([5473c855](https://github.com/thedannywahl/cssdoc/commit/5473c855))
- **spec:** ⚠️  Remove legacy accessibility tag alias ([1a89d017](https://github.com/thedannywahl/cssdoc/commit/1a89d017))
- **spec:** ⚠️  Replace accessibility blocks with remarks ([9d06fc9e](https://github.com/thedannywahl/cssdoc/commit/9d06fc9e))
- **spec:** ⚠️  Replace compatibility blocks with remarks ([eda082f6](https://github.com/thedannywahl/cssdoc/commit/eda082f6))
- **spec:** ⚠️  Replace usage blocks with remarks ([169d2b4f](https://github.com/thedannywahl/cssdoc/commit/169d2b4f))
- **spec:** ⚠️  Replace see blocks with remarks ([43fcc0ef](https://github.com/thedannywahl/cssdoc/commit/43fcc0ef))
- **spec:** ⚠️  Replace todo blocks with remarks ([5d4b6cd6](https://github.com/thedannywahl/cssdoc/commit/5d4b6cd6))
- **spec:** ⚠️  Restrict modifier metadata to headers ([4c35e6ed](https://github.com/thedannywahl/cssdoc/commit/4c35e6ed))
- **core:** ⚠️  Require example prose dividers ([fc0399a7](https://github.com/thedannywahl/cssdoc/commit/fc0399a7))
- **spec:** ⚠️  Remove legacy annotation legends ([4c32c0bc](https://github.com/thedannywahl/cssdoc/commit/4c32c0bc))
- ⚠️  Remove legacy summary tags ([ee919f73](https://github.com/thedannywahl/cssdoc/commit/ee919f73))
- **rules:** ⚠️  Remove alias-requires-canonical ([fa48fb61](https://github.com/thedannywahl/cssdoc/commit/fa48fb61))
- **eslint:** ⚠️  Use configured project for class usage ([96f84478](https://github.com/thedannywahl/cssdoc/commit/96f84478))
- **regex:** ⚠️  Replace ArkRegex with native declarations ([cceb058c](https://github.com/thedannywahl/cssdoc/commit/cceb058c))

### ❤️ Contributors

- Danny Wahl <dwahl@instructure.com>

## v1.0.0-beta.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.20.1...v1.0.0-beta.1)

### 🚀 Enhancements

- **release:** Add Zed extension packaging and registry update workflow ([97edb216](https://github.com/thedannywahl/cssdoc/commit/97edb216))
- **core:** Preserve comment framing offsets ([805a4c54](https://github.com/thedannywahl/cssdoc/commit/805a4c54))
- **core:** Map block text to comment source ([bf5b29ef](https://github.com/thedannywahl/cssdoc/commit/bf5b29ef))
- Enhance documentation parsing and structure handling ([cf66df99](https://github.com/thedannywahl/cssdoc/commit/cf66df99))
- Enhance handling of line endings and whitespace in comment parsing ([4f3d529b](https://github.com/thedannywahl/cssdoc/commit/4f3d529b))
- Add support for carriage return and line feed characters in regex patterns and parsing ([f17f0bc3](https://github.com/thedannywahl/cssdoc/commit/f17f0bc3))
- Enhance list prefix handling to allow empty items and improve container parsing ([3e013eec](https://github.com/thedannywahl/cssdoc/commit/3e013eec))
- Preserve example privacy in public output ([4ecedf38](https://github.com/thedannywahl/cssdoc/commit/4ecedf38))
- Render standalone HTML prose safely ([76c5323e](https://github.com/thedannywahl/cssdoc/commit/76c5323e))
- Preserve source-mapped prose modes ([ac0ba2f8](https://github.com/thedannywahl/cssdoc/commit/ac0ba2f8))
- Respect prose modes in HTML remarks and examples ([17b8d2d6](https://github.com/thedannywahl/cssdoc/commit/17b8d2d6))
- Sanitize Markdown prose destinations ([8c72f6ae](https://github.com/thedannywahl/cssdoc/commit/8c72f6ae))
- Share block highlighting with language server ([77c6d397](https://github.com/thedannywahl/cssdoc/commit/77c6d397))
- Share scanner boundaries with CodeMirror ([92e0b033](https://github.com/thedannywahl/cssdoc/commit/92e0b033))
- Suppress TextMate tags in fenced code ([dd5efde0](https://github.com/thedannywahl/cssdoc/commit/dd5efde0))
- Associate effective usage and remarks prose ([1a5a08bd](https://github.com/thedannywahl/cssdoc/commit/1a5a08bd))
- Respect plain prose modes in hover cards ([32550b51](https://github.com/thedannywahl/cssdoc/commit/32550b51))
- Share inline highlighting across editor hosts ([ae6f7e5d](https://github.com/thedannywahl/cssdoc/commit/ae6f7e5d))
- Parse inline link labels and external urls ([5502afc4](https://github.com/thedannywahl/cssdoc/commit/5502afc4))
- Parse structured cssdoc references ([41ba7735](https://github.com/thedannywahl/cssdoc/commit/41ba7735))
- Resolve record references without dropping duplicates ([ce5c3a26](https://github.com/thedannywahl/cssdoc/commit/ce5c3a26))
- Recognize private record metadata ([aeb60118](https://github.com/thedannywahl/cssdoc/commit/aeb60118))
- Share header highlighting with editor hosts ([58ac1212](https://github.com/thedannywahl/cssdoc/commit/58ac1212))
- Resolve named members in complete reference scopes ([551ad951](https://github.com/thedannywahl/cssdoc/commit/551ad951))
- Share Markdown highlighting across editor hosts ([86e906a8](https://github.com/thedannywahl/cssdoc/commit/86e906a8))
- Project private inline links as literal fragments ([7b6ca948](https://github.com/thedannywahl/cssdoc/commit/7b6ca948))
- Share directive and structure highlighting ([fdeb8b2b](https://github.com/thedannywahl/cssdoc/commit/fdeb8b2b))
- Retain named member occurrence provenance ([acd7d349](https://github.com/thedannywahl/cssdoc/commit/acd7d349))
- Resolve occurrence-backed selector members ([16326186](https://github.com/thedannywahl/cssdoc/commit/16326186))
- Resolve source-backed scope members ([80f17846](https://github.com/thedannywahl/cssdoc/commit/80f17846))
- Resolve private links in reference context ([d270d481](https://github.com/thedannywahl/cssdoc/commit/d270d481))
- Resolve source-backed media members ([1cc06610](https://github.com/thedannywahl/cssdoc/commit/1cc06610))
- Resolve source-backed container members ([93db83ab](https://github.com/thedannywahl/cssdoc/commit/93db83ab))
- Resolve source-backed supports members ([d0303f0d](https://github.com/thedannywahl/cssdoc/commit/d0303f0d))
- Resolve supports selector conditions ([75821f81](https://github.com/thedannywahl/cssdoc/commit/75821f81))
- Resolve exact container style queries ([eaf4f738](https://github.com/thedannywahl/cssdoc/commit/eaf4f738))
- Resolve nested query conditions ([29aeda06](https://github.com/thedannywahl/cssdoc/commit/29aeda06))
- Project private links in JSON output ([9412c8ee](https://github.com/thedannywahl/cssdoc/commit/9412c8ee))
- Complete public projection across emitters ([5f734887](https://github.com/thedannywahl/cssdoc/commit/5f734887))
- **lint:** Enforce JSON syntax and safe interchange values ([b62f1696](https://github.com/thedannywahl/cssdoc/commit/b62f1696))
- **docs:** Evaluate and integrate Markdown lint gates ([be06fa37](https://github.com/thedannywahl/cssdoc/commit/be06fa37))
- **docs:** Enable verified supplemental Markdown checks ([5f8674e8](https://github.com/thedannywahl/cssdoc/commit/5f8674e8))
- **regex:** Generate native capture contracts and check identifier fragments ([29f9a61d](https://github.com/thedannywahl/cssdoc/commit/29f9a61d))
- **regex:** Generate local capture contracts and consolidate shared patterns ([c225f06c](https://github.com/thedannywahl/cssdoc/commit/c225f06c))
- **fallow:** Add PR and opt-in staged audits ([9403eebe](https://github.com/thedannywahl/cssdoc/commit/9403eebe))
- **fallow:** Add scoped advisory analysis pilots ([6d940ddf](https://github.com/thedannywahl/cssdoc/commit/6d940ddf))
- Add benchmark and coverage scripts ([d10e1c9a](https://github.com/thedannywahl/cssdoc/commit/d10e1c9a))
- Enhance public example handling and prose projection ([3f999171](https://github.com/thedannywahl/cssdoc/commit/3f999171))
- **bench:** Improve local benchmark measurements ([1029c388](https://github.com/thedannywahl/cssdoc/commit/1029c388))
- **tests:** Add temporary directory creation for lint fixture tests ([d8ec7faa](https://github.com/thedannywahl/cssdoc/commit/d8ec7faa))
- **core:** Support record header summaries ([bf3131be](https://github.com/thedannywahl/cssdoc/commit/bf3131be))
- **config:** Support inherited override resets ([497082d8](https://github.com/thedannywahl/cssdoc/commit/497082d8))
- **config:** Support rule severity resets ([67446145](https://github.com/thedannywahl/cssdoc/commit/67446145))
- **benchmarks:** Add Docker support with benchmark scripts and configuration ([454724bb](https://github.com/thedannywahl/cssdoc/commit/454724bb))
- **config:** Support rule option resets ([33532d4e](https://github.com/thedannywahl/cssdoc/commit/33532d4e))
- **benchmarks:** Enhance Docker support and refine coverage checks ([d9f750a1](https://github.com/thedannywahl/cssdoc/commit/d9f750a1))
- **config:** Support naming convention resets ([a3a3d634](https://github.com/thedannywahl/cssdoc/commit/a3a3d634))
- **config:** Support render option resets ([e6f27c5b](https://github.com/thedannywahl/cssdoc/commit/e6f27c5b))
- **gitignore:** Add fallow and pnpm-store to ignored files ([129f8573](https://github.com/thedannywahl/cssdoc/commit/129f8573))
- **config:** Support parser setting resets ([b43dc974](https://github.com/thedannywahl/cssdoc/commit/b43dc974))
- **config:** Allow clearing structure ignore patterns ([5572a6e8](https://github.com/thedannywahl/cssdoc/commit/5572a6e8))
- **gitignore:** Add pattern to ignore docs with double dashes ([0ba9c84f](https://github.com/thedannywahl/cssdoc/commit/0ba9c84f))
- **coverage:** Add diff coverage checks and update CI configuration ([cad5e4fa](https://github.com/thedannywahl/cssdoc/commit/cad5e4fa))
- **config:** Reset standard tag vocabulary ([189a16c7](https://github.com/thedannywahl/cssdoc/commit/189a16c7))
- **config:** Support tag enablement resets ([e72b2d03](https://github.com/thedannywahl/cssdoc/commit/e72b2d03))
- **config:** Support configurable release stages ([1ccfa787](https://github.com/thedannywahl/cssdoc/commit/1ccfa787))
- **config:** Require versioned configuration files ([f48d6bf0](https://github.com/thedannywahl/cssdoc/commit/f48d6bf0))
- **config:** Support explicit unfiltered example filters ([366604be](https://github.com/thedannywahl/cssdoc/commit/366604be))
- **config:** Add legacy config migration analyzer ([b6a8a706](https://github.com/thedannywahl/cssdoc/commit/b6a8a706))
- **core:** Add planned 1.0 authoring rule catalog entries ([1245e4ee](https://github.com/thedannywahl/cssdoc/commit/1245e4ee))
- **config:** Validate migration reports ([36236317](https://github.com/thedannywahl/cssdoc/commit/36236317))
- **config:** Preserve migration state on reruns ([2cfc1baf](https://github.com/thedannywahl/cssdoc/commit/2cfc1baf))
- **config:** Configure remark-kind policies ([85b70e4f](https://github.com/thedannywahl/cssdoc/commit/85b70e4f))
- **config:** Add 1.0 rule policy options ([94f7cb16](https://github.com/thedannywahl/cssdoc/commit/94f7cb16))
- **providers:** Report unsupported doc tags ([69e2346e](https://github.com/thedannywahl/cssdoc/commit/69e2346e))
- **core:** Remove legacy double-hyphen divider ([dd42f547](https://github.com/thedannywahl/cssdoc/commit/dd42f547))
- **providers:** Enforce tag order and since formats ([dde51058](https://github.com/thedannywahl/cssdoc/commit/dde51058))
- **core:** Normalize documented property names ([dfac8213](https://github.com/thedannywahl/cssdoc/commit/dfac8213))
- **core:** Validate 1.0 tag headers ([b1be9f77](https://github.com/thedannywahl/cssdoc/commit/b1be9f77))
- **config:** Add journaled migration runner ([a0896591](https://github.com/thedannywahl/cssdoc/commit/a0896591))
- **cli:** Expose config migration command ([6c93a6e0](https://github.com/thedannywahl/cssdoc/commit/6c93a6e0))
- **config:** Record migration issue resolutions ([0377ec17](https://github.com/thedannywahl/cssdoc/commit/0377ec17))
- **providers:** Diagnose unknown inline tags ([73526a31](https://github.com/thedannywahl/cssdoc/commit/73526a31))
- **config:** Add membership resolution policies ([7c0aa4cf](https://github.com/thedannywahl/cssdoc/commit/7c0aa4cf))
- **config:** Add render destinations ([b3976027](https://github.com/thedannywahl/cssdoc/commit/b3976027))
- **config:** Add inheritance policies ([6012c553](https://github.com/thedannywahl/cssdoc/commit/6012c553))
- **config:** Migrate restriction rule settings ([43eb2e5c](https://github.com/thedannywahl/cssdoc/commit/43eb2e5c))
- **config:** Support scoped custom inline metadata ([bc0fa8b8](https://github.com/thedannywahl/cssdoc/commit/bc0fa8b8))
- **config:** Support tag-scoped rule severities ([958f213b](https://github.com/thedannywahl/cssdoc/commit/958f213b))
- **rules:** Unify scoped authoring diagnostics ([e1f85a4c](https://github.com/thedannywahl/cssdoc/commit/e1f85a4c))
- **rules:** Unify surface lookup diagnostics ([67746702](https://github.com/thedannywahl/cssdoc/commit/67746702))
- **config:** Report ambiguous alias rule migrations ([8adaeb67](https://github.com/thedannywahl/cssdoc/commit/8adaeb67))
- **rules:** Diagnose unsafe Markdown prose links ([34f5001d](https://github.com/thedannywahl/cssdoc/commit/34f5001d))
- **rules:** Report ambiguous record relationships ([15d3d320](https://github.com/thedannywahl/cssdoc/commit/15d3d320))
- **rules:** Unify structure reference diagnostics ([54efdabe](https://github.com/thedannywahl/cssdoc/commit/54efdabe))
- **rules:** Split membership relationship diagnostics ([a3a9b828](https://github.com/thedannywahl/cssdoc/commit/a3a9b828))
- **rules:** Enforce optional record deprecation targets ([88953dcd](https://github.com/thedannywahl/cssdoc/commit/88953dcd))
- **rules:** Report unclosed prose fences ([88fad249](https://github.com/thedannywahl/cssdoc/commit/88fad249))
- **rules:** Flag Markdown syntax in plain prose ([09739c48](https://github.com/thedannywahl/cssdoc/commit/09739c48))
- **rules:** Detect conflicting token descriptions ([e9aca980](https://github.com/thedannywahl/cssdoc/commit/e9aca980))
- **rules:** Report ambiguous condition surfaces ([acf72c59](https://github.com/thedannywahl/cssdoc/commit/acf72c59))
- **rules:** Flag public refs to private annotations ([d24db518](https://github.com/thedannywahl/cssdoc/commit/d24db518))
- **rules:** Detect conflicting annotation definitions ([7cf1ef4f](https://github.com/thedannywahl/cssdoc/commit/7cf1ef4f))
- **rules:** Detect property descriptor conflicts ([5fdaeaa1](https://github.com/thedannywahl/cssdoc/commit/5fdaeaa1))
- **providers:** Validate targeted modifier guidance ([a7a2ec66](https://github.com/thedannywahl/cssdoc/commit/a7a2ec66))
- **tooling:** Register for metadata in tag grammars ([1534ca1b](https://github.com/thedannywahl/cssdoc/commit/1534ca1b))
- **providers:** Detect missing CSS shadow parts ([592498f7](https://github.com/thedannywahl/cssdoc/commit/592498f7))
- **providers:** Validate documented pseudo-elements ([55ad315e](https://github.com/thedannywahl/cssdoc/commit/55ad315e))
- **core:** Add singular @token grammar ([2b0aff7c](https://github.com/thedannywahl/cssdoc/commit/2b0aff7c))
- **providers:** Validate pseudo-element surfaces ([f653c55b](https://github.com/thedannywahl/cssdoc/commit/f653c55b))
- **providers:** Validate AST-derived at-rule surfaces ([5420d162](https://github.com/thedannywahl/cssdoc/commit/5420d162))
- **core:** Expose CSS scope occurrences ([de0103d2](https://github.com/thedannywahl/cssdoc/commit/de0103d2))
- **core:** Add authored CSS scope tags ([688edd97](https://github.com/thedannywahl/cssdoc/commit/688edd97))
- **emitters:** Render targeted modifier guidance ([21bad692](https://github.com/thedannywahl/cssdoc/commit/21bad692))
- **markdown:** Render remark kinds as selectable sections ([cd26765a](https://github.com/thedannywahl/cssdoc/commit/cd26765a))
- **core:** Version published JSON model snapshots ([01089ff7](https://github.com/thedannywahl/cssdoc/commit/01089ff7))
- Migrate CSS suppression rule IDs safely ([0f90e472](https://github.com/thedannywahl/cssdoc/commit/0f90e472))
- Add journaled CSS directive migration ([11a4e920](https://github.com/thedannywahl/cssdoc/commit/11a4e920))
- Migrate static host lint configs ([57f0e349](https://github.com/thedannywahl/cssdoc/commit/57f0e349))
- Report undocumented CSS states ([60767b31](https://github.com/thedannywahl/cssdoc/commit/60767b31))
- Validate authored CSS state subjects ([4151d52a](https://github.com/thedannywahl/cssdoc/commit/4151d52a))
- Report undocumented registered properties ([05e29c3b](https://github.com/thedannywahl/cssdoc/commit/05e29c3b))
- Migrate legacy prose tags safely ([be1757f4](https://github.com/thedannywahl/cssdoc/commit/be1757f4))
- Migrate legacy example labels ([2f14bbd5](https://github.com/thedannywahl/cssdoc/commit/2f14bbd5))
- Migrate legacy record visibility ([43607426](https://github.com/thedannywahl/cssdoc/commit/43607426))
- Migrate legacy record summaries ([c4183130](https://github.com/thedannywahl/cssdoc/commit/c4183130))
- Migrate legacy member lists ([f3a255f9](https://github.com/thedannywahl/cssdoc/commit/f3a255f9))
- Standardize membership restriction syntax ([bdf6f330](https://github.com/thedannywahl/cssdoc/commit/bdf6f330))
- Remove legacy @members tag ([d7f5f788](https://github.com/thedannywahl/cssdoc/commit/d7f5f788))
- Reject legacy membership restriction syntax ([e2125f4d](https://github.com/thedannywahl/cssdoc/commit/e2125f4d))
- Standardize nested structure restriction syntax ([788084e5](https://github.com/thedannywahl/cssdoc/commit/788084e5))
- **spec:** ⚠️  Remove inline label tag ([8919784a](https://github.com/thedannywahl/cssdoc/commit/8919784a))
- **core:** ⚠️  Remove legacy example label parsing ([407554fd](https://github.com/thedannywahl/cssdoc/commit/407554fd))
- **core:** ⚠️  Add documentation inheritance ([84574475](https://github.com/thedannywahl/cssdoc/commit/84574475))
- Complete Phase 4 resolution policies ([a1f13541](https://github.com/thedannywahl/cssdoc/commit/a1f13541))
- **core:** ⚠️  Remove demo integration from 1.0 ([626e0856](https://github.com/thedannywahl/cssdoc/commit/626e0856))
- **docs:** Add version switcher to header ([ed92d604](https://github.com/thedannywahl/cssdoc/commit/ed92d604))
- **docs:** Adopt native versioned layouts ([f4750095](https://github.com/thedannywahl/cssdoc/commit/f4750095))
- **docs:** Move VersionBanner to layout-bottom and enhance styling ([1b7b6108](https://github.com/thedannywahl/cssdoc/commit/1b7b6108))
- Add version archive layouts and update versioning logic ([82d7a398](https://github.com/thedannywahl/cssdoc/commit/82d7a398))
- Add cssdoc schema and update references ([6c734077](https://github.com/thedannywahl/cssdoc/commit/6c734077))
- **docs:** Add styling for current home version banner ([8fb52811](https://github.com/thedannywahl/cssdoc/commit/8fb52811))
- Update pnpm workspace and add new skills configuration ([7097e755](https://github.com/thedannywahl/cssdoc/commit/7097e755))
- **tooling:** Smoke-test installed consumer packages ([a005ca76](https://github.com/thedannywahl/cssdoc/commit/a005ca76))
- **release:** Model stable and prerelease documentation transitions ([59b5d7b9](https://github.com/thedannywahl/cssdoc/commit/59b5d7b9))
- **release:** Automate versioned docs and prerelease publication ([48f7eff1](https://github.com/thedannywahl/cssdoc/commit/48f7eff1))
- **core:** Retain authored element declarations ([3d88ebbb](https://github.com/thedannywahl/cssdoc/commit/3d88ebbb))
- **core:** Match selector subjects against CSS ASTs ([f13a6a04](https://github.com/thedannywahl/cssdoc/commit/f13a6a04))
- **core:** Support named selector documentation ([b132ea57](https://github.com/thedannywahl/cssdoc/commit/b132ea57))
- **core:** Parse effect reference headers ([7f301bf8](https://github.com/thedannywahl/cssdoc/commit/7f301bf8))
- **core:** Support block effects ([6c3729bb](https://github.com/thedannywahl/cssdoc/commit/6c3729bb))
- **release:** Persist VS Code preview allocations ([dcc64d17](https://github.com/thedannywahl/cssdoc/commit/dcc64d17))
- **release:** Package VS Code previews ([b559e621](https://github.com/thedannywahl/cssdoc/commit/b559e621))
- **release:** Synchronize npm preview tags ([84f97463](https://github.com/thedannywahl/cssdoc/commit/84f97463))
- **cli:** Record migration review resolutions ([3bb8c059](https://github.com/thedannywahl/cssdoc/commit/3bb8c059))
- **config:** Add project source discovery ([f5d16bb0](https://github.com/thedannywahl/cssdoc/commit/f5d16bb0))
- **core:** Defer inheritance for project resolution ([c296733e](https://github.com/thedannywahl/cssdoc/commit/c296733e))
- **config:** Validate provider identities ([1ff46b93](https://github.com/thedannywahl/cssdoc/commit/1ff46b93))
- **config:** Retain named provider scopes ([edb65a67](https://github.com/thedannywahl/cssdoc/commit/edb65a67))
- **config:** Index project sources independently ([ce53292a](https://github.com/thedannywahl/cssdoc/commit/ce53292a))
- **config:** Expose scoped project provider lookups ([1fc0619b](https://github.com/thedannywahl/cssdoc/commit/1fc0619b))
- **lint-core:** Accept inheritance reference scopes ([d747810d](https://github.com/thedannywahl/cssdoc/commit/d747810d))
- **html:** Render GitHub-flavored Markdown ([e9c1be93](https://github.com/thedannywahl/cssdoc/commit/e9c1be93))
- **index:** Resolve project inheritance graphs ([f9035d46](https://github.com/thedannywahl/cssdoc/commit/f9035d46))
- **config:** Support per-file lint policies ([fd31f22d](https://github.com/thedannywahl/cssdoc/commit/fd31f22d))
- **config:** Migrate structure ignore to rule options ([4e4c3188](https://github.com/thedannywahl/cssdoc/commit/4e4c3188))
- **lint:** Add tag-scoped directives ([3a765339](https://github.com/thedannywahl/cssdoc/commit/3a765339))
- **editor:** Highlight scoped directive tags ([fc041783](https://github.com/thedannywahl/cssdoc/commit/fc041783))
- **editor:** Complete directive tag scopes ([ba150d1d](https://github.com/thedannywahl/cssdoc/commit/ba150d1d))
- **lint:** Expand scoped directive applicability ([8f7d8d88](https://github.com/thedannywahl/cssdoc/commit/8f7d8d88))
- **core:** ⚠️  Store example privacy and provenance on items ([619cda80](https://github.com/thedannywahl/cssdoc/commit/619cda80))
- **core:** ⚠️  Preserve inherited prose privacy and origins ([2bb81d44](https://github.com/thedannywahl/cssdoc/commit/2bb81d44))
- **eslint:** ⚠️  Preserve configured diagnostic severities ([c7cb8c91](https://github.com/thedannywahl/cssdoc/commit/c7cb8c91))
- **config:** Migrate 0.18 and 0.19 source aliases ([db4a6286](https://github.com/thedannywahl/cssdoc/commit/db4a6286))
- **docs:** Add archived 0.19 documentation ([2b37e7a2](https://github.com/thedannywahl/cssdoc/commit/2b37e7a2))
- **index:** Resolve prose links with source context ([d3a1eb28](https://github.com/thedannywahl/cssdoc/commit/d3a1eb28))
- **index:** Merge resolved workspace inheritance ([ba81c188](https://github.com/thedannywahl/cssdoc/commit/ba81c188))
- **index:** Retain provider inheritance provenance ([d18f3db5](https://github.com/thedannywahl/cssdoc/commit/d18f3db5))
- **core:** Define structured prose link model ([45f4d5d5](https://github.com/thedannywahl/cssdoc/commit/45f4d5d5))
- **index:** Resolve links on authored prose ([3f4ad8e9](https://github.com/thedannywahl/cssdoc/commit/3f4ad8e9))
- **config:** Resolve project authoring models ([8007f8d2](https://github.com/thedannywahl/cssdoc/commit/8007f8d2))
- **core:** Record inheritance resolution status ([0676f2dc](https://github.com/thedannywahl/cssdoc/commit/0676f2dc))
- **index:** Project structured links safely ([cbf8452b](https://github.com/thedannywahl/cssdoc/commit/cbf8452b))
- **index:** Retain public structured prose links ([7abcb3cd](https://github.com/thedannywahl/cssdoc/commit/7abcb3cd))
- **config:** Cache project source parsing ([dd67c345](https://github.com/thedannywahl/cssdoc/commit/dd67c345))
- **cli:** Lint against configured project sources ([3a3d1b55](https://github.com/thedannywahl/cssdoc/commit/3a3d1b55))
- **config:** Resolve projects with live source overrides ([8dbda2c0](https://github.com/thedannywahl/cssdoc/commit/8dbda2c0))
- **lint:** Share project scope across linter hosts ([3826e5d0](https://github.com/thedannywahl/cssdoc/commit/3826e5d0))
- **index:** Retain links in default public snapshots ([0c5538ac](https://github.com/thedannywahl/cssdoc/commit/0c5538ac))
- **index:** Retain resolved link source identity ([f1084464](https://github.com/thedannywahl/cssdoc/commit/f1084464))
- **emitters:** Build from resolved project models ([9f4b218f](https://github.com/thedannywahl/cssdoc/commit/9f4b218f))
- **typedoc:** Forward resolved project builds ([be099a84](https://github.com/thedannywahl/cssdoc/commit/be099a84))
- **typedoc:** Load sources from the cssdoc project ([d7af8a88](https://github.com/thedannywahl/cssdoc/commit/d7af8a88))
- **emitters:** Accept projects in JSON and llms output ([c901349e](https://github.com/thedannywahl/cssdoc/commit/c901349e))
- **generators:** Consume resolved project models ([62a463da](https://github.com/thedannywahl/cssdoc/commit/62a463da))
- **language-server:** Lint with live project scopes ([4068a03b](https://github.com/thedannywahl/cssdoc/commit/4068a03b))
- **language-server:** Index configured project sources ([5ea67ddf](https://github.com/thedannywahl/cssdoc/commit/5ea67ddf))
- **language-server:** ⚠️  Use configured project sources ([37f3e477](https://github.com/thedannywahl/cssdoc/commit/37f3e477))
- **emitters:** ⚠️  Require identified single-source builds ([334fae8d](https://github.com/thedannywahl/cssdoc/commit/334fae8d))
- **config:** Retain provider page prefixes in project scopes ([db4f0f24](https://github.com/thedannywahl/cssdoc/commit/db4f0f24))
- **config:** Migrate legacy tag synonyms ([7ff21da3](https://github.com/thedannywahl/cssdoc/commit/7ff21da3))
- **config:** Migrate tag-scoped synonym settings ([75407343](https://github.com/thedannywahl/cssdoc/commit/75407343))
- **spec:** ⚠️  Remove legacy category synonym ([617da4fa](https://github.com/thedannywahl/cssdoc/commit/617da4fa))
- **spec:** ⚠️  Remove legacy noextend synonym ([f77b0f4b](https://github.com/thedannywahl/cssdoc/commit/f77b0f4b))
- **spec:** ⚠️  Remove legacy media and keyframes synonyms ([4a737800](https://github.com/thedannywahl/cssdoc/commit/4a737800))
- **spec:** ⚠️  Make property the canonical documentation tag ([cedfe2ce](https://github.com/thedannywahl/cssdoc/commit/cedfe2ce))
- **config:** Migrate legacy tokens synonym ([d780f4d8](https://github.com/thedannywahl/cssdoc/commit/d780f4d8))
- **spec:** ⚠️  Remove legacy tokens synonym ([cb0f1f40](https://github.com/thedannywahl/cssdoc/commit/cb0f1f40))
- **spec:** ⚠️  Remove legacy visibility tag ([5c370700](https://github.com/thedannywahl/cssdoc/commit/5c370700))
- **spec:** ⚠️  Remove legacy defaultValue tag ([4735457c](https://github.com/thedannywahl/cssdoc/commit/4735457c))
- **spec:** ⚠️  Remove legacy privateRemarks tag ([5473c855](https://github.com/thedannywahl/cssdoc/commit/5473c855))
- **index:** Derive safe structured reference destinations ([71fd1d68](https://github.com/thedannywahl/cssdoc/commit/71fd1d68))
- **markdown:** Render projected prose references ([dbd02ea5](https://github.com/thedannywahl/cssdoc/commit/dbd02ea5))
- **html:** Render projected prose references ([fdfd5a94](https://github.com/thedannywahl/cssdoc/commit/fdfd5a94))
- **llms:** Render projected summary references ([d9894b1a](https://github.com/thedannywahl/cssdoc/commit/d9894b1a))
- **markdown:** Render member description references ([f1edc705](https://github.com/thedannywahl/cssdoc/commit/f1edc705))
- **html:** Render member description references ([d0a24409](https://github.com/thedannywahl/cssdoc/commit/d0a24409))
- **llms:** Render member description references ([b1b13fde](https://github.com/thedannywahl/cssdoc/commit/b1b13fde))
- **providers:** Render record hover references ([67d39b6d](https://github.com/thedannywahl/cssdoc/commit/67d39b6d))
- **language-server:** Use project hover link destinations ([f9f322f3](https://github.com/thedannywahl/cssdoc/commit/f9f322f3))
- **editor:** Distinguish author and public record views ([45f510ce](https://github.com/thedannywahl/cssdoc/commit/45f510ce))
- **spec:** ⚠️  Remove legacy accessibility tag alias ([1a89d017](https://github.com/thedannywahl/cssdoc/commit/1a89d017))
- **spec:** ⚠️  Replace accessibility blocks with remarks ([9d06fc9e](https://github.com/thedannywahl/cssdoc/commit/9d06fc9e))
- **spec:** ⚠️  Replace compatibility blocks with remarks ([eda082f6](https://github.com/thedannywahl/cssdoc/commit/eda082f6))
- **spec:** ⚠️  Replace usage blocks with remarks ([169d2b4f](https://github.com/thedannywahl/cssdoc/commit/169d2b4f))
- **spec:** ⚠️  Replace see blocks with remarks ([43fcc0ef](https://github.com/thedannywahl/cssdoc/commit/43fcc0ef))
- **spec:** ⚠️  Replace todo blocks with remarks ([5d4b6cd6](https://github.com/thedannywahl/cssdoc/commit/5d4b6cd6))
- **spec:** ⚠️  Restrict modifier metadata to headers ([4c35e6ed](https://github.com/thedannywahl/cssdoc/commit/4c35e6ed))
- **core:** ⚠️  Require example prose dividers ([fc0399a7](https://github.com/thedannywahl/cssdoc/commit/fc0399a7))
- **spec:** ⚠️  Remove legacy annotation legends ([4c32c0bc](https://github.com/thedannywahl/cssdoc/commit/4c32c0bc))
- ⚠️  Remove legacy summary tags ([ee919f73](https://github.com/thedannywahl/cssdoc/commit/ee919f73))
- **docs:** Keep next documentation URL available ([f1fc820f](https://github.com/thedannywahl/cssdoc/commit/f1fc820f))
- **embedded:** Recover unfinished comments explicitly ([a47ee2c1](https://github.com/thedannywahl/cssdoc/commit/a47ee2c1))
- **docs:** Publish stable schema line aliases ([3f135da7](https://github.com/thedannywahl/cssdoc/commit/3f135da7))
- **docs:** Freeze arbitrary VitePress snippets ([dca1a437](https://github.com/thedannywahl/cssdoc/commit/dca1a437))
- **docs:** Freeze arbitrary data loaders ([bba176a1](https://github.com/thedannywahl/cssdoc/commit/bba176a1))
- **docs:** Refresh current docs on release branches ([29a46912](https://github.com/thedannywahl/cssdoc/commit/29a46912))
- **docs:** Retire inactive previews without redirects ([771a1a4a](https://github.com/thedannywahl/cssdoc/commit/771a1a4a))
- **docs:** Enforce site size budget ([86a4b1e5](https://github.com/thedannywahl/cssdoc/commit/86a4b1e5))
- **vscode:** Ship the language server as an ES module ([946663cb](https://github.com/thedannywahl/cssdoc/commit/946663cb))
- **rules:** Add shared diagnostic catalog ([df9b1b2e](https://github.com/thedannywahl/cssdoc/commit/df9b1b2e))
- **rules:** Add pass and fail examples for every rule ([f0f6bc64](https://github.com/thedannywahl/cssdoc/commit/f0f6bc64))
- **docs:** Show each rule's examples on the lint reference ([5a31e082](https://github.com/thedannywahl/cssdoc/commit/5a31e082))
- **providers:** Use webref data for CSS and elements ([7789bc4f](https://github.com/thedannywahl/cssdoc/commit/7789bc4f))
- **rules:** ⚠️  Remove alias-requires-canonical ([fa48fb61](https://github.com/thedannywahl/cssdoc/commit/fa48fb61))
- **regex:** Add CSS_VENDOR_PREFIX ([b06a1984](https://github.com/thedannywahl/cssdoc/commit/b06a1984))
- Configure generator documentation links ([47f8576c](https://github.com/thedannywahl/cssdoc/commit/47f8576c))
- Align HTML section ordering and remarks ([f6578e4b](https://github.com/thedannywahl/cssdoc/commit/f6578e4b))
- Render related records in HTML ([7c40119b](https://github.com/thedannywahl/cssdoc/commit/7c40119b))
- Resolve membership and inherit surface documentation ([6b733b32](https://github.com/thedannywahl/cssdoc/commit/6b733b32))
- **docs:** Add PreviewNotFound component for unavailable previews ([9c240607](https://github.com/thedannywahl/cssdoc/commit/9c240607))
- **tests:** Enhance structure highlighting and add tests for multiline at-rules ([f457f5b8](https://github.com/thedannywahl/cssdoc/commit/f457f5b8))
- **config:** Add style rules for vitest matchers ([d7f9beb5](https://github.com/thedannywahl/cssdoc/commit/d7f9beb5))
- **docs:** In-memory next preview for local authoring ([c47751df](https://github.com/thedannywahl/cssdoc/commit/c47751df))
- Enhance button example rendering with syntax highlighting ([dbcf3c91](https://github.com/thedannywahl/cssdoc/commit/dbcf3c91))

### 🔥 Performance

- Avoid css parser in prose helpers ([74ebe3e9](https://github.com/thedannywahl/cssdoc/commit/74ebe3e9))
- **regex:** Hoist stateless parser and provider matchers ([646ab582](https://github.com/thedannywahl/cssdoc/commit/646ab582))
- **regex:** Prevent quadratic token rescanning ([06e6d3b9](https://github.com/thedannywahl/cssdoc/commit/06e6d3b9))
- **regex:** Omit unused pattern registry from bundles ([47bcbd77](https://github.com/thedannywahl/cssdoc/commit/47bcbd77))
- **providers:** Avoid semantic parsing for highlighting ([eb5df627](https://github.com/thedannywahl/cssdoc/commit/eb5df627))
- **core:** Index doc block source segments ([8ccc2d6a](https://github.com/thedannywahl/cssdoc/commit/8ccc2d6a))
- **providers:** Skip unused diagnostic tag lookups ([8be35f85](https://github.com/thedannywahl/cssdoc/commit/8be35f85))
- **index:** Index duplicate record references ([4f63ae02](https://github.com/thedannywahl/cssdoc/commit/4f63ae02))
- **core:** Cache selector identities ([011516d8](https://github.com/thedannywahl/cssdoc/commit/011516d8))
- **config:** Reuse valid diamond ancestors ([db5d2783](https://github.com/thedannywahl/cssdoc/commit/db5d2783))
- **config:** Cache invalid acyclic config layers ([0194a9b6](https://github.com/thedannywahl/cssdoc/commit/0194a9b6))
- **config:** Share compiled schema validator ([49eb2370](https://github.com/thedannywahl/cssdoc/commit/49eb2370))
- **config:** Skip repeated diagnostic branches ([539a2726](https://github.com/thedannywahl/cssdoc/commit/539a2726))
- **config:** Cache ordered configuration layers ([587276ff](https://github.com/thedannywahl/cssdoc/commit/587276ff))
- **core:** Scan prose blocks in source order ([6ddb3320](https://github.com/thedannywahl/cssdoc/commit/6ddb3320))
- **language-server:** Debounce document diagnostics ([4382a95c](https://github.com/thedannywahl/cssdoc/commit/4382a95c))
- **language-server:** Reuse configs within rebuilds ([eec79454](https://github.com/thedannywahl/cssdoc/commit/eec79454))
- **index:** Cache occurrence normalization ([f3830481](https://github.com/thedannywahl/cssdoc/commit/f3830481))
- **config:** Cache parsed provider files ([93302d20](https://github.com/thedannywahl/cssdoc/commit/93302d20))
- **core:** Index example prose during extraction ([9f53689d](https://github.com/thedannywahl/cssdoc/commit/9f53689d))
- Benchmark shared scenario projects ([9dd43d38](https://github.com/thedannywahl/cssdoc/commit/9dd43d38))
- **language-server:** Skip discovery for content edits ([1c75c93d](https://github.com/thedannywahl/cssdoc/commit/1c75c93d))
- **language-server:** Refresh affected scopes only ([b4925694](https://github.com/thedannywahl/cssdoc/commit/b4925694))
- **core:** Cache destination reference parsing ([9b8563ff](https://github.com/thedannywahl/cssdoc/commit/9b8563ff))
- **language-server:** Cache open document indexes ([f32e3445](https://github.com/thedannywahl/cssdoc/commit/f32e3445))
- **language-server:** Skip unrelated save refreshes ([43f3b8e4](https://github.com/thedannywahl/cssdoc/commit/43f3b8e4))
- **language-server:** Reuse document value analysis ([246159ee](https://github.com/thedannywahl/cssdoc/commit/246159ee))
- **config:** Cache live project source overrides ([5244c3ab](https://github.com/thedannywahl/cssdoc/commit/5244c3ab))
- **language-server:** Skip unrelated JSON save refreshes ([0759d543](https://github.com/thedannywahl/cssdoc/commit/0759d543))
- **language-server:** Refresh dependent provider scopes ([8964092f](https://github.com/thedannywahl/cssdoc/commit/8964092f))
- **language-server:** Scope JSON provider refreshes ([8aa4c28a](https://github.com/thedannywahl/cssdoc/commit/8aa4c28a))
- **language-server:** Scope known config refreshes ([fd488452](https://github.com/thedannywahl/cssdoc/commit/fd488452))
- **language-server:** Track resolved package providers ([dfc27dd4](https://github.com/thedannywahl/cssdoc/commit/dfc27dd4))
- **cli:** Reuse resolved project per configuration ([0dd864ea](https://github.com/thedannywahl/cssdoc/commit/0dd864ea))
- **language-server:** Index semantic token positions ([4317b290](https://github.com/thedannywahl/cssdoc/commit/4317b290))
- **core:** Index record selector subjects ([b2d61c25](https://github.com/thedannywahl/cssdoc/commit/b2d61c25))
- **language-server:** Avoid needless completion indexing ([23fd586d](https://github.com/thedannywahl/cssdoc/commit/23fd586d))
- **core:** Reuse record comment blocks ([3116b2d2](https://github.com/thedannywahl/cssdoc/commit/3116b2d2))
- **language-server:** Coalesce scoped edit validation ([fd8fd706](https://github.com/thedannywahl/cssdoc/commit/fd8fd706))
- **language-server:** Reuse scope inputs on source edits ([e9daa3dd](https://github.com/thedannywahl/cssdoc/commit/e9daa3dd))
- **language-server:** Defer embedded parser construction ([f09c630f](https://github.com/thedannywahl/cssdoc/commit/f09c630f))
- **core:** Cache CSS identity normalization ([b4d55ce9](https://github.com/thedannywahl/cssdoc/commit/b4d55ce9))
- **docs:** Compact archived API navigation ([3091ad60](https://github.com/thedannywahl/cssdoc/commit/3091ad60))
- **docs:** Omit symbol trees from sidebars ([0e81cf6f](https://github.com/thedannywahl/cssdoc/commit/0e81cf6f))
- **docs:** Skip preview API generation without preview ([6f173b93](https://github.com/thedannywahl/cssdoc/commit/6f173b93))

### 🩹 Fixes

- **docs:** Document completion text edits ([94e986e6](https://github.com/thedannywahl/cssdoc/commit/94e986e6))
- **docs:** Clarify release process and include docs build in command ([6f9fc3be](https://github.com/thedannywahl/cssdoc/commit/6f9fc3be))
- **zed:** Pin language server 0.20.1 ([1d50d59e](https://github.com/thedannywahl/cssdoc/commit/1d50d59e))
- **zed:** Update language server version to 0.20.1 ([011ee86b](https://github.com/thedannywahl/cssdoc/commit/011ee86b))
- **gitignore:** Add .claude/plans/ to ignore list ([0030a32d](https://github.com/thedannywahl/cssdoc/commit/0030a32d))
- **config:** Preserve inherited global precedence ([6b37e799](https://github.com/thedannywahl/cssdoc/commit/6b37e799))
- **lint:** Honor directive diagnostic severity ([26ad87ee](https://github.com/thedannywahl/cssdoc/commit/26ad87ee))
- **lint:** Pass configured rule options to authoring checks ([105f7330](https://github.com/thedannywahl/cssdoc/commit/105f7330))
- **language-server:** Apply file rule overrides ([b4929677](https://github.com/thedannywahl/cssdoc/commit/b4929677))
- **core:** Preserve unframed prose markers ([47f6afa1](https://github.com/thedannywahl/cssdoc/commit/47f6afa1))
- **core:** Track nested structure record boundaries ([01244e24](https://github.com/thedannywahl/cssdoc/commit/01244e24))
- **embedded:** Surface parsing failures ([0dc12e5e](https://github.com/thedannywahl/cssdoc/commit/0dc12e5e))
- **core:** Retain structure at-rules and header spacing ([81d71ae9](https://github.com/thedannywahl/cssdoc/commit/81d71ae9))
- **html:** Restrict navigation link destinations ([5b20f578](https://github.com/thedannywahl/cssdoc/commit/5b20f578))
- Close unfinished Markdown prose fences ([dd267fb9](https://github.com/thedannywahl/cssdoc/commit/dd267fb9))
- Preserve blockquotes in Markdown prose ([1785dd99](https://github.com/thedannywahl/cssdoc/commit/1785dd99))
- Keep Vue interpolation literal in Markdown code ([833a8fc1](https://github.com/thedannywahl/cssdoc/commit/833a8fc1))
- Protect generated Markdown structure and fences ([253ec451](https://github.com/thedannywahl/cssdoc/commit/253ec451))
- Preserve plain text in inline link labels ([9197fe91](https://github.com/thedannywahl/cssdoc/commit/9197fe91))
- Keep inline link labels plain in highlighting ([51b52d67](https://github.com/thedannywahl/cssdoc/commit/51b52d67))
- Render escaped inline openers literally ([eacb240b](https://github.com/thedannywahl/cssdoc/commit/eacb240b))
- Respect markdown example prose in hover ([cedf5fa9](https://github.com/thedannywahl/cssdoc/commit/cedf5fa9))
- Sanitize unsafe markdown links in hover ([1598184c](https://github.com/thedannywahl/cssdoc/commit/1598184c))
- Prevent inline text from becoming vue attributes ([244d8c4b](https://github.com/thedannywahl/cssdoc/commit/244d8c4b))
- Omit private notes from public JSON ([52cf5199](https://github.com/thedannywahl/cssdoc/commit/52cf5199))
- Treat unkeyed reference candidates as unavailable ([c54c3856](https://github.com/thedannywahl/cssdoc/commit/c54c3856))
- Synchronize private tag consumers ([29a1311d](https://github.com/thedannywahl/cssdoc/commit/29a1311d))
- Expose css parser in bundled language server ([6fb302ae](https://github.com/thedannywahl/cssdoc/commit/6fb302ae))
- Preserve whitespace in member reference subjects ([70a668ce](https://github.com/thedannywahl/cssdoc/commit/70a668ce))
- Expose selector helpers in bundled server ([9262844e](https://github.com/thedannywahl/cssdoc/commit/9262844e))
- Align index record boundaries with parser ([505af668](https://github.com/thedannywahl/cssdoc/commit/505af668))
- Compare media numbers without precision loss ([a8dcc62f](https://github.com/thedannywahl/cssdoc/commit/a8dcc62f))
- Validate media type condition operators ([66508a66](https://github.com/thedannywahl/cssdoc/commit/66508a66))
- Preserve query number token types ([61d8c8fa](https://github.com/thedannywahl/cssdoc/commit/61d8c8fa))
- Close phase two projection gaps ([f49fb19a](https://github.com/thedannywahl/cssdoc/commit/f49fb19a))
- Preserve unmatched inline backtick ownership ([f1fe446d](https://github.com/thedannywahl/cssdoc/commit/f1fe446d))
- **providers:** Report annotation reference IDs ([2c2d5f72](https://github.com/thedannywahl/cssdoc/commit/2c2d5f72))
- **types:** Preserve ambient parser declarations ([1c426408](https://github.com/thedannywahl/cssdoc/commit/1c426408))
- **config:** Validate provider models against the shared core schema ([0c7d31be](https://github.com/thedannywahl/cssdoc/commit/0c7d31be))
- **lint:** Inherit shared TSDoc tags in core ([071932b6](https://github.com/thedannywahl/cssdoc/commit/071932b6))
- **lint:** Enforce Vue category policy in scoped runs ([f15453a7](https://github.com/thedannywahl/cssdoc/commit/f15453a7))
- **lint:** Align native and plugin regex contracts ([016b2c31](https://github.com/thedannywahl/cssdoc/commit/016b2c31))
- **docs:** Remove redundant CodeMirror state import ([16783438](https://github.com/thedannywahl/cssdoc/commit/16783438))
- **docs:** Split client bundles and enforce payload budgets ([897162ba](https://github.com/thedannywahl/cssdoc/commit/897162ba))
- **lint:** Preserve JSON checks in the docs config ([a9d626d4](https://github.com/thedannywahl/cssdoc/commit/a9d626d4))
- **regex:** Synchronize generated schemas and grammars ([39f81894](https://github.com/thedannywahl/cssdoc/commit/39f81894))
- **lint:** Keep native regex autofixes consistent ([c03755f2](https://github.com/thedannywahl/cssdoc/commit/c03755f2))
- **regex:** Simplify captures and prefer complete token alternatives ([c83e0a09](https://github.com/thedannywahl/cssdoc/commit/c83e0a09))
- **regex:** Enforce capture contracts in readers and generation ([4e598daa](https://github.com/thedannywahl/cssdoc/commit/4e598daa))
- **regex:** Clear capture generator lint warnings ([eb546e1a](https://github.com/thedannywahl/cssdoc/commit/eb546e1a))
- **fallow:** Model tooling consumers and resolve editor imports ([3792b6e6](https://github.com/thedannywahl/cssdoc/commit/3792b6e6))
- **fallow:** Isolate native mutation runner scopes ([f1832635](https://github.com/thedannywahl/cssdoc/commit/f1832635))
- **tooling:** Exclude coverage reports from JSON lint ([640809a1](https://github.com/thedannywahl/cssdoc/commit/640809a1))
- **index:** Resolve visibility without name shortcuts ([9a9ae159](https://github.com/thedannywahl/cssdoc/commit/9a9ae159))
- **index:** Distinguish legacy modifier canonical links ([1cc47f17](https://github.com/thedannywahl/cssdoc/commit/1cc47f17))
- **providers:** Validate directive rule applicability ([89b95fe5](https://github.com/thedannywahl/cssdoc/commit/89b95fe5))
- **eslint:** Remove ineffective preset rule settings ([e5d8be05](https://github.com/thedannywahl/cssdoc/commit/e5d8be05))
- **config:** Identify unknown schema properties ([f7f50091](https://github.com/thedannywahl/cssdoc/commit/f7f50091))
- **config:** Resolve diamond inheritance in layer order ([04f6bd4a](https://github.com/thedannywahl/cssdoc/commit/04f6bd4a))
- **config:** Apply rule overrides in inheritance order ([fe4005c7](https://github.com/thedannywahl/cssdoc/commit/fe4005c7))
- **config:** Merge inherited rule option fields ([47781106](https://github.com/thedannywahl/cssdoc/commit/47781106))
- **lint:** Reject invalid authoring configurations ([26f5fdd5](https://github.com/thedannywahl/cssdoc/commit/26f5fdd5))
- **lint:** Report unavailable provider context ([30a5641b](https://github.com/thedannywahl/cssdoc/commit/30a5641b))
- **core:** Parse CSS-aware description boundaries ([6c6ace02](https://github.com/thedannywahl/cssdoc/commit/6c6ace02))
- **config:** Validate versioned migration inputs ([3c10b3b1](https://github.com/thedannywahl/cssdoc/commit/3c10b3b1))
- **benchmarks:** Type migrated benchmark scripts ([56571139](https://github.com/thedannywahl/cssdoc/commit/56571139))
- **tooling:** Track script regex capture contracts ([5b7e744b](https://github.com/thedannywahl/cssdoc/commit/5b7e744b))
- **language-server:** Respect incomplete provider scopes ([ed130b65](https://github.com/thedannywahl/cssdoc/commit/ed130b65))
- **model:** Preserve authored property descriptor provenance ([bbd44dc4](https://github.com/thedannywahl/cssdoc/commit/bbd44dc4))
- **model:** Separate initial values from defaults ([4e1e38f0](https://github.com/thedannywahl/cssdoc/commit/4e1e38f0))
- **generators:** Export registered initial values ([41115ec9](https://github.com/thedannywahl/cssdoc/commit/41115ec9))
- **core:** Keep consumed tokens AST-derived ([225c7966](https://github.com/thedannywahl/cssdoc/commit/225c7966))
- **core:** Keep condition entries AST-derived ([270eb49a](https://github.com/thedannywahl/cssdoc/commit/270eb49a))
- **index:** Reconcile authored scope preludes ([ab92d9f3](https://github.com/thedannywahl/cssdoc/commit/ab92d9f3))
- **providers:** Validate shadow part subjects ([1e661cae](https://github.com/thedannywahl/cssdoc/commit/1e661cae))
- **providers:** Resolve shadow parts by CSS identifier ([126f8ae0](https://github.com/thedannywahl/cssdoc/commit/126f8ae0))
- **providers:** Resolve named at-rule surfaces ([adaef362](https://github.com/thedannywahl/cssdoc/commit/adaef362))
- **index:** Reconcile authored condition preludes ([62d30f55](https://github.com/thedannywahl/cssdoc/commit/62d30f55))
- **providers:** Resolve pseudo-elements with CSS selectors ([e3f8fd99](https://github.com/thedannywahl/cssdoc/commit/e3f8fd99))
- **providers:** Validate authored part selectors ([760b16ef](https://github.com/thedannywahl/cssdoc/commit/760b16ef))
- **core:** Normalize attribute modifier identities ([f8cb22c1](https://github.com/thedannywahl/cssdoc/commit/f8cb22c1))
- **providers:** Require CSS-backed guidance targets ([bef27532](https://github.com/thedannywahl/cssdoc/commit/bef27532))
- **providers:** Resolve targeted guidance by selector ([55c2c75f](https://github.com/thedannywahl/cssdoc/commit/55c2c75f))
- **providers:** Match attribute part selectors canonically ([ecba09b0](https://github.com/thedannywahl/cssdoc/commit/ecba09b0))
- **providers:** Normalize authored part selector identities ([c45586bc](https://github.com/thedannywahl/cssdoc/commit/c45586bc))
- **providers:** Resolve escaped part selector names ([0d188990](https://github.com/thedannywahl/cssdoc/commit/0d188990))
- **markdown:** Honor targeted remark prose modes ([bbcf36c3](https://github.com/thedannywahl/cssdoc/commit/bbcf36c3))
- **eslint:** Extract custom property names from registrations ([b86228d4](https://github.com/thedannywahl/cssdoc/commit/b86228d4))
- Preserve valid JSONC during rule migration ([8f0278da](https://github.com/thedannywahl/cssdoc/commit/8f0278da))
- Report legacy CSS doc syntax during migration ([3329e97e](https://github.com/thedannywahl/cssdoc/commit/3329e97e))
- Report removed demo integrations during migration ([c1d68dd4](https://github.com/thedannywahl/cssdoc/commit/c1d68dd4))
- Report unrecognized remark kinds during migration ([d0e4899f](https://github.com/thedannywahl/cssdoc/commit/d0e4899f))
- Report legacy standalone modifier metadata ([3f29224a](https://github.com/thedannywahl/cssdoc/commit/3f29224a))
- Add dividers to legacy example tags ([1bba459d](https://github.com/thedannywahl/cssdoc/commit/1bba459d))
- Migrate private remarks to private remark blocks ([528916b9](https://github.com/thedannywahl/cssdoc/commit/528916b9))
- Preserve member lists during migration ([4c2d77d3](https://github.com/thedannywahl/cssdoc/commit/4c2d77d3))
- Lint aliased structure part selectors ([6e338739](https://github.com/thedannywahl/cssdoc/commit/6e338739))
- **config:** Locate unsupported migration keys ([a58a3fbc](https://github.com/thedannywahl/cssdoc/commit/a58a3fbc))
- **docs:** Stop recursive TypeDoc validation warnings ([8c380ac5](https://github.com/thedannywahl/cssdoc/commit/8c380ac5))
- Update minimumReleaseAgeExclude to simplify peer dependency rules ([6ed5aa28](https://github.com/thedannywahl/cssdoc/commit/6ed5aa28))
- **docs:** Use 0.20 version route ([ff213004](https://github.com/thedannywahl/cssdoc/commit/ff213004))
- **docs:** Mark latest and next version banners ([a1701f21](https://github.com/thedannywahl/cssdoc/commit/a1701f21))
- **docs:** Remove unnecessary styles from version banner ([63089300](https://github.com/thedannywahl/cssdoc/commit/63089300))
- **docs:** Remove beta badge from Playground documentation ([d38357e2](https://github.com/thedannywahl/cssdoc/commit/d38357e2))
- **docs:** Own schema validation dependencies and publishing steps ([b612a5b4](https://github.com/thedannywahl/cssdoc/commit/b612a5b4))
- **tooling:** Align Fallow ownership with released documentation ([f98a92ea](https://github.com/thedannywahl/cssdoc/commit/f98a92ea))
- **core:** Interpret modifier header metadata ([d8d9ce24](https://github.com/thedannywahl/cssdoc/commit/d8d9ce24))
- **core:** Parse element profile metadata ([00faba2c](https://github.com/thedannywahl/cssdoc/commit/00faba2c))
- **core:** Handle duplicate element profile metadata ([343e8340](https://github.com/thedannywahl/cssdoc/commit/343e8340))
- **gitignore:** Add patterns to ignore pnpm-store and probe files ([6df15c86](https://github.com/thedannywahl/cssdoc/commit/6df15c86))
- **config:** Migrate legacy modifier flags ([e057e7f8](https://github.com/thedannywahl/cssdoc/commit/e057e7f8))
- **core:** Keep modifier flags out of prose semantics ([7ae5333e](https://github.com/thedannywahl/cssdoc/commit/7ae5333e))
- **config:** Flag legacy modifier relationships for review ([2a589418](https://github.com/thedannywahl/cssdoc/commit/2a589418))
- **core:** Keep modifier relationships out of prose ([633283b4](https://github.com/thedannywahl/cssdoc/commit/633283b4))
- **providers:** Diagnose unbacked modifier metadata ([3e70b9c0](https://github.com/thedannywahl/cssdoc/commit/3e70b9c0))
- **config:** Migrate bare modifier deprecation ([0f64d7ac](https://github.com/thedannywahl/cssdoc/commit/0f64d7ac))
- **config:** Migrate direct modifier relationship links ([53b4bc0a](https://github.com/thedannywahl/cssdoc/commit/53b4bc0a))
- **core:** Scan selector metadata outside CSS syntax ([3451ba06](https://github.com/thedannywahl/cssdoc/commit/3451ba06))
- **core:** Require CSS backing for authored surfaces ([5d5d3656](https://github.com/thedannywahl/cssdoc/commit/5d5d3656))
- **providers:** Preserve authored modifier subjects ([a0d29472](https://github.com/thedannywahl/cssdoc/commit/a0d29472))
- **providers:** Validate modifier relationship targets ([563cbd9a](https://github.com/thedannywahl/cssdoc/commit/563cbd9a))
- **core:** Resolve modifier relationships against CSS ([b17c0080](https://github.com/thedannywahl/cssdoc/commit/b17c0080))
- **spec:** Describe scoped metadata and block effects ([38eea862](https://github.com/thedannywahl/cssdoc/commit/38eea862))
- **core:** Preserve nested selector list scope ([618b0264](https://github.com/thedannywahl/cssdoc/commit/618b0264))
- **core:** Preserve colliding surface annotations ([8cbdbeba](https://github.com/thedannywahl/cssdoc/commit/8cbdbeba))
- **core:** Detect wrapper structure name collisions ([3b9aeb4a](https://github.com/thedannywahl/cssdoc/commit/3b9aeb4a))
- **providers:** Resolve CSS-backed wrapper effect targets ([89f5dace](https://github.com/thedannywahl/cssdoc/commit/89f5dace))
- **providers:** Avoid obsolete summary scaffold ([66a79f65](https://github.com/thedannywahl/cssdoc/commit/66a79f65))
- **providers:** Suggest scoped relationship metadata ([bdb0cde2](https://github.com/thedannywahl/cssdoc/commit/bdb0cde2))
- **config:** Verify migrated modifier relationship endpoints ([0ee6feb1](https://github.com/thedannywahl/cssdoc/commit/0ee6feb1))
- **config:** Flag doc-only modifiers during migration ([e47535cb](https://github.com/thedannywahl/cssdoc/commit/e47535cb))
- **config:** Preserve conflicting legacy replacements for review ([e8ecaab4](https://github.com/thedannywahl/cssdoc/commit/e8ecaab4))
- **config:** Flag authored alias migrations for review ([2593ca69](https://github.com/thedannywahl/cssdoc/commit/2593ca69))
- **core:** Separate stage and version headers from prose ([4c4dba82](https://github.com/thedannywahl/cssdoc/commit/4c4dba82))
- **spec:** Remove legacy inline inheritance ([5098f11a](https://github.com/thedannywahl/cssdoc/commit/5098f11a))
- **syntax:** Sync generated tag vocabulary ([7a414ee7](https://github.com/thedannywahl/cssdoc/commit/7a414ee7))
- **docs:** Restore TypeDoc generation ([f2804749](https://github.com/thedannywahl/cssdoc/commit/f2804749))
- **providers:** Scaffold safe record header descriptions ([1a5d4628](https://github.com/thedannywahl/cssdoc/commit/1a5d4628))
- **toolchain:** Align integration fixtures with 1.0 grammar ([195b210f](https://github.com/thedannywahl/cssdoc/commit/195b210f))
- **config:** Preserve legacy summaries and report property defaults ([3d61baf2](https://github.com/thedannywahl/cssdoc/commit/3d61baf2))
- **generators:** Project public content before export ([83483a0b](https://github.com/thedannywahl/cssdoc/commit/83483a0b))
- **core:** Preserve inherited example privacy ([ce8c0682](https://github.com/thedannywahl/cssdoc/commit/ce8c0682))
- **emitters:** Preflight nested output destinations ([ccb5ac39](https://github.com/thedannywahl/cssdoc/commit/ccb5ac39))
- **llms:** Sanitize authored digest prose ([59b83d51](https://github.com/thedannywahl/cssdoc/commit/59b83d51))
- **core:** Parse empty slot and deprecation dividers ([fdd02f67](https://github.com/thedannywahl/cssdoc/commit/fdd02f67))
- **core:** Preserve descendant part selectors ([328f8457](https://github.com/thedannywahl/cssdoc/commit/328f8457))
- **config:** Migrate CSS-backed positional aliases ([8803f774](https://github.com/thedannywahl/cssdoc/commit/8803f774))
- **core:** Parse complete modifier subjects ([d54cd469](https://github.com/thedannywahl/cssdoc/commit/d54cd469))
- **config:** Migrate positional modifier names ([09f72360](https://github.com/thedannywahl/cssdoc/commit/09f72360))
- **json:** Project links using complete snapshots ([a707c4ce](https://github.com/thedannywahl/cssdoc/commit/a707c4ce))
- **providers:** Apply tag severities to empty prose ([423788a4](https://github.com/thedannywahl/cssdoc/commit/423788a4))
- **lint:** Honor host severity precedence ([8f702f9e](https://github.com/thedannywahl/cssdoc/commit/8f702f9e))
- **core:** Retain elements with invalid profiles ([42515dbe](https://github.com/thedannywahl/cssdoc/commit/42515dbe))
- **embedded:** Match complete style tag names ([04255a5d](https://github.com/thedannywahl/cssdoc/commit/04255a5d))
- **providers:** Align membership reciprocity defaults ([6d4fd2a5](https://github.com/thedannywahl/cssdoc/commit/6d4fd2a5))
- **typedoc:** Forward markdown builder options ([03d92fc5](https://github.com/thedannywahl/cssdoc/commit/03d92fc5))
- **core:** Close fences when containers end ([ffdbc502](https://github.com/thedannywahl/cssdoc/commit/ffdbc502))
- **json:** Preflight per-record destinations ([ebbb8fa6](https://github.com/thedannywahl/cssdoc/commit/ebbb8fa6))
- **config:** Migrate aliases with header metadata ([f3f5ee52](https://github.com/thedannywahl/cssdoc/commit/f3f5ee52))
- **config:** Allow tag-only file overrides ([f9ccdf83](https://github.com/thedannywahl/cssdoc/commit/f9ccdf83))
- **config:** Match relative override globs ([7140d2bf](https://github.com/thedannywahl/cssdoc/commit/7140d2bf))
- **release:** Preserve prerelease flags on asset uploads ([5462349d](https://github.com/thedannywahl/cssdoc/commit/5462349d))
- **config:** Clear reset example filters ([35eb6159](https://github.com/thedannywahl/cssdoc/commit/35eb6159))
- **release:** Label patch previews correctly ([75c14a88](https://github.com/thedannywahl/cssdoc/commit/75c14a88))
- **config:** Guard migration edits and map review ranges ([4c47785d](https://github.com/thedannywahl/cssdoc/commit/4c47785d))
- **release:** Reject reused release versions ([07043e8f](https://github.com/thedannywahl/cssdoc/commit/07043e8f))
- **config:** Reject invalid migration input encoding ([bdceb3d7](https://github.com/thedannywahl/cssdoc/commit/bdceb3d7))
- **config:** Include new files when resuming migration ([20b18eff](https://github.com/thedannywahl/cssdoc/commit/20b18eff))
- **config:** Report legacy element profiles ([44f072bc](https://github.com/thedannywahl/cssdoc/commit/44f072bc))
- **tmlanguage:** Shield inline code from tag highlighting ([2d8c5cf5](https://github.com/thedannywahl/cssdoc/commit/2d8c5cf5))
- **providers:** Validate wildcard modifier families ([79f5003f](https://github.com/thedannywahl/cssdoc/commit/79f5003f))
- **config:** Show complete extends cycle ([e90e5a05](https://github.com/thedannywahl/cssdoc/commit/e90e5a05))
- **config:** Invalidate cached config layers ([6b336dd6](https://github.com/thedannywahl/cssdoc/commit/6b336dd6))
- **core:** Reject incomplete inheritance chains ([466aa29e](https://github.com/thedannywahl/cssdoc/commit/466aa29e))
- **config:** Retain journal source version during recovery ([0cee26e5](https://github.com/thedannywahl/cssdoc/commit/0cee26e5))
- **providers:** Prioritize missing remark dividers ([bbb07366](https://github.com/thedannywahl/cssdoc/commit/bbb07366))
- **config:** Preserve portable provider source keys ([0ee75d97](https://github.com/thedannywahl/cssdoc/commit/0ee75d97))
- **config:** Reject nonportable provider provenance ([46763d2e](https://github.com/thedannywahl/cssdoc/commit/46763d2e))
- **core:** Honor remark-kind inheritance policies ([25c40e08](https://github.com/thedannywahl/cssdoc/commit/25c40e08))
- **config:** Reject invalid UTF-8 project inputs ([88cdb434](https://github.com/thedannywahl/cssdoc/commit/88cdb434))
- **config:** Reject incomplete project configurations ([a29a85fb](https://github.com/thedannywahl/cssdoc/commit/a29a85fb))
- **providers:** Resolve inheritance diagnostic references ([732f569d](https://github.com/thedannywahl/cssdoc/commit/732f569d))
- **index:** Project prose in its owning scope ([b9564012](https://github.com/thedannywahl/cssdoc/commit/b9564012))
- **core:** Honor destination reference scopes ([56a38f58](https://github.com/thedannywahl/cssdoc/commit/56a38f58))
- **index:** Preserve public annotation references ([febab866](https://github.com/thedannywahl/cssdoc/commit/febab866))
- **providers:** Clarify directive reason separator ([749ecb48](https://github.com/thedannywahl/cssdoc/commit/749ecb48))
- **core:** Validate metadata as CSS identifiers ([485169ad](https://github.com/thedannywahl/cssdoc/commit/485169ad))
- **embedded:** Recognize Markdown fence boundaries ([e8a8b87a](https://github.com/thedannywahl/cssdoc/commit/e8a8b87a))
- **eslint:** Expose package version in plugin metadata ([4f75060d](https://github.com/thedannywahl/cssdoc/commit/4f75060d))
- **emitters:** Validate portable output destinations ([5f5f542f](https://github.com/thedannywahl/cssdoc/commit/5f5f542f))
- **json:** Preflight empty record output directory ([abf7d749](https://github.com/thedannywahl/cssdoc/commit/abf7d749))
- **lint:** Canonicalize host tag severity overrides ([052f045b](https://github.com/thedannywahl/cssdoc/commit/052f045b))
- **lint:** Reject unknown host rule names ([54fd5d2c](https://github.com/thedannywahl/cssdoc/commit/54fd5d2c))
- **providers:** Escape authored HTML in hover prose ([c9e4d1a1](https://github.com/thedannywahl/cssdoc/commit/c9e4d1a1))
- **providers:** Retain authored diagnostic tag scopes ([9f2ac004](https://github.com/thedannywahl/cssdoc/commit/9f2ac004))
- **providers:** Tag remaining authored diagnostics ([fe7335dc](https://github.com/thedannywahl/cssdoc/commit/fe7335dc))
- **providers:** Diagnose malformed directive reasons once ([78e37af5](https://github.com/thedannywahl/cssdoc/commit/78e37af5))
- **core:** Reject legacy element profile prefixes ([3f826bf1](https://github.com/thedannywahl/cssdoc/commit/3f826bf1))
- **core:** Restrict element groups to own keys ([adfe0d63](https://github.com/thedannywahl/cssdoc/commit/adfe0d63))
- **providers:** Report unattached leading prose ([9d06918d](https://github.com/thedannywahl/cssdoc/commit/9d06918d))
- **core:** Preserve structure at-rule statements ([cc78ea23](https://github.com/thedannywahl/cssdoc/commit/cc78ea23))
- **core:** Preserve bodies after malformed example headers ([8c4080e4](https://github.com/thedannywahl/cssdoc/commit/8c4080e4))
- **core:** Retain configured example metadata ([4ae76ee8](https://github.com/thedannywahl/cssdoc/commit/4ae76ee8))
- **markdown:** Preserve safe prose autolinks ([c0d0fcb6](https://github.com/thedannywahl/cssdoc/commit/c0d0fcb6))
- **eslint:** Apply configuration to class usage index ([a7a82ce9](https://github.com/thedannywahl/cssdoc/commit/a7a82ce9))
- **release:** Use major-minor keys for stable docs ([adcd26a8](https://github.com/thedannywahl/cssdoc/commit/adcd26a8))
- **docs:** Allow removing legacy archive from registry ([f7e59033](https://github.com/thedannywahl/cssdoc/commit/f7e59033))
- **core:** Normalize documented scope preludes ([37cc4a67](https://github.com/thedannywahl/cssdoc/commit/37cc4a67))
- **core:** Normalize documented condition preludes ([6cd769b0](https://github.com/thedannywahl/cssdoc/commit/6cd769b0))
- **index:** Preserve inherited field provenance ([0080a630](https://github.com/thedannywahl/cssdoc/commit/0080a630))
- **config:** Preserve comments when migrating rules ([ec44f283](https://github.com/thedannywahl/cssdoc/commit/ec44f283))
- **config:** Pin migrated schema to release ([fcf9092e](https://github.com/thedannywahl/cssdoc/commit/fcf9092e))
- **editor:** Recognize multiline directive reasons ([c50ee930](https://github.com/thedannywahl/cssdoc/commit/c50ee930))
- **config:** Validate tag-scoped rule applicability ([fd64224b](https://github.com/thedannywahl/cssdoc/commit/fd64224b))
- **lint:** Validate host tag-scoped rule options ([9b19d174](https://github.com/thedannywahl/cssdoc/commit/9b19d174))
- **lint:** Scope membership and deprecation diagnostics ([a3cd6a86](https://github.com/thedannywahl/cssdoc/commit/a3cd6a86))
- **lint:** Attribute structure and inheritance diagnostics ([a139afe4](https://github.com/thedannywahl/cssdoc/commit/a139afe4))
- **config:** Validate example source provenance ([c33b460f](https://github.com/thedannywahl/cssdoc/commit/c33b460f))
- **release:** Preserve newer previews during stable patches ([9252a0c0](https://github.com/thedannywahl/cssdoc/commit/9252a0c0))
- **core:** Ignore escaped inline code openers ([0cb9a362](https://github.com/thedannywahl/cssdoc/commit/0cb9a362))
- **core:** Inherit documentation from internal records ([01ce096b](https://github.com/thedannywahl/cssdoc/commit/01ce096b))
- **emitters:** Honor private example output ([6182c033](https://github.com/thedannywahl/cssdoc/commit/6182c033))
- **config:** Report invalid migrated surface subjects ([a2b21ddb](https://github.com/thedannywahl/cssdoc/commit/a2b21ddb))
- **tmlanguage:** Honor escaped inline-code openers ([ab9551df](https://github.com/thedannywahl/cssdoc/commit/ab9551df))
- **providers:** Accept private remark metadata ([c61c7e05](https://github.com/thedannywahl/cssdoc/commit/c61c7e05))
- **docs:** Restore 0.20 API search ([79485ba7](https://github.com/thedannywahl/cssdoc/commit/79485ba7))
- **config:** Report migrated grammar errors ([25ecbed7](https://github.com/thedannywahl/cssdoc/commit/25ecbed7))
- **language-server:** Surface invalid configuration ([f4625d5f](https://github.com/thedannywahl/cssdoc/commit/f4625d5f))
- **config:** Validate journals with their source version ([9d4a1834](https://github.com/thedannywahl/cssdoc/commit/9d4a1834))
- **config:** Code migration state failures ([7e917456](https://github.com/thedannywahl/cssdoc/commit/7e917456))
- **providers:** Retain unclosed metadata arguments ([2fe95378](https://github.com/thedannywahl/cssdoc/commit/2fe95378))
- **config:** Validate provider link source keys ([fbe9d096](https://github.com/thedannywahl/cssdoc/commit/fbe9d096))
- **core:** Remove prose divider from see text ([3e151928](https://github.com/thedannywahl/cssdoc/commit/3e151928))
- **index:** Safely render unresolved prose references ([edbfaeb9](https://github.com/thedannywahl/cssdoc/commit/edbfaeb9))
- **eslint:** Report CSS diagnostic columns accurately ([a900cbbe](https://github.com/thedannywahl/cssdoc/commit/a900cbbe))
- **language-server:** Retain hints outside workspaces ([85142349](https://github.com/thedannywahl/cssdoc/commit/85142349))
- **language-server:** Honor opened nested project scopes ([5ad0dcf1](https://github.com/thedannywahl/cssdoc/commit/5ad0dcf1))
- **language-server:** Resolve external document projects ([130755b7](https://github.com/thedannywahl/cssdoc/commit/130755b7))
- **index:** Preserve source keys in snapshot lookups ([6543f2e8](https://github.com/thedannywahl/cssdoc/commit/6543f2e8))
- **emitters:** Resolve links in authoring snapshots ([21461df5](https://github.com/thedannywahl/cssdoc/commit/21461df5))
- Render links in targeted modifier remarks ([ab12550a](https://github.com/thedannywahl/cssdoc/commit/ab12550a))
- **llms:** Retain links in targeted guidance ([45e28550](https://github.com/thedannywahl/cssdoc/commit/45e28550))
- Render equivalent repeated prose references ([48007d1f](https://github.com/thedannywahl/cssdoc/commit/48007d1f))
- **providers:** Resolve inherited hover references in source scope ([42e3156e](https://github.com/thedannywahl/cssdoc/commit/42e3156e))
- **index:** Rebase inherited author link targets ([d9373e39](https://github.com/thedannywahl/cssdoc/commit/d9373e39))
- **providers:** Project modifier hover prose by view ([41efae07](https://github.com/thedannywahl/cssdoc/commit/41efae07))
- **providers:** Project property and function hover prose ([72ffc9c1](https://github.com/thedannywahl/cssdoc/commit/72ffc9c1))
- **editor:** Project class completion documentation ([6fd4588c](https://github.com/thedannywahl/cssdoc/commit/6fd4588c))
- **providers:** Project modifier completion documentation ([498b7987](https://github.com/thedannywahl/cssdoc/commit/498b7987))
- **providers:** Project property and function completions ([7fa0361b](https://github.com/thedannywahl/cssdoc/commit/7fa0361b))
- **providers:** Render links in record hover lists ([50d9b3a1](https://github.com/thedannywahl/cssdoc/commit/50d9b3a1))
- **providers:** Label per-record private modifier prose ([f1b2bde5](https://github.com/thedannywahl/cssdoc/commit/f1b2bde5))
- **config:** Report legacy annotation legends ([3a54cc53](https://github.com/thedannywahl/cssdoc/commit/3a54cc53))
- **markdown:** Render private summary labels once ([eed29b4c](https://github.com/thedannywahl/cssdoc/commit/eed29b4c))
- Project single-value prose in its own mode ([0abb2519](https://github.com/thedannywahl/cssdoc/commit/0abb2519))
- Report removed tags in host migration ([947137e5](https://github.com/thedannywahl/cssdoc/commit/947137e5))
- Report removed directive tag scopes ([15895e48](https://github.com/thedannywahl/cssdoc/commit/15895e48))
- Update live playground examples to 1.0 grammar ([090eacfd](https://github.com/thedannywahl/cssdoc/commit/090eacfd))
- Keep playground examples version-specific ([12f686af](https://github.com/thedannywahl/cssdoc/commit/12f686af))
- Freeze examples in stable release snapshots ([4b61274d](https://github.com/thedannywahl/cssdoc/commit/4b61274d))
- Update runtime workload for summary grammar ([c4841e6b](https://github.com/thedannywahl/cssdoc/commit/c4841e6b))
- Include consumed tokens in HTML and digest output ([ce32b35b](https://github.com/thedannywahl/cssdoc/commit/ce32b35b))
- **migrate:** Report ambiguous legacy structure tags ([6a2028b7](https://github.com/thedannywahl/cssdoc/commit/6a2028b7))
- **migrate:** Preserve prose following structure ([b60715f0](https://github.com/thedannywahl/cssdoc/commit/b60715f0))
- **embedded:** Skip JavaScript regex literals ([dfab6e28](https://github.com/thedannywahl/cssdoc/commit/dfab6e28))
- **tmlanguage:** Suppress tags in multiline code spans ([258f1321](https://github.com/thedannywahl/cssdoc/commit/258f1321))
- **core:** Preserve private annotation reference ids ([be431530](https://github.com/thedannywahl/cssdoc/commit/be431530))
- **parser:** Scope escaped-backtick decoding to embedded JS ([d6ce7dd8](https://github.com/thedannywahl/cssdoc/commit/d6ce7dd8))
- **parser:** Use shared divider parsing for doc tags ([7c916844](https://github.com/thedannywahl/cssdoc/commit/7c916844))
- **parser:** Ignore record metadata when resolving names ([5049e555](https://github.com/thedannywahl/cssdoc/commit/5049e555))
- **parser:** Preserve authored description formatting ([24c7259c](https://github.com/thedannywahl/cssdoc/commit/24c7259c))
- **eslint:** ⚠️  Use configured project for class usage ([96f84478](https://github.com/thedannywahl/cssdoc/commit/96f84478))
- **language-server:** Refresh saved provider inputs ([7fe9f550](https://github.com/thedannywahl/cssdoc/commit/7fe9f550))
- **language-server:** Rebuild scopes for provider changes ([a287c1e6](https://github.com/thedannywahl/cssdoc/commit/a287c1e6))
- **markdown:** Render legacy-looking aliases as prose ([d6eb2b8b](https://github.com/thedannywahl/cssdoc/commit/d6eb2b8b))
- **emitters:** Preserve modifier relationship descriptions ([def60e8e](https://github.com/thedannywahl/cssdoc/commit/def60e8e))
- **release:** Accept formatted readme link markers ([8f80dbd7](https://github.com/thedannywahl/cssdoc/commit/8f80dbd7))
- Align tsdoc tags with 1.0 vocabulary ([4f071d20](https://github.com/thedannywahl/cssdoc/commit/4f071d20))
- **tooling:** Parse Vue suppression comments accurately ([940f127c](https://github.com/thedannywahl/cssdoc/commit/940f127c))
- **release:** Cut an untagged prepared preview ([69c04d59](https://github.com/thedannywahl/cssdoc/commit/69c04d59))
- **config:** Migrate coincident source edits safely ([cc874d66](https://github.com/thedannywahl/cssdoc/commit/cc874d66))
- **markdown:** Escape index group headings ([a31e50dc](https://github.com/thedannywahl/cssdoc/commit/a31e50dc))
- **markdown:** Track generated pages before cleanup ([e5b19dc1](https://github.com/thedannywahl/cssdoc/commit/e5b19dc1))
- **index:** Hide private relationship targets ([60e7b305](https://github.com/thedannywahl/cssdoc/commit/60e7b305))
- **core:** Read annotation privacy from headers ([2f8b1f05](https://github.com/thedannywahl/cssdoc/commit/2f8b1f05))
- **core:** Index records nested in at-rules ([22b059be](https://github.com/thedannywahl/cssdoc/commit/22b059be))
- **providers:** Validate layer lists individually ([8e2b90c1](https://github.com/thedannywahl/cssdoc/commit/8e2b90c1))
- **markdown:** Resolve related page destinations ([5ba60e47](https://github.com/thedannywahl/cssdoc/commit/5ba60e47))
- **eslint:** Honor configured usage severities ([eaea49c2](https://github.com/thedannywahl/cssdoc/commit/eaea49c2))
- **core:** Reject ambiguous functional part subjects ([0b4a2246](https://github.com/thedannywahl/cssdoc/commit/0b4a2246))
- **emitters:** Require identified single-source input ([25a95809](https://github.com/thedannywahl/cssdoc/commit/25a95809))
- **llms:** Preserve safe autolinks and escape syntax ([9b27b307](https://github.com/thedannywahl/cssdoc/commit/9b27b307))
- **emitters:** Render structured guidance links ([d1583202](https://github.com/thedannywahl/cssdoc/commit/d1583202))
- **markdown:** Render annotation line breaks ([e95a499f](https://github.com/thedannywahl/cssdoc/commit/e95a499f))
- **llms:** Include declared property descriptions ([54789aca](https://github.com/thedannywahl/cssdoc/commit/54789aca))
- **providers:** Update unknown annotation wording ([ac67c7fb](https://github.com/thedannywahl/cssdoc/commit/ac67c7fb))
- **language-server:** Respect discovery settings ([7eeb9e97](https://github.com/thedannywahl/cssdoc/commit/7eeb9e97))
- **textmate:** Inject record at-rules in CSS hosts ([bf3ab945](https://github.com/thedannywahl/cssdoc/commit/bf3ab945))
- **language-server:** Complete inline tags in context ([761dead6](https://github.com/thedannywahl/cssdoc/commit/761dead6))
- **language-server:** Leave tag prose unstyled ([958053c8](https://github.com/thedannywahl/cssdoc/commit/958053c8))
- **language-server:** Ignore unrelated watched files ([afee1d62](https://github.com/thedannywahl/cssdoc/commit/afee1d62))
- **providers:** Parse asterisks in directive reasons ([58bb6fc8](https://github.com/thedannywahl/cssdoc/commit/58bb6fc8))
- **language-server:** Scope refreshes on document close ([81464e8a](https://github.com/thedannywahl/cssdoc/commit/81464e8a))
- **language-server:** Warn about removed initialization options ([cc108def](https://github.com/thedannywahl/cssdoc/commit/cc108def))
- **cli:** Lint embedded CSS and dialects ([8ad1b8e0](https://github.com/thedannywahl/cssdoc/commit/8ad1b8e0))
- **language-server:** Project untitled host semantic tokens ([6756f649](https://github.com/thedannywahl/cssdoc/commit/6756f649))
- **migrate:** Rewrite directive reason separators ([9b97d590](https://github.com/thedannywahl/cssdoc/commit/9b97d590))
- **codemirror:** Ignore ordinary comment prose ([0e031e0f](https://github.com/thedannywahl/cssdoc/commit/0e031e0f))
- **language-server:** Handle mixed line endings in offsets ([8f7bda71](https://github.com/thedannywahl/cssdoc/commit/8f7bda71))
- **textmate:** Highlight only doc and directive comments ([1607c5c1](https://github.com/thedannywahl/cssdoc/commit/1607c5c1))
- **core:** Ignore negated selector subjects ([8f4041f3](https://github.com/thedannywahl/cssdoc/commit/8f4041f3))
- **config:** Report unknown tag support settings ([6b0d2ee4](https://github.com/thedannywahl/cssdoc/commit/6b0d2ee4))
- **migrate:** Update legacy parser tag settings ([c4cd69bb](https://github.com/thedannywahl/cssdoc/commit/c4cd69bb))
- **core:** Require annotation prose dividers ([72a7c243](https://github.com/thedannywahl/cssdoc/commit/72a7c243))
- **config:** Validate naming regex patterns ([b88c9dac](https://github.com/thedannywahl/cssdoc/commit/b88c9dac))
- **vscode-custom-data:** Preserve modifier class names ([0b13eebf](https://github.com/thedannywahl/cssdoc/commit/0b13eebf))
- **llms:** Preserve modifier names in digest ([fbca9f6a](https://github.com/thedannywahl/cssdoc/commit/fbca9f6a))
- **typedoc:** Remove unused emit precedence option ([88bbb885](https://github.com/thedannywahl/cssdoc/commit/88bbb885))
- **markdown:** Protect Vue syntax in table code ([9762fb3a](https://github.com/thedannywahl/cssdoc/commit/9762fb3a))
- **json:** Version per-record output ([f05e52b2](https://github.com/thedannywahl/cssdoc/commit/f05e52b2))
- **generators:** Render structured description links ([6bb3a483](https://github.com/thedannywahl/cssdoc/commit/6bb3a483))
- **language-server:** Target inlay hints to CSS references ([bcaa2d14](https://github.com/thedannywahl/cssdoc/commit/bcaa2d14))
- **eslint:** Read property registrations from CSS AST ([44b58ce3](https://github.com/thedannywahl/cssdoc/commit/44b58ce3))
- **embedded:** Skip style markup inside scripts ([8f627f98](https://github.com/thedannywahl/cssdoc/commit/8f627f98))
- **grammar:** Migrate and reject positional property syntax ([b47ca455](https://github.com/thedannywahl/cssdoc/commit/b47ca455))
- **embedded:** Respect script raw-text boundaries ([4233d9f9](https://github.com/thedannywahl/cssdoc/commit/4233d9f9))
- **providers:** Validate var reference argument boundaries ([77fb9cc4](https://github.com/thedannywahl/cssdoc/commit/77fb9cc4))
- **core:** Derive part identity from selector AST ([1ca67ea0](https://github.com/thedannywahl/cssdoc/commit/1ca67ea0))
- **core:** Parse selector headers with CSS AST ([9d2adf59](https://github.com/thedannywahl/cssdoc/commit/9d2adf59))
- **lint:** Reject legacy boolean rule severities ([39594500](https://github.com/thedannywahl/cssdoc/commit/39594500))
- **docs:** Select legacy navigation from registry ([c54ad1d5](https://github.com/thedannywahl/cssdoc/commit/c54ad1d5))
- **lint:** Keep parser policy in project configuration ([2e3afc1c](https://github.com/thedannywahl/cssdoc/commit/2e3afc1c))
- **providers:** Avoid cascades for unclosed profiles ([28278a61](https://github.com/thedannywahl/cssdoc/commit/28278a61))
- **providers:** Recover invalid shadow part metadata ([8df58c55](https://github.com/thedannywahl/cssdoc/commit/8df58c55))
- **cli:** Structure migration failure diagnostics ([d2799ca9](https://github.com/thedannywahl/cssdoc/commit/d2799ca9))
- **config:** Retain fingerprints for missing migration inputs ([51c164e9](https://github.com/thedannywahl/cssdoc/commit/51c164e9))
- **tooling:** Recognize expanded test size baseline ([fb3af13a](https://github.com/thedannywahl/cssdoc/commit/fb3af13a))
- **migrate:** Report undocumented surface warnings ([1a6cfd9a](https://github.com/thedannywahl/cssdoc/commit/1a6cfd9a))
- **config:** Preserve indentation of migrated comments ([f6e609b2](https://github.com/thedannywahl/cssdoc/commit/f6e609b2))
- **config:** Report local migration prose warnings ([a46d44c5](https://github.com/thedannywahl/cssdoc/commit/a46d44c5))
- **language-server:** Bound edit refresh latency ([ea55cc15](https://github.com/thedannywahl/cssdoc/commit/ea55cc15))
- **language-server:** Ignore dialect line comments in inlay hints ([b9a83230](https://github.com/thedannywahl/cssdoc/commit/b9a83230))
- **providers:** Validate record visibility placement ([82f5ecb1](https://github.com/thedannywahl/cssdoc/commit/82f5ecb1))
- **config:** Report additional local migration warnings ([e82f7fc1](https://github.com/thedannywahl/cssdoc/commit/e82f7fc1))
- **tooling:** Detect embedded CSS suppression comments ([15b0d60b](https://github.com/thedannywahl/cssdoc/commit/15b0d60b))
- **tooling:** Scan Vue preprocessor comments ([a9b6f3a4](https://github.com/thedannywahl/cssdoc/commit/a9b6f3a4))
- **config:** Retain provenance for missing migration files ([6044b328](https://github.com/thedannywahl/cssdoc/commit/6044b328))
- **language-server:** Invalidate symlinked providers ([f35939ec](https://github.com/thedannywahl/cssdoc/commit/f35939ec))
- **config:** Support explicit migration report moves ([665f0cc0](https://github.com/thedannywahl/cssdoc/commit/665f0cc0))
- **core:** Reconcile compound part identities ([c57acad7](https://github.com/thedannywahl/cssdoc/commit/c57acad7))
- **providers:** Retain part identity across aliases ([6bd7e295](https://github.com/thedannywahl/cssdoc/commit/6bd7e295))
- **embedded:** Parse mixed stylesheet dialects ([1a0ec5bd](https://github.com/thedannywahl/cssdoc/commit/1a0ec5bd))
- **embedded:** Ignore nested detector overlaps ([c1ee5966](https://github.com/thedannywahl/cssdoc/commit/c1ee5966))
- **config:** Report migration stage and descriptor warnings ([6cad106c](https://github.com/thedannywahl/cssdoc/commit/6cad106c))
- **language-server:** Report unsupported Sass syntax ([6e1ffe49](https://github.com/thedannywahl/cssdoc/commit/6e1ffe49))
- **config:** Review migrated sources against project rules ([0e22a37b](https://github.com/thedannywahl/cssdoc/commit/0e22a37b))
- **config:** Use project parsers for migration warnings ([a15d7dcc](https://github.com/thedannywahl/cssdoc/commit/a15d7dcc))
- **docs:** Render current property initial values ([160de0dd](https://github.com/thedannywahl/cssdoc/commit/160de0dd))
- **dialects:** Report unsupported indented Sass ([00d80440](https://github.com/thedannywahl/cssdoc/commit/00d80440))
- **embedded:** Isolate unclosed region comments ([69909cc1](https://github.com/thedannywahl/cssdoc/commit/69909cc1))
- **embedded:** Skip nested comment checks ([423aac7e](https://github.com/thedannywahl/cssdoc/commit/423aac7e))
- **language-server:** Recover embedded authoring records ([a09f2ff9](https://github.com/thedannywahl/cssdoc/commit/a09f2ff9))
- **embedded:** Report unfinished host doc comments ([3156eec8](https://github.com/thedannywahl/cssdoc/commit/3156eec8))
- **docs:** Check links and forward dev flags ([aaac1a9c](https://github.com/thedannywahl/cssdoc/commit/aaac1a9c))
- **docs:** Restrict search indexing to current release ([ec0e25be](https://github.com/thedannywahl/cssdoc/commit/ec0e25be))
- **docs:** Reject live root aliases in snapshots ([07af9618](https://github.com/thedannywahl/cssdoc/commit/07af9618))
- **docs:** Keep published regex readme fence-free ([74f1aac9](https://github.com/thedannywahl/cssdoc/commit/74f1aac9))
- **docs:** Restore workspace verification gates ([b58ec9fb](https://github.com/thedannywahl/cssdoc/commit/b58ec9fb))
- **docs:** Load snapshot plugin in native node ([d1c9f404](https://github.com/thedannywahl/cssdoc/commit/d1c9f404))
- **docs:** Retire playgrounds when versions are archived ([f6d85953](https://github.com/thedannywahl/cssdoc/commit/f6d85953))
- **docs:** Close docs-site review gaps ([16f07e50](https://github.com/thedannywahl/cssdoc/commit/16f07e50))
- **eslint:** Keep valid-custom-properties from crashing on unparsable CSS ([55241523](https://github.com/thedannywahl/cssdoc/commit/55241523))
- **language-server:** Apply pushed settings for clients without configuration requests ([3fcdea4e](https://github.com/thedannywahl/cssdoc/commit/3fcdea4e))
- **providers:** Validate auto against property syntax ([4eec5ffb](https://github.com/thedannywahl/cssdoc/commit/4eec5ffb))
- **lint:** Check unknown-custom-property against ruleOptions.propertyNamespaces ([fd25260d](https://github.com/thedannywahl/cssdoc/commit/fd25260d))
- **core:** Keep core/lite off css-tree's lexer ([f6dd1de2](https://github.com/thedannywahl/cssdoc/commit/f6dd1de2))
- **vscode:** Alias css-tree/utils to the bundled css-tree entry ([adf74a91](https://github.com/thedannywahl/cssdoc/commit/adf74a91))
- **providers:** Keep css-tree's url grammar and accept relative color everywhere ([6ec7a98b](https://github.com/thedannywahl/cssdoc/commit/6ec7a98b))
- **providers:** Skip every substitution function, including escaped names ([25db2687](https://github.com/thedannywahl/cssdoc/commit/25db2687))
- **providers:** Skip mismatches the lexer can't judge ([22baa6bc](https://github.com/thedannywahl/cssdoc/commit/22baa6bc))
- **providers:** Give each color function its own relative color channels ([9c33b7bd](https://github.com/thedannywahl/cssdoc/commit/9c33b7bd))
- **providers:** Keep spec links for the parts of url ([37dd95c9](https://github.com/thedannywahl/cssdoc/commit/37dd95c9))
- **core:** Preserve remark privacy and section ownership ([dcbb14ad](https://github.com/thedannywahl/cssdoc/commit/dcbb14ad))
- **index:** Hide private relationship targets in public models ([17f5acdf](https://github.com/thedannywahl/cssdoc/commit/17f5acdf))
- **emitters:** Remove stale generated HTML and JSON pages ([800d2950](https://github.com/thedannywahl/cssdoc/commit/800d2950))
- **emitters:** Hide unverified single-record link targets ([f04f1f05](https://github.com/thedannywahl/cssdoc/commit/f04f1f05))
- **core:** Parse prose dividers in text headers ([2b696cd3](https://github.com/thedannywahl/cssdoc/commit/2b696cd3))
- Preserve leading BOMs across parsing and migration ([7b93bc40](https://github.com/thedannywahl/cssdoc/commit/7b93bc40))
- **core:** Preserve unframed comment content ([00a7bf9b](https://github.com/thedannywahl/cssdoc/commit/00a7bf9b))
- **core:** Preserve deprecation replacement and guidance ([21074553](https://github.com/thedannywahl/cssdoc/commit/21074553))
- **core:** Parse membership reference headers ([22c592a2](https://github.com/thedannywahl/cssdoc/commit/22c592a2))
- **core:** Resolve local inheritance references ([4b5cede8](https://github.com/thedannywahl/cssdoc/commit/4b5cede8))
- **core:** Honor stylesheet-wide property registrations ([5700118e](https://github.com/thedannywahl/cssdoc/commit/5700118e))
- **syntax:** Highlight structure member tags ([1f2f4f61](https://github.com/thedannywahl/cssdoc/commit/1f2f4f61))
- **index:** Preflight portable output destinations ([6e9bf980](https://github.com/thedannywahl/cssdoc/commit/6e9bf980))
- **editor:** Support untitled and virtual documents ([f524d146](https://github.com/thedannywahl/cssdoc/commit/f524d146))
- **core:** Preserve code during prose mode inference ([4f342034](https://github.com/thedannywahl/cssdoc/commit/4f342034))
- **markdown:** Render public annotations by default ([fd61a3b6](https://github.com/thedannywahl/cssdoc/commit/fd61a3b6))
- **markdown:** Honor explicit member overrides ([8d87ac66](https://github.com/thedannywahl/cssdoc/commit/8d87ac66))
- **markdown:** Order custom remarks before related ([3723bcfb](https://github.com/thedannywahl/cssdoc/commit/3723bcfb))
- **markdown:** Protect Vue-sensitive code labels ([de9196e1](https://github.com/thedannywahl/cssdoc/commit/de9196e1))
- **json:** Include record paths in output index ([f58c7511](https://github.com/thedannywahl/cssdoc/commit/f58c7511))
- **emitters:** Render attribute state selectors ([5785dae2](https://github.com/thedannywahl/cssdoc/commit/5785dae2))
- **markdown:** Avoid unresolved fallback links ([86498ab5](https://github.com/thedannywahl/cssdoc/commit/86498ab5))
- **cli:** Report invalid configuration cleanly ([d5769922](https://github.com/thedannywahl/cssdoc/commit/d5769922))
- **config:** Prevent cross-drive override matches ([b460cee2](https://github.com/thedannywahl/cssdoc/commit/b460cee2))
- **migration:** Preserve committed writes and normalize paths ([b976014b](https://github.com/thedannywahl/cssdoc/commit/b976014b))
- **config:** Migrate safe single-parent configurations ([5cc2ddbd](https://github.com/thedannywahl/cssdoc/commit/5cc2ddbd))
- **providers:** Respect custom property boundaries ([5bd2a450](https://github.com/thedannywahl/cssdoc/commit/5bd2a450))
- **language-server:** Tokenize doc comments before highlighting ([4f0509eb](https://github.com/thedannywahl/cssdoc/commit/4f0509eb))
- **vscode:** Restrict comment formatting to edited blocks ([4b3656d0](https://github.com/thedannywahl/cssdoc/commit/4b3656d0))
- **language-server:** Refresh computed editor features ([9160d26e](https://github.com/thedannywahl/cssdoc/commit/9160d26e))
- **cli:** Remove unused direct index dependency ([43fe1192](https://github.com/thedannywahl/cssdoc/commit/43fe1192))
- **spec:** Align grammar with supported tag forms ([ddb4a8c4](https://github.com/thedannywahl/cssdoc/commit/ddb4a8c4))
- **textmate:** Stop highlighting positional private ([d6860170](https://github.com/thedannywahl/cssdoc/commit/d6860170))
- **release:** Report Marketplace publish failures ([3f35a3b3](https://github.com/thedannywahl/cssdoc/commit/3f35a3b3))
- **plugins:** Bound peer ranges to tested releases ([634ebac9](https://github.com/thedannywahl/cssdoc/commit/634ebac9))
- **textmate:** Suppress tags in indented code ([91a6002e](https://github.com/thedannywahl/cssdoc/commit/91a6002e))
- Preserve preview docs on stable patch releases ([f168a110](https://github.com/thedannywahl/cssdoc/commit/f168a110))
- Validate tag order remark kind names ([4ffda3fe](https://github.com/thedannywahl/cssdoc/commit/4ffda3fe))
- Deduplicate config migration issues ([bb2f4121](https://github.com/thedannywahl/cssdoc/commit/bb2f4121))
- Ship declaration map sources ([ad081cfb](https://github.com/thedannywahl/cssdoc/commit/ad081cfb))
- Share CodeMirror dependencies with consumers ([b11a194f](https://github.com/thedannywahl/cssdoc/commit/b11a194f))
- Declare package side effects ([a95dabc9](https://github.com/thedannywahl/cssdoc/commit/a95dabc9))
- Render portable design token descriptions ([2f7f9d9e](https://github.com/thedannywahl/cssdoc/commit/2f7f9d9e))
- Enforce versioned JSON model envelopes ([b3549f26](https://github.com/thedannywahl/cssdoc/commit/b3549f26))
- Highlight nested structure blocks ([39053c65](https://github.com/thedannywahl/cssdoc/commit/39053c65))
- Restrict cssdoc highlighting to comments ([d9106225](https://github.com/thedannywahl/cssdoc/commit/d9106225))
- Preserve reference scopes in effect diagnostics ([a35e9eba](https://github.com/thedannywahl/cssdoc/commit/a35e9eba))
- Resolve surface documentation by record kind ([fbe7f582](https://github.com/thedannywahl/cssdoc/commit/fbe7f582))
- Match surface prose by canonical prelude ([3ad03b99](https://github.com/thedannywahl/cssdoc/commit/3ad03b99))
- Report unknown reference providers ([cbce0a5f](https://github.com/thedannywahl/cssdoc/commit/cbce0a5f))
- Keep migration reports within frozen vocabulary ([0c226900](https://github.com/thedannywahl/cssdoc/commit/0c226900))
- Report legacy inherited configurations ([d929e629](https://github.com/thedannywahl/cssdoc/commit/d929e629))
- Preserve conflicting child membership claims ([192e1210](https://github.com/thedannywahl/cssdoc/commit/192e1210))
- Keep section option documentation resolvable ([c6dc15d4](https://github.com/thedannywahl/cssdoc/commit/c6dc15d4))
- **core:** Preserve repeated parent membership claims ([a5298b93](https://github.com/thedannywahl/cssdoc/commit/a5298b93))
- **providers:** Coalesce repeated membership diagnostics ([e2018892](https://github.com/thedannywahl/cssdoc/commit/e2018892))
- **core:** Share selector parsing with lite ([b6f18678](https://github.com/thedannywahl/cssdoc/commit/b6f18678))
- **vscode:** Bundle the selector parser entry ([5cc97056](https://github.com/thedannywahl/cssdoc/commit/5cc97056))
- **docs:** Render imported diagnostic examples without offset drift ([fd6f773a](https://github.com/thedannywahl/cssdoc/commit/fd6f773a))
- **docs:** Split search indexes without dropping content ([6cee06b6](https://github.com/thedannywahl/cssdoc/commit/6cee06b6))
- **coverage:** Align staged and CI source collection ([7f945df4](https://github.com/thedannywahl/cssdoc/commit/7f945df4))
- **language-server:** Normalize relative watcher patterns ([d3167789](https://github.com/thedannywahl/cssdoc/commit/d3167789))
- **release:** Isolate model schema generation ([5c0dace4](https://github.com/thedannywahl/cssdoc/commit/5c0dace4))

### 💅 Refactors

- **core:** Compose framing pattern from regex tiers ([0d401f70](https://github.com/thedannywahl/cssdoc/commit/0d401f70))
- **core:** Use tiered comment delimiters ([d2f8e009](https://github.com/thedannywahl/cssdoc/commit/d2f8e009))
- **core:** Scope framing patterns locally ([d9c54cd0](https://github.com/thedannywahl/cssdoc/commit/d9c54cd0))
- **core:** Remove legacy framing mode ([6e6f4f59](https://github.com/thedannywahl/cssdoc/commit/6e6f4f59))
- **core:** Retain source ranges for doc blocks ([1fd1c921](https://github.com/thedannywahl/cssdoc/commit/1fd1c921))
- Reuse shared prose character patterns ([5623e418](https://github.com/thedannywahl/cssdoc/commit/5623e418))
- Sanitize HTML prose with hast ([7fb5ae62](https://github.com/thedannywahl/cssdoc/commit/7fb5ae62))
- Share code-aware inline scanning ([de94d478](https://github.com/thedannywahl/cssdoc/commit/de94d478))
- Share parsed header ranges across prose paths ([9ab3a7ca](https://github.com/thedannywahl/cssdoc/commit/9ab3a7ca))
- **lint:** Prefer native import.meta paths ([92bfe165](https://github.com/thedannywahl/cssdoc/commit/92bfe165))
- **lint:** Prefer flat for array flattening ([ace03df5](https://github.com/thedannywahl/cssdoc/commit/ace03df5))
- **lint:** Improve repeated membership checks ([2bc00a7b](https://github.com/thedannywahl/cssdoc/commit/2bc00a7b))
- **lint:** Prefer replaceAll for global replacements ([992872b5](https://github.com/thedannywahl/cssdoc/commit/992872b5))
- **lint:** Make return paths explicit ([7617bcaf](https://github.com/thedannywahl/cssdoc/commit/7617bcaf))
- **lint:** Check template interpolation types ([406cb6c0](https://github.com/thedannywahl/cssdoc/commit/406cb6c0))
- **lint:** Make iterator callback arguments explicit ([931cc5d7](https://github.com/thedannywahl/cssdoc/commit/931cc5d7))
- **lint:** Use Unicode code point APIs ([7c32ba09](https://github.com/thedannywahl/cssdoc/commit/7c32ba09))
- **lint:** Prefer safe nullish defaults ([05db035d](https://github.com/thedannywahl/cssdoc/commit/05db035d))
- **lint:** Use Promise.withResolvers for event replies ([ac3c13fe](https://github.com/thedannywahl/cssdoc/commit/ac3c13fe))
- **lint:** Prefer await for asynchronous control flow ([74d622b3](https://github.com/thedannywahl/cssdoc/commit/74d622b3))
- **lint:** Remove redundant type assertions ([94202c43](https://github.com/thedannywahl/cssdoc/commit/94202c43))
- **lint:** Use TypeError for invalid input types ([2a4ac6d7](https://github.com/thedannywahl/cssdoc/commit/2a4ac6d7))
- **lint:** Use at for end-relative array access ([c677374f](https://github.com/thedannywahl/cssdoc/commit/c677374f))
- **lint:** Coerce validated numeric references with Number ([62e62a93](https://github.com/thedannywahl/cssdoc/commit/62e62a93))
- **lint:** Use explicit search-index sentinels ([17737857](https://github.com/thedannywahl/cssdoc/commit/17737857))
- **lint:** Hoist independent production helpers ([923277cc](https://github.com/thedannywahl/cssdoc/commit/923277cc))
- **lint:** Enforce callback parameter variance ([8674d81a](https://github.com/thedannywahl/cssdoc/commit/8674d81a))
- **lint:** Execute nonglobal regex matches directly ([e9213487](https://github.com/thedannywahl/cssdoc/commit/e9213487))
- **lint:** Use raw templates for literal backslashes ([d85a6ce8](https://github.com/thedannywahl/cssdoc/commit/d85a6ce8))
- **lint:** Make collection predicates explicit ([17d1d4b5](https://github.com/thedannywahl/cssdoc/commit/17d1d4b5))
- **lint:** Combine redundant nested guards ([ed3b88db](https://github.com/thedannywahl/cssdoc/commit/ed3b88db))
- **lint:** Group adjacent collection writes ([4dfb82a9](https://github.com/thedannywahl/cssdoc/commit/4dfb82a9))
- **lint:** Simplify operand-preserving fallbacks ([70d45fe2](https://github.com/thedannywahl/cssdoc/commit/70d45fe2))
- **lint:** Let CLI error output drain before exiting ([90dfccb6](https://github.com/thedannywahl/cssdoc/commit/90dfccb6))
- **lint:** Spread simple iterable copies ([1d231c86](https://github.com/thedannywahl/cssdoc/commit/1d231c86))
- **core:** Derive model validation and JSON schemas from ArkType ([2c9d1525](https://github.com/thedannywahl/cssdoc/commit/2c9d1525))
- **lint:** Enforce safe model-layer type narrowing ([513ad779](https://github.com/thedannywahl/cssdoc/commit/513ad779))
- **lint:** Enforce safe type narrowing workspace-wide ([2c998238](https://github.com/thedannywahl/cssdoc/commit/2c998238))
- **lint:** Reject unnecessary generic parameters ([de5e5c3e](https://github.com/thedannywahl/cssdoc/commit/de5e5c3e))
- **lint:** Reject misleading empty object types ([1b8a35df](https://github.com/thedannywahl/cssdoc/commit/1b8a35df))
- **lint:** Simplify strict boolean comparisons ([ef8b395d](https://github.com/thedannywahl/cssdoc/commit/ef8b395d))
- **lint:** Standardize simple and complex array types ([07d1a356](https://github.com/thedannywahl/cssdoc/commit/07d1a356))
- **vscode:** Type-check browser examples separately ([772103f0](https://github.com/thedannywahl/cssdoc/commit/772103f0))
- Normalize literal spelling and error names ([e4e52939](https://github.com/thedannywahl/cssdoc/commit/e4e52939))
- **lint:** Finish remaining installed-rule evaluations ([b65bb371](https://github.com/thedannywahl/cssdoc/commit/b65bb371))
- **lint:** Enforce supported filename conventions ([09c821fa](https://github.com/thedannywahl/cssdoc/commit/09c821fa))
- **lint:** Evaluate and enable compatible Oxc rules ([f75f76ec](https://github.com/thedannywahl/cssdoc/commit/f75f76ec))
- **lint:** Keep switch blocks only for lexical scope ([a0c71bbf](https://github.com/thedannywahl/cssdoc/commit/a0c71bbf))
- **lint:** Promote verified runtime contract checks ([70c0d8b8](https://github.com/thedannywahl/cssdoc/commit/70c0d8b8))
- **lint:** Scope explicit JSX semantic checks ([4f674777](https://github.com/thedannywahl/cssdoc/commit/4f674777))
- **lint:** Reject undefined names in Node ESM scripts ([180ae7ea](https://github.com/thedannywahl/cssdoc/commit/180ae7ea))
- **lint:** Keep variable declarations separate ([c267adc7](https://github.com/thedannywahl/cssdoc/commit/c267adc7))
- **lint:** Evaluate every e18e rule and enable compatible checks ([4d225c52](https://github.com/thedannywahl/cssdoc/commit/4d225c52))
- **regex:** ⚠️  Replace ArkRegex with native declarations ([cceb058c](https://github.com/thedannywahl/cssdoc/commit/cceb058c))
- **regex:** Group capture assertion lint exceptions ([8af156f7](https://github.com/thedannywahl/cssdoc/commit/8af156f7))
- **lint:** Bound suppression groups throughout the workspace ([c05e41f8](https://github.com/thedannywahl/cssdoc/commit/c05e41f8))
- **fallow:** Remove redundant dependencies and the unused regex barrel ([effe5bf7](https://github.com/thedannywahl/cssdoc/commit/effe5bf7))
- **fallow:** Close private surfaces and separate the CLI program ([0332297e](https://github.com/thedannywahl/cssdoc/commit/0332297e))
- **fallow:** Enforce public package and core layer boundaries ([b61ce7d3](https://github.com/thedannywahl/cssdoc/commit/b61ce7d3))
- **fallow:** Share model and rendering pipelines while preserving source contracts ([60370a90](https://github.com/thedannywahl/cssdoc/commit/60370a90))
- **fallow:** Split canonical grammar dispatch into typed handlers ([1460c217](https://github.com/thedannywahl/cssdoc/commit/1460c217))
- **fallow:** Make grammar phase and structure cursor ownership explicit ([00ab070d](https://github.com/thedannywahl/cssdoc/commit/00ab070d))
- **fallow:** Separate AST-to-model merge and assembly phases ([e81501d8](https://github.com/thedannywahl/cssdoc/commit/e81501d8))
- **fallow:** Make AST traversal scope and prose ownership explicit ([17b5a815](https://github.com/thedannywahl/cssdoc/commit/17b5a815))
- **fallow:** Bound core scanners and share lexical boundaries ([2f444f6d](https://github.com/thedannywahl/cssdoc/commit/2f444f6d))
- **fallow:** Phase index resolution and provider aspects ([e30f73c7](https://github.com/thedannywahl/cssdoc/commit/e30f73c7))
- **fallow:** Simplify output assembly and rendering ([0a3215c7](https://github.com/thedannywahl/cssdoc/commit/0a3215c7))
- **fallow:** Bound tooling and playground phases ([9a8f6a85](https://github.com/thedannywahl/cssdoc/commit/9a8f6a85))
- **fallow:** Clear production length and control-flow warnings ([d0aa3f01](https://github.com/thedannywahl/cssdoc/commit/d0aa3f01))
- **core:** Simplify doc comment block scanning ([7539f1c1](https://github.com/thedannywahl/cssdoc/commit/7539f1c1))
- **core:** Simplify Markdown boundary state ([d4df9e84](https://github.com/thedannywahl/cssdoc/commit/d4df9e84))
- **index:** Split selector reference normalization ([32b82e2b](https://github.com/thedannywahl/cssdoc/commit/32b82e2b))
- Reduce Stage 7 complexity blockers ([0329e2f5](https://github.com/thedannywahl/cssdoc/commit/0329e2f5))
- Reduce Mermaid complexity blockers ([582ac286](https://github.com/thedannywahl/cssdoc/commit/582ac286))
- Reduce Markdown link complexity blockers ([fdef84db](https://github.com/thedannywahl/cssdoc/commit/fdef84db))
- Reduce prose URL complexity blockers ([2cb631d9](https://github.com/thedannywahl/cssdoc/commit/2cb631d9))
- Reduce prose configuration complexity blockers ([12a5fbc7](https://github.com/thedannywahl/cssdoc/commit/12a5fbc7))
- Reduce entry assembly complexity blockers ([8c6726c4](https://github.com/thedannywahl/cssdoc/commit/8c6726c4))
- Reduce structure boundary complexity blockers ([40d41a6e](https://github.com/thedannywahl/cssdoc/commit/40d41a6e))
- Reduce comment framing complexity blockers ([68a85a9d](https://github.com/thedannywahl/cssdoc/commit/68a85a9d))
- Reduce modifier complexity blockers ([125adc21](https://github.com/thedannywahl/cssdoc/commit/125adc21))
- Reduce Markdown status rendering complexity ([3c67eb38](https://github.com/thedannywahl/cssdoc/commit/3c67eb38))
- Reduce Markdown renderer complexity blockers ([eb1b20d3](https://github.com/thedannywahl/cssdoc/commit/eb1b20d3))
- Reduce Markdown structure complexity blockers ([b25dc9a7](https://github.com/thedannywahl/cssdoc/commit/b25dc9a7))
- **markdown:** Split rendering complexity hotspots ([5611bf10](https://github.com/thedannywahl/cssdoc/commit/5611bf10))
- **eslint:** Decompose rule visitors ([c2a1d2d1](https://github.com/thedannywahl/cssdoc/commit/c2a1d2d1))
- **providers:** Split measured aspect hotspots ([279c8056](https://github.com/thedannywahl/cssdoc/commit/279c8056))
- **regex:** Split local capture discovery ([341ecb0c](https://github.com/thedannywahl/cssdoc/commit/341ecb0c))
- **markdown:** Split build lookup passes ([e3168e25](https://github.com/thedannywahl/cssdoc/commit/e3168e25))
- **html:** Split page composition and sanitization ([156a6a67](https://github.com/thedannywahl/cssdoc/commit/156a6a67))
- **embedded:** Split source scanning helpers ([e4fd155b](https://github.com/thedannywahl/cssdoc/commit/e4fd155b))
- **index:** Split source span collection ([180d13e6](https://github.com/thedannywahl/cssdoc/commit/180d13e6))
- **core:** Split parser collection paths ([ac659916](https://github.com/thedannywahl/cssdoc/commit/ac659916))
- **language-server:** Split service complexity hotspots ([93aef134](https://github.com/thedannywahl/cssdoc/commit/93aef134))
- **regex:** Split dimension fragment validation ([a691d41f](https://github.com/thedannywahl/cssdoc/commit/a691d41f))
- **config:** Separate JSON parsing and validation ([a57d7714](https://github.com/thedannywahl/cssdoc/commit/a57d7714))
- **core:** Split private link projection ([fd458997](https://github.com/thedannywahl/cssdoc/commit/fd458997))
- **markdown:** Split prose code escaping ([fc3d9f4e](https://github.com/thedannywahl/cssdoc/commit/fc3d9f4e))
- **providers:** Split inline tag highlighting ([a08e9e94](https://github.com/thedannywahl/cssdoc/commit/a08e9e94))
- **language-server:** Split workspace discovery ([4c4e3842](https://github.com/thedannywahl/cssdoc/commit/4c4e3842))
- **llms:** Split modifier metadata rendering ([e80b29b5](https://github.com/thedannywahl/cssdoc/commit/e80b29b5))
- **cli:** Split pretty output formatting ([128e47dc](https://github.com/thedannywahl/cssdoc/commit/128e47dc))
- **codemirror:** Split highlight role mapping ([b90a1c59](https://github.com/thedannywahl/cssdoc/commit/b90a1c59))
- **grammarkdown:** Split constraint transitions ([5b8a2e7f](https://github.com/thedannywahl/cssdoc/commit/5b8a2e7f))
- **docs:** Split pattern reference loading ([0bb17a1e](https://github.com/thedannywahl/cssdoc/commit/0bb17a1e))
- **dtcg:** Split record and token mapping ([14ad7d4f](https://github.com/thedannywahl/cssdoc/commit/14ad7d4f))
- **cli:** Split interactive lint presentation ([f23c5452](https://github.com/thedannywahl/cssdoc/commit/f23c5452))
- **language-server:** Split scope rebuild phases ([40bf9900](https://github.com/thedannywahl/cssdoc/commit/40bf9900))
- **docs:** Split playground member rows ([63e86445](https://github.com/thedannywahl/cssdoc/commit/63e86445))
- **docs:** Split declared property rows ([c45603c5](https://github.com/thedannywahl/cssdoc/commit/c45603c5))
- **docs:** Split playground view components ([3fed5bf0](https://github.com/thedannywahl/cssdoc/commit/3fed5bf0))
- Enhance type definitions and improve linting rules ([b0b08cef](https://github.com/thedannywahl/cssdoc/commit/b0b08cef))
- Consolidate Vite configuration into shared file ([5908457d](https://github.com/thedannywahl/cssdoc/commit/5908457d))
- **docs:** Simplify syntax type replacement ([53c48163](https://github.com/thedannywahl/cssdoc/commit/53c48163))
- Centralize existing diagnostic rule catalog ([645d4633](https://github.com/thedannywahl/cssdoc/commit/645d4633))
- **tooling:** Migrate workspace scripts to TypeScript ([ec3ddff6](https://github.com/thedannywahl/cssdoc/commit/ec3ddff6))
- **bench:** Simplify result validation and private types ([86dacc63](https://github.com/thedannywahl/cssdoc/commit/86dacc63))
- **cli:** Share journaled migration command registration ([07a2146a](https://github.com/thedannywahl/cssdoc/commit/07a2146a))
- **markdown:** Separate remark body rendering ([4a4b1398](https://github.com/thedannywahl/cssdoc/commit/4a4b1398))
- **core:** Share protected prose traversal ([4e8ea46a](https://github.com/thedannywahl/cssdoc/commit/4e8ea46a))
- **emitters:** Share record destination resolution ([8744e9e2](https://github.com/thedannywahl/cssdoc/commit/8744e9e2))
- **core:** Simplify grammar validation and share AST facts ([4e5f7737](https://github.com/thedannywahl/cssdoc/commit/4e5f7737))
- **index:** Share occurrence prose and source position handling ([e5f74c46](https://github.com/thedannywahl/cssdoc/commit/e5f74c46))
- **providers:** Share typed surface diagnostic traversal ([acba945b](https://github.com/thedannywahl/cssdoc/commit/acba945b))
- **config:** Simplify validated settings and journaled migrations ([f1287299](https://github.com/thedannywahl/cssdoc/commit/f1287299))
- **docs:** Share playground UI across pinned runtimes ([8bac3bec](https://github.com/thedannywahl/cssdoc/commit/8bac3bec))
- **markdown:** Separate per-section remark assembly ([918b4d34](https://github.com/thedannywahl/cssdoc/commit/918b4d34))
- **release:** Store version registry as JSONC ([de5422a8](https://github.com/thedannywahl/cssdoc/commit/de5422a8))
- **docs:** Separate current and preview source trees ([8c692978](https://github.com/thedannywahl/cssdoc/commit/8c692978))
- **core:** Share selector normalization with index ([fa854954](https://github.com/thedannywahl/cssdoc/commit/fa854954))
- **core:** Remove obsolete relationship parser ([675077c2](https://github.com/thedannywahl/cssdoc/commit/675077c2))
- **core:** Share selector header processing ([7f34691f](https://github.com/thedannywahl/cssdoc/commit/7f34691f))
- **config:** Move migration to dedicated entry ([55e44bca](https://github.com/thedannywahl/cssdoc/commit/55e44bca))
- **core:** Centralize legacy rule mappings ([a52fdb25](https://github.com/thedannywahl/cssdoc/commit/a52fdb25))
- **providers:** Reuse inheritance graph for cycles ([0d4cb6e6](https://github.com/thedannywahl/cssdoc/commit/0d4cb6e6))
- **core:** Extract documentation inheritance merging ([dbda98a7](https://github.com/thedannywahl/cssdoc/commit/dbda98a7))
- **providers:** Tokenize scoped directive entries ([a8c18cb3](https://github.com/thedannywahl/cssdoc/commit/a8c18cb3))
- **lint-core:** Share file lint policy resolution ([5a5cd2e7](https://github.com/thedannywahl/cssdoc/commit/5a5cd2e7))
- **language-server:** Share authoring lint pipeline ([903e6b53](https://github.com/thedannywahl/cssdoc/commit/903e6b53))
- **codemirror:** Share provider highlighting ([65912a2d](https://github.com/thedannywahl/cssdoc/commit/65912a2d))
- **config:** Confine legacy rule mappings to migration ([2e62d0c1](https://github.com/thedannywahl/cssdoc/commit/2e62d0c1))
- **config:** Read legacy summaries from source ([d56de356](https://github.com/thedannywahl/cssdoc/commit/d56de356))
- Share project-shaped documentation examples ([749f4183](https://github.com/thedannywahl/cssdoc/commit/749f4183))
- **docs:** Load historical presets from version registry ([c11121d4](https://github.com/thedannywahl/cssdoc/commit/c11121d4))
- **embedded:** Isolate escaped backtick predicate ([3e6fc0f5](https://github.com/thedannywahl/cssdoc/commit/3e6fc0f5))
- **parser:** Share fenced code scanning ([58224880](https://github.com/thedannywahl/cssdoc/commit/58224880))
- **config:** Share string map reset semantics ([9dfd4fdc](https://github.com/thedannywahl/cssdoc/commit/9dfd4fdc))
- **config:** Unify optional setting resets ([c6d233da](https://github.com/thedannywahl/cssdoc/commit/c6d233da))
- **config:** Declare layered field merge policies ([1d84fc70](https://github.com/thedannywahl/cssdoc/commit/1d84fc70))
- **parser:** Reuse scanned header boundaries ([9339d50e](https://github.com/thedannywahl/cssdoc/commit/9339d50e))
- **emitters:** Share render projection policy ([57a4a31f](https://github.com/thedannywahl/cssdoc/commit/57a4a31f))
- **index:** Share modifier remark span handling ([d7762f56](https://github.com/thedannywahl/cssdoc/commit/d7762f56))
- **config:** Reuse migration settings traversal ([a0db2386](https://github.com/thedannywahl/cssdoc/commit/a0db2386))
- **emitters:** Share modifier relationship formatting ([889fc602](https://github.com/thedannywahl/cssdoc/commit/889fc602))
- **config:** Share nullable settings merger ([db840f55](https://github.com/thedannywahl/cssdoc/commit/db840f55))
- **emitters:** Share project input selection ([8cb0b970](https://github.com/thedannywahl/cssdoc/commit/8cb0b970))
- **cli:** Share migration report output ([d392e646](https://github.com/thedannywahl/cssdoc/commit/d392e646))
- Simplify feedback quality gate hotspots ([afae391d](https://github.com/thedannywahl/cssdoc/commit/afae391d))
- **regex:** Split tier zero punctuation primitives ([52a65f1c](https://github.com/thedannywahl/cssdoc/commit/52a65f1c))
- **html:** Extract standalone document rendering ([64ec82c4](https://github.com/thedannywahl/cssdoc/commit/64ec82c4))
- **core:** Separate selector and query normalization ([30dfcd25](https://github.com/thedannywahl/cssdoc/commit/30dfcd25))
- **providers:** Extract selector matching helpers ([15eb760c](https://github.com/thedannywahl/cssdoc/commit/15eb760c))
- **providers:** Separate consumer usage checks ([5b76c5db](https://github.com/thedannywahl/cssdoc/commit/5b76c5db))
- **providers:** Extract class part diagnostics ([54dd9eb7](https://github.com/thedannywahl/cssdoc/commit/54dd9eb7))
- **providers:** Extract record diagnostic context ([dae5e5a7](https://github.com/thedannywahl/cssdoc/commit/dae5e5a7))
- **providers:** Extract structure diagnostics ([22b26899](https://github.com/thedannywahl/cssdoc/commit/22b26899))
- **providers:** Extract hover formatting helpers ([7342ea56](https://github.com/thedannywahl/cssdoc/commit/7342ea56))
- **providers:** Extract record hover rendering ([17f61a9a](https://github.com/thedannywahl/cssdoc/commit/17f61a9a))
- **providers:** Extract surface diagnostics ([fc9d4e8e](https://github.com/thedannywahl/cssdoc/commit/fc9d4e8e))
- **providers:** Extract modifier aspect ([4b8c3a1d](https://github.com/thedannywahl/cssdoc/commit/4b8c3a1d))
- **providers:** Extract record relationships ([679be0b3](https://github.com/thedannywahl/cssdoc/commit/679be0b3))
- **providers:** Separate modifier relationships ([be1cca61](https://github.com/thedannywahl/cssdoc/commit/be1cca61))
- **providers:** Extract grammar diagnostics ([6820e771](https://github.com/thedannywahl/cssdoc/commit/6820e771))
- **providers:** Separate surface diagnostics ([b9752c1c](https://github.com/thedannywahl/cssdoc/commit/b9752c1c))
- **providers:** Separate provider operations ([faa14830](https://github.com/thedannywahl/cssdoc/commit/faa14830))
- **config:** Extract migration report handling ([87f8f54b](https://github.com/thedannywahl/cssdoc/commit/87f8f54b))
- **config:** Extract migration JSONC helpers ([2d2e4527](https://github.com/thedannywahl/cssdoc/commit/2d2e4527))
- **config:** Extract migration rule mappings ([df0d6f1e](https://github.com/thedannywahl/cssdoc/commit/df0d6f1e))
- **config:** Extract config text migration ([0ce76a74](https://github.com/thedannywahl/cssdoc/commit/0ce76a74))
- **config:** Extract host config migration ([747a3ea0](https://github.com/thedannywahl/cssdoc/commit/747a3ea0))
- **config:** Extract pre-0.20 source migration ([d4d29395](https://github.com/thedannywahl/cssdoc/commit/d4d29395))
- **config:** Extract modifier source migration ([6fca40c8](https://github.com/thedannywahl/cssdoc/commit/6fca40c8))
- **config:** Extract member source migration ([6a03246b](https://github.com/thedannywahl/cssdoc/commit/6a03246b))
- **config:** Extract example source migration ([55f6683a](https://github.com/thedannywahl/cssdoc/commit/55f6683a))
- **config:** Extract directive rule migration ([d75e3355](https://github.com/thedannywahl/cssdoc/commit/d75e3355))
- **config:** Extract migration inheritance context ([9638a818](https://github.com/thedannywahl/cssdoc/commit/9638a818))
- **config:** Extract migration state IO ([d8ac7e2a](https://github.com/thedannywahl/cssdoc/commit/d8ac7e2a))
- **core:** Extract structure grammar parsing ([6e300466](https://github.com/thedannywahl/cssdoc/commit/6e300466))
- **core:** Extract grammar model types ([b1357eb4](https://github.com/thedannywahl/cssdoc/commit/b1357eb4))
- **core:** Extract example grammar handling ([238450e8](https://github.com/thedannywahl/cssdoc/commit/238450e8))
- **core:** Extract grammar header parsing ([4962d3c5](https://github.com/thedannywahl/cssdoc/commit/4962d3c5))
- **core:** Extract property grammar handling ([27748394](https://github.com/thedannywahl/cssdoc/commit/27748394))
- **core:** Move documentation inheritance resolution ([e4e30e37](https://github.com/thedannywahl/cssdoc/commit/e4e30e37))
- **core:** Extract scoped selector matching ([02b8a118](https://github.com/thedannywahl/cssdoc/commit/02b8a118))
- **core:** Extract CSS AST collectors ([a5de03db](https://github.com/thedannywahl/cssdoc/commit/a5de03db))
- **core:** Extract authored surface merging ([a0968a3f](https://github.com/thedannywahl/cssdoc/commit/a0968a3f))
- **language-server:** Extract semantic token helpers ([28207a8d](https://github.com/thedannywahl/cssdoc/commit/28207a8d))
- **language-server:** Extract selector lookup helpers ([73192906](https://github.com/thedannywahl/cssdoc/commit/73192906))
- **language-server:** Separate service types ([d0cd5122](https://github.com/thedannywahl/cssdoc/commit/d0cd5122))
- **language-server:** Extract usage scanning helpers ([e95665c9](https://github.com/thedannywahl/cssdoc/commit/e95665c9))
- **language-server:** Extract authoring completions ([b48b493c](https://github.com/thedannywahl/cssdoc/commit/b48b493c))
- **language-server:** Extract hover helpers ([e3b109d6](https://github.com/thedannywahl/cssdoc/commit/e3b109d6))
- **language-server:** Isolate usage diagnostics ([3d02a4f0](https://github.com/thedannywahl/cssdoc/commit/3d02a4f0))
- **language-server:** Isolate CSS diagnostics ([2f7fb752](https://github.com/thedannywahl/cssdoc/commit/2f7fb752))
- **language-server:** Isolate definition lookup ([b70dda8d](https://github.com/thedannywahl/cssdoc/commit/b70dda8d))
- **language-server:** Extract usage and inlay helpers ([7dc280c9](https://github.com/thedannywahl/cssdoc/commit/7dc280c9))
- **index:** Separate index model types ([d4570d98](https://github.com/thedannywahl/cssdoc/commit/d4570d98))
- **index:** Isolate CSS value analysis ([7c283b12](https://github.com/thedannywahl/cssdoc/commit/7c283b12))
- **index:** Extract authored tag tracking ([2e405083](https://github.com/thedannywahl/cssdoc/commit/2e405083))
- **index:** Separate source record collection ([f3cd778d](https://github.com/thedannywahl/cssdoc/commit/f3cd778d))
- **markdown:** Extract entry grouping ([dbdb855a](https://github.com/thedannywahl/cssdoc/commit/dbdb855a))
- **markdown:** Consolidate prose helpers ([902018e3](https://github.com/thedannywahl/cssdoc/commit/902018e3))
- **markdown:** Extract structure helpers ([bdd5bae9](https://github.com/thedannywahl/cssdoc/commit/bdd5bae9))
- **markdown:** Extract remarks rendering ([a88ebf9e](https://github.com/thedannywahl/cssdoc/commit/a88ebf9e))
- **markdown:** Isolate structure sections ([ca1017ce](https://github.com/thedannywahl/cssdoc/commit/ca1017ce))
- **markdown:** Isolate modifier rendering ([1f38c8e7](https://github.com/thedannywahl/cssdoc/commit/1f38c8e7))
- **config:** Extract config discovery ([3d3eda8c](https://github.com/thedannywahl/cssdoc/commit/3d3eda8c))
- **config:** Separate config types and validator ([fe634737](https://github.com/thedannywahl/cssdoc/commit/fe634737))
- **config:** Extract layered setting merges ([eb0fd77c](https://github.com/thedannywahl/cssdoc/commit/eb0fd77c))
- **config:** Isolate config text validation ([c81fd734](https://github.com/thedannywahl/cssdoc/commit/c81fd734))
- **config:** Isolate policy validation ([ecafab97](https://github.com/thedannywahl/cssdoc/commit/ecafab97))
- **config:** Isolate override policy helpers ([c6ed3aef](https://github.com/thedannywahl/cssdoc/commit/c6ed3aef))
- **index:** Isolate targeted modifier remarks ([50859555](https://github.com/thedannywahl/cssdoc/commit/50859555))
- **index:** Separate reference contracts ([9ca36cc6](https://github.com/thedannywahl/cssdoc/commit/9ca36cc6))
- **language-server:** Separate feature handlers ([d02f271c](https://github.com/thedannywahl/cssdoc/commit/d02f271c))
- **language-server:** Isolate watcher patterns ([263fd924](https://github.com/thedannywahl/cssdoc/commit/263fd924))
- **language-server:** Isolate watcher change classification ([f246bf5e](https://github.com/thedannywahl/cssdoc/commit/f246bf5e))
- **language-server:** Isolate scope construction ([01c5e8fe](https://github.com/thedannywahl/cssdoc/commit/01c5e8fe))
- **embedded:** Isolate class usage scanning ([8d4c2db7](https://github.com/thedannywahl/cssdoc/commit/8d4c2db7))
- **config:** Reuse migration record guard ([6fd60860](https://github.com/thedannywahl/cssdoc/commit/6fd60860))
- **markdown:** Keep prose sanitizer internal ([f6a3757a](https://github.com/thedannywahl/cssdoc/commit/f6a3757a))
- **language-server:** Share embedded authoring projection ([0c3f9848](https://github.com/thedannywahl/cssdoc/commit/0c3f9848))
- **index:** Mark PostCSS imports type-only ([07a4e16a](https://github.com/thedannywahl/cssdoc/commit/07a4e16a))
- **index:** Isolate snapshot projection ([06f524f2](https://github.com/thedannywahl/cssdoc/commit/06f524f2))
- **core:** Remove legacy property default field ([50b8f0c3](https://github.com/thedannywahl/cssdoc/commit/50b8f0c3))
- **regex:** Remove legacy modifier annotation pattern ([ad5b5580](https://github.com/thedannywahl/cssdoc/commit/ad5b5580))
- **core:** Remove legacy record prose fields ([292f20c7](https://github.com/thedannywahl/cssdoc/commit/292f20c7))
- **core:** Use kebab-case for custom media module ([ddfb93c1](https://github.com/thedannywahl/cssdoc/commit/ddfb93c1))
- **config:** Group project loader modules ([552fac55](https://github.com/thedannywahl/cssdoc/commit/552fac55))
- **config:** Group configuration modules ([ba81a6d8](https://github.com/thedannywahl/cssdoc/commit/ba81a6d8))
- **language-server:** Group server modules ([49b3bd54](https://github.com/thedannywahl/cssdoc/commit/49b3bd54))
- **language-server:** Split service utilities by role ([8843f7ae](https://github.com/thedannywahl/cssdoc/commit/8843f7ae))
- **language-server:** Group service modules ([eeb12c59](https://github.com/thedannywahl/cssdoc/commit/eeb12c59))
- **core:** Group prose modules ([29e5c75a](https://github.com/thedannywahl/cssdoc/commit/29e5c75a))
- **core:** Group grammar modules ([5b1cdd1d](https://github.com/thedannywahl/cssdoc/commit/5b1cdd1d))
- **core:** Group parser modules ([5328a84b](https://github.com/thedannywahl/cssdoc/commit/5328a84b))
- **providers:** Separate property and function aspects ([c13abb68](https://github.com/thedannywahl/cssdoc/commit/c13abb68))
- **eslint:** Separate adapter rule modules ([d361b978](https://github.com/thedannywahl/cssdoc/commit/d361b978))
- **language-server:** Keep position helper internal ([4dd55a50](https://github.com/thedannywahl/cssdoc/commit/4dd55a50))
- Consolidate feedback duplicate paths ([d1f862f2](https://github.com/thedannywahl/cssdoc/commit/d1f862f2))
- **docs:** Group data and version registry ([c5893bee](https://github.com/thedannywahl/cssdoc/commit/c5893bee))
- **docs:** Extract markdown configuration ([75f9c4d7](https://github.com/thedannywahl/cssdoc/commit/75f9c4d7))
- **docs:** Organize VitePress plugins ([ae6b3853](https://github.com/thedannywahl/cssdoc/commit/ae6b3853))
- **docs:** Extract page metadata configuration ([d5eddb87](https://github.com/thedannywahl/cssdoc/commit/d5eddb87))
- **docs:** Consolidate ambient types ([b913eb81](https://github.com/thedannywahl/cssdoc/commit/b913eb81))
- **docs:** Extract version configuration ([d3e26e08](https://github.com/thedannywahl/cssdoc/commit/d3e26e08))
- **docs:** Extract site head configuration ([cc00a71c](https://github.com/thedannywahl/cssdoc/commit/cc00a71c))
- **docs:** Extract theme and search configuration ([bbf6df31](https://github.com/thedannywahl/cssdoc/commit/bbf6df31))
- **docs:** Group theme styles ([d2ec120a](https://github.com/thedannywahl/cssdoc/commit/d2ec120a))
- **docs:** Group shared layout banner ([8421f4c1](https://github.com/thedannywahl/cssdoc/commit/8421f4c1))
- **docs:** Group playground model modules ([91ad5a9d](https://github.com/thedannywahl/cssdoc/commit/91ad5a9d))
- **docs:** Group playground components ([0eb07923](https://github.com/thedannywahl/cssdoc/commit/0eb07923))
- **docs:** Group workspace playground runtime ([d655853d](https://github.com/thedannywahl/cssdoc/commit/d655853d))
- **docs:** Retire archived playgrounds ([1212abce](https://github.com/thedannywahl/cssdoc/commit/1212abce))
- **docs:** Unify version banner layout ([b1306557](https://github.com/thedannywahl/cssdoc/commit/b1306557))
- **docs:** Rename current release tree ([33196d1c](https://github.com/thedannywahl/cssdoc/commit/33196d1c))
- **docs:** Discover archives with version plugin ([2afe3cdb](https://github.com/thedannywahl/cssdoc/commit/2afe3cdb))
- **docs:** Inline release example inputs ([b70e2090](https://github.com/thedannywahl/cssdoc/commit/b70e2090))
- **docs:** Stage current snapshots for promotion ([e450e48a](https://github.com/thedannywahl/cssdoc/commit/e450e48a))
- **docs:** Remove example paths from registry ([48f2eaa2](https://github.com/thedannywahl/cssdoc/commit/48f2eaa2))
- **docs:** Derive playground runtime from release ([750ae21f](https://github.com/thedannywahl/cssdoc/commit/750ae21f))
- **docs:** Derive version source paths ([06bd2b86](https://github.com/thedannywahl/cssdoc/commit/06bd2b86))
- **release:** Derive editor previews from git tags ([9ccede10](https://github.com/thedannywahl/cssdoc/commit/9ccede10))
- **release:** Record publication channel separately ([a19e0a51](https://github.com/thedannywahl/cssdoc/commit/a19e0a51))
- **release:** Derive next tag without docs registry ([8cd07b75](https://github.com/thedannywahl/cssdoc/commit/8cd07b75))
- **docs:** Organize guides and reference routes ([45d79c57](https://github.com/thedannywahl/cssdoc/commit/45d79c57))
- **docs:** Use version-aware navigation ([cf13e901](https://github.com/thedannywahl/cssdoc/commit/cf13e901))
- **language-server:** Move server capabilities into their own module ([fd356ae3](https://github.com/thedannywahl/cssdoc/commit/fd356ae3))
- Share migration retry handling ([40ab72b5](https://github.com/thedannywahl/cssdoc/commit/40ab72b5))
- Reuse strict migration report reader ([93fa839f](https://github.com/thedannywahl/cssdoc/commit/93fa839f))
- Rename docsVersions to siteDocsVersions for consistency ([9b962b30](https://github.com/thedannywahl/cssdoc/commit/9b962b30))
- **coverage:** Simplify source alias resolution ([41fa020d](https://github.com/thedannywahl/cssdoc/commit/41fa020d))
- **docs:** Simplify include detection ([6ce62ef0](https://github.com/thedannywahl/cssdoc/commit/6ce62ef0))
- **docs:** Separate API redirects ([7d54566b](https://github.com/thedannywahl/cssdoc/commit/7d54566b))
- **docs:** Simplify sidebar validation test ([edeb5eb9](https://github.com/thedannywahl/cssdoc/commit/edeb5eb9))
- **providers:** Simplify syntax validation ([06d959ba](https://github.com/thedannywahl/cssdoc/commit/06d959ba))
- **test:** Separate declaration map checks ([660567f4](https://github.com/thedannywahl/cssdoc/commit/660567f4))
- **test:** Separate package side-effect checks ([886d382a](https://github.com/thedannywahl/cssdoc/commit/886d382a))
- **test:** Isolate declaration smoke simulation ([6ed07d23](https://github.com/thedannywahl/cssdoc/commit/6ed07d23))
- **providers:** Separate authored diagnostics ([63d1a857](https://github.com/thedannywahl/cssdoc/commit/63d1a857))
- **providers:** Isolate fallback validation ([81d9d84d](https://github.com/thedannywahl/cssdoc/commit/81d9d84d))
- **docs:** Isolate frozen import validation ([78d16b25](https://github.com/thedannywahl/cssdoc/commit/78d16b25))
- **webref:** Separate grammar discovery steps ([09c50c4b](https://github.com/thedannywahl/cssdoc/commit/09c50c4b))
- **release:** Isolate promotion rollback ([36c3aed4](https://github.com/thedannywahl/cssdoc/commit/36c3aed4))
- **embedded:** Use native class match iteration ([767c5051](https://github.com/thedannywahl/cssdoc/commit/767c5051))

### 📖 Documentation

- Record 1.0 contract review fixtures ([051420e4](https://github.com/thedannywahl/cssdoc/commit/051420e4))
- Refine 1.0 contract and review fixtures ([b00a6b5d](https://github.com/thedannywahl/cssdoc/commit/b00a6b5d))
- Clarify remaining 1.0 contract decisions ([406105bb](https://github.com/thedannywahl/cssdoc/commit/406105bb))
- Move 1.0 contract out of public docs ([1d9bcf3d](https://github.com/thedannywahl/cssdoc/commit/1d9bcf3d))
- **lint:** Explain retained plugin rule exceptions ([ff2812fb](https://github.com/thedannywahl/cssdoc/commit/ff2812fb))
- **lint:** Record modernized rules and pending boundary reviews ([560b4d8d](https://github.com/thedannywahl/cssdoc/commit/560b4d8d))
- **lint:** Retain TypeScript void callback compatibility ([666cdb70](https://github.com/thedannywahl/cssdoc/commit/666cdb70))
- **lint:** Preserve explicit undefined return paths ([00064ad4](https://github.com/thedannywahl/cssdoc/commit/00064ad4))
- **lint:** Retain valid awaited-result and relative-URL syntax ([3c570258](https://github.com/thedannywahl/cssdoc/commit/3c570258))
- Document public parser and reference result members ([6d5e6f3f](https://github.com/thedannywahl/cssdoc/commit/6d5e6f3f))
- Record complete lint rule audit decisions ([0ae47b01](https://github.com/thedannywahl/cssdoc/commit/0ae47b01))
- **lint:** Record retained-rule option decisions ([6fb56a81](https://github.com/thedannywahl/cssdoc/commit/6fb56a81))
- **lint:** Clarify the e18e code-point rule decision ([1232648f](https://github.com/thedannywahl/cssdoc/commit/1232648f))
- **regex:** Document the narrowed exec signature ([ba858e79](https://github.com/thedannywahl/cssdoc/commit/ba858e79))
- **fallow:** Record pilot outcomes and explicit limitations ([5d55128c](https://github.com/thedannywahl/cssdoc/commit/5d55128c))
- **fallow:** Record Stage 7 baseline ([6e10cfde](https://github.com/thedannywahl/cssdoc/commit/6e10cfde))
- **spec:** Describe record header summaries ([87fb24ca](https://github.com/thedannywahl/cssdoc/commit/87fb24ca))
- **lint:** Describe planned 1.0 rules ([11cc6b20](https://github.com/thedannywahl/cssdoc/commit/11cc6b20))
- Remove out-of-workspace scan references ([5a5627b0](https://github.com/thedannywahl/cssdoc/commit/5a5627b0))
- **rules:** Clarify token description conflicts ([a16b0fa6](https://github.com/thedannywahl/cssdoc/commit/a16b0fa6))
- Document CSS state surface checks ([10322ab7](https://github.com/thedannywahl/cssdoc/commit/10322ab7))
- Clarify CSS state subject validation ([562fe338](https://github.com/thedannywahl/cssdoc/commit/562fe338))
- Migrate VS Code playground examples to 1.0 ([ae4c9dd0](https://github.com/thedannywahl/cssdoc/commit/ae4c9dd0))
- Align preview guides with 1.0 grammar ([fd138f11](https://github.com/thedannywahl/cssdoc/commit/fd138f11))
- **schema:** Clarify stable and preview schema publishing ([ea3b9276](https://github.com/thedannywahl/cssdoc/commit/ea3b9276))
- **config:** Clarify source discovery order ([415a274f](https://github.com/thedannywahl/cssdoc/commit/415a274f))
- **index:** Clarify unresolved link projection ([ef81f91e](https://github.com/thedannywahl/cssdoc/commit/ef81f91e))
- Use record-header summaries in editor examples ([3555cabb](https://github.com/thedannywahl/cssdoc/commit/3555cabb))
- **core:** Update grammar examples to record summaries ([a2815a5d](https://github.com/thedannywahl/cssdoc/commit/a2815a5d))
- Align lint references with 1.0 grammar ([4fc9f84e](https://github.com/thedannywahl/cssdoc/commit/4fc9f84e))
- Include the shared authoring scenario ([6a417c02](https://github.com/thedannywahl/cssdoc/commit/6a417c02))
- Show generated output for the shared example ([87a1e1f9](https://github.com/thedannywahl/cssdoc/commit/87a1e1f9))
- **guide:** Clarify private annotation references ([c3ec2a1c](https://github.com/thedannywahl/cssdoc/commit/c3ec2a1c))
- Add 1.0 migration guide ([b104aa86](https://github.com/thedannywahl/cssdoc/commit/b104aa86))
- Expand next integration guides ([db26af66](https://github.com/thedannywahl/cssdoc/commit/db26af66))
- Document CLI lint options ([345531db](https://github.com/thedannywahl/cssdoc/commit/345531db))
- Manage release links for package readmes ([22bce782](https://github.com/thedannywahl/cssdoc/commit/22bce782))
- Move regex authoring guide out of package readme ([bbfe5c05](https://github.com/thedannywahl/cssdoc/commit/bbfe5c05))
- Streamline config readme and update project guidance ([eed04166](https://github.com/thedannywahl/cssdoc/commit/eed04166))
- Move contributor guidance from root readme ([dd4e2ee6](https://github.com/thedannywahl/cssdoc/commit/dd4e2ee6))
- Streamline umbrella spec and stylelint readmes ([5103b3a4](https://github.com/thedannywahl/cssdoc/commit/5103b3a4))
- Streamline emitter and generator readmes ([1379310d](https://github.com/thedannywahl/cssdoc/commit/1379310d))
- Document syntax highlighting integrations ([1141a3dc](https://github.com/thedannywahl/cssdoc/commit/1141a3dc))
- Move model and provider guidance into guides ([676f58dc](https://github.com/thedannywahl/cssdoc/commit/676f58dc))
- Align editor setup with project sources ([b2d0b19e](https://github.com/thedannywahl/cssdoc/commit/b2d0b19e))
- Explain declaration bundle differences ([5788a4d2](https://github.com/thedannywahl/cssdoc/commit/5788a4d2))
- Correct eslint rule names in agent guide ([fcd849af](https://github.com/thedannywahl/cssdoc/commit/fcd849af))
- Clarify custom naming patterns ([068e6df2](https://github.com/thedannywahl/cssdoc/commit/068e6df2))
- **zed:** Link current language server reference ([2d72ba24](https://github.com/thedannywahl/cssdoc/commit/2d72ba24))
- Move contributor notes out of site ([59446d8b](https://github.com/thedannywahl/cssdoc/commit/59446d8b))
- Explain documentation package workflows ([06e177a2](https://github.com/thedannywahl/cssdoc/commit/06e177a2))
- **regex:** Separate user and contributor guidance ([25a2d92a](https://github.com/thedannywahl/cssdoc/commit/25a2d92a))
- **api:** Move package guidance into module documentation ([329af798](https://github.com/thedannywahl/cssdoc/commit/329af798))
- **examples:** Share guide scenarios as projects ([483372b8](https://github.com/thedannywahl/cssdoc/commit/483372b8))
- **examples:** Share configuration and generator scenarios ([62885dd9](https://github.com/thedannywahl/cssdoc/commit/62885dd9))
- Describe reorganized site and examples ([349b34bf](https://github.com/thedannywahl/cssdoc/commit/349b34bf))
- **contributing:** List the steps for adding a lint rule ([56c14ab2](https://github.com/thedannywahl/cssdoc/commit/56c14ab2))
- Complete workspace package map ([cf52879b](https://github.com/thedannywahl/cssdoc/commit/cf52879b))
- Include public subpaths in API reference ([ed380336](https://github.com/thedannywahl/cssdoc/commit/ed380336))
- State browser RegExp.escape requirement ([a6eec0d9](https://github.com/thedannywahl/cssdoc/commit/a6eec0d9))
- Rewrite beta guides and reference with shared examples ([d9297bcf](https://github.com/thedannywahl/cssdoc/commit/d9297bcf))
- **api:** Expand public contracts and internal invariants ([ea6f434e](https://github.com/thedannywahl/cssdoc/commit/ea6f434e))

### 📦 Build

- **vscode:** Target the bundled Node 24 runtime ([c1032b63](https://github.com/thedannywahl/cssdoc/commit/c1032b63))
- Hoist direct dependencies to pnpm catalog ([3df20830](https://github.com/thedannywahl/cssdoc/commit/3df20830))
- Split docs dependencies from package catalog ([524bfa97](https://github.com/thedannywahl/cssdoc/commit/524bfa97))
- Split root-only dependencies into catalog ([e50bed7a](https://github.com/thedannywahl/cssdoc/commit/e50bed7a))
- Remove redundant CodeMirror view override ([76a63fe9](https://github.com/thedannywahl/cssdoc/commit/76a63fe9))
- Deduplicate docs catalog entries ([c2931dd5](https://github.com/thedannywahl/cssdoc/commit/c2931dd5))
- Remove redundant Lezer common override ([a4270552](https://github.com/thedannywahl/cssdoc/commit/a4270552))
- Ratchet file length exceptions ([37c46718](https://github.com/thedannywahl/cssdoc/commit/37c46718))
- Enforce file length limits ([99eb87a7](https://github.com/thedannywahl/cssdoc/commit/99eb87a7))
- Exempt both webref packages from the release-age gate ([c7e3c35d](https://github.com/thedannywahl/cssdoc/commit/c7e3c35d))

### 🏡 Chore

- **fmt:** Enable sorting imports ([04e80d8b](https://github.com/thedannywahl/cssdoc/commit/04e80d8b))
- **lint:** Remediate suspicious warnings ([131cea4a](https://github.com/thedannywahl/cssdoc/commit/131cea4a))
- **lint:** Enable pedantic warnings ([bff10f02](https://github.com/thedannywahl/cssdoc/commit/bff10f02))
- **lint:** Enabled perf rules to 'warn' ([ea9b9233](https://github.com/thedannywahl/cssdoc/commit/ea9b9233))
- **lint:** Config styles to 'warn' ([f5126091](https://github.com/thedannywahl/cssdoc/commit/f5126091))
- **lint:** Remove redundant warning for prefer-importing-vitest-globals rule ([75efd444](https://github.com/thedannywahl/cssdoc/commit/75efd444))
- **lint:** Enable restriction to 'warn' ([c74fca7d](https://github.com/thedannywahl/cssdoc/commit/c74fca7d))
- **lint:** Update nursery rules to warn for control flow, imports, and Node ESM globals ([a6a0c9c7](https://github.com/thedannywahl/cssdoc/commit/a6a0c9c7))
- **lint:** Integrate eslint-plugin-regexp for regex linting and add related rules ([24b69b97](https://github.com/thedannywahl/cssdoc/commit/24b69b97))
- **lint:** Activate type-aware promise checks ([3d19c618](https://github.com/thedannywahl/cssdoc/commit/3d19c618))
- **lint:** Reject misused promises ([91642aa2](https://github.com/thedannywahl/cssdoc/commit/91642aa2))
- **lint:** Require exhaustive switches ([91c29637](https://github.com/thedannywahl/cssdoc/commit/91c29637))
- **lint:** Enforce consistent type imports ([8b6f8fd3](https://github.com/thedannywahl/cssdoc/commit/8b6f8fd3))
- **lint:** Reject unsafe TypeScript assignments ([8d5092d7](https://github.com/thedannywahl/cssdoc/commit/8d5092d7))
- **lint:** Reject unsafe TypeScript arguments ([4348135e](https://github.com/thedannywahl/cssdoc/commit/4348135e))
- **lint:** Reject unsafe TypeScript calls ([f2ce1818](https://github.com/thedannywahl/cssdoc/commit/f2ce1818))
- **lint:** Reject unsafe TypeScript member access ([32abc16b](https://github.com/thedannywahl/cssdoc/commit/32abc16b))
- **lint:** Reject unsafe TypeScript returns ([83a752fa](https://github.com/thedannywahl/cssdoc/commit/83a752fa))
- **lint:** Require Node import protocol ([5a6ec8b4](https://github.com/thedannywahl/cssdoc/commit/5a6ec8b4))
- **lint:** Prevent type-only import side effects ([8f56e85e](https://github.com/thedannywahl/cssdoc/commit/8f56e85e))
- **lint:** Reject unbound methods ([d6319c2f](https://github.com/thedannywahl/cssdoc/commit/d6319c2f))
- **lint:** Avoid redundant collection arguments ([ee47f0ff](https://github.com/thedannywahl/cssdoc/commit/ee47f0ff))
- **lint:** Avoid unnecessary template expressions ([c01e43de](https://github.com/thedannywahl/cssdoc/commit/c01e43de))
- **lint:** Prefer includes for existence checks ([18938368](https://github.com/thedannywahl/cssdoc/commit/18938368))
- **lint:** Check includes in JavaScript ([4cc710a6](https://github.com/thedannywahl/cssdoc/commit/4cc710a6))
- **lint:** Check builtin constructor usage ([9b0f25e0](https://github.com/thedannywahl/cssdoc/commit/9b0f25e0))
- **lint:** Avoid redundant spreads ([fce0d522](https://github.com/thedannywahl/cssdoc/commit/fce0d522))
- **lint:** Prefer direct array iteration ([61e266b0](https://github.com/thedannywahl/cssdoc/commit/61e266b0))
- **lint:** Allow explicit exported types ([38cdf8fb](https://github.com/thedannywahl/cssdoc/commit/38cdf8fb))
- **lint:** Remove redundant reference directive ([5e1922a6](https://github.com/thedannywahl/cssdoc/commit/5e1922a6))
- **lint:** Reject unsafe TypeScript suppressions ([56c795b7](https://github.com/thedannywahl/cssdoc/commit/56c795b7))
- **lint:** Reject TypeScript require imports ([85958413](https://github.com/thedannywahl/cssdoc/commit/85958413))
- **lint:** Document redundant require rule ([e256f9ce](https://github.com/thedannywahl/cssdoc/commit/e256f9ce))
- **lint:** Require explicit API boundary types ([67209b67](https://github.com/thedannywahl/cssdoc/commit/67209b67))
- **lint:** Reject misused spreads ([31dd7fce](https://github.com/thedannywahl/cssdoc/commit/31dd7fce))
- **lint:** Allow dynamic property removal ([dd78ce70](https://github.com/thedannywahl/cssdoc/commit/dd78ce70))
- **lint:** Allow explicit boolean comparisons ([a010506d](https://github.com/thedannywahl/cssdoc/commit/a010506d))
- **lint:** Allow mutable parameters ([ba5bc48c](https://github.com/thedannywahl/cssdoc/commit/ba5bc48c))
- **lint:** Allow idiomatic truthiness checks ([e424cfc7](https://github.com/thedannywahl/cssdoc/commit/e424cfc7))
- **lint:** Allow invariant assertions ([30d5571d](https://github.com/thedannywahl/cssdoc/commit/30d5571d))
- **lint:** Allow protocol null values ([f9428d3d](https://github.com/thedannywahl/cssdoc/commit/f9428d3d))
- **lint:** Allow array forEach callbacks ([0d0a8e92](https://github.com/thedannywahl/cssdoc/commit/0d0a8e92))
- **lint:** Allow concise switch cases ([fe79107e](https://github.com/thedannywahl/cssdoc/commit/fe79107e))
- **lint:** Allow in-place sorting ([a948907e](https://github.com/thedannywahl/cssdoc/commit/a948907e))
- **lint:** Allow in-place reversal ([cffa9afd](https://github.com/thedannywahl/cssdoc/commit/cffa9afd))
- **lint:** Allow inferred local return types ([4f16fe73](https://github.com/thedannywahl/cssdoc/commit/4f16fe73))
- **lint:** Reject explicit any types ([df257956](https://github.com/thedannywahl/cssdoc/commit/df257956))
- **lint:** Allow intentional empty object types ([40d1bccf](https://github.com/thedannywahl/cssdoc/commit/40d1bccf))
- **lint:** Permit empty component placeholders ([25ddb210](https://github.com/thedannywahl/cssdoc/commit/25ddb210))
- **lint:** Add Vue linting rules for documentation site ([0c60a05c](https://github.com/thedannywahl/cssdoc/commit/0c60a05c))
- **lint:** Reject accidental switch fallthrough ([77de58b9](https://github.com/thedannywahl/cssdoc/commit/77de58b9))
- **lint:** Reject unreachable loops ([c8da1bc7](https://github.com/thedannywahl/cssdoc/commit/c8da1bc7))
- **lint:** Reject useless assignments ([52d63f08](https://github.com/thedannywahl/cssdoc/commit/52d63f08))
- **lint:** Reject unsafe Function types ([d9d3b75b](https://github.com/thedannywahl/cssdoc/commit/d9d3b75b))
- **lint:** Reject unsafe enum assignments ([112422d3](https://github.com/thedannywahl/cssdoc/commit/112422d3))
- **lint:** Reject unsafe enum comparisons ([b40a482e](https://github.com/thedannywahl/cssdoc/commit/b40a482e))
- **lint:** Reject recursive accessors ([96108cde](https://github.com/thedannywahl/cssdoc/commit/96108cde))
- **lint:** Reject shared references in array fills ([c592c145](https://github.com/thedannywahl/cssdoc/commit/c592c145))
- **lint:** Require non-string sort comparators ([90db0017](https://github.com/thedannywahl/cssdoc/commit/90db0017))
- **lint:** Flag deprecated APIs ([db85ab5b](https://github.com/thedannywahl/cssdoc/commit/db85ab5b))
- **lint:** Flag confusing void expressions ([0e99e67a](https://github.com/thedannywahl/cssdoc/commit/0e99e67a))
- **lint:** Name default exports ([bcb2ac50](https://github.com/thedannywahl/cssdoc/commit/bcb2ac50))
- **lint:** Prefer catch for promise rejection ([e9e74ee2](https://github.com/thedannywahl/cssdoc/commit/e9e74ee2))
- **lint:** Require JSDoc parameter types in JavaScript ([7ea8067a](https://github.com/thedannywahl/cssdoc/commit/7ea8067a))
- **lint:** Require JSDoc return types in JavaScript ([11c4a3bf](https://github.com/thedannywahl/cssdoc/commit/11c4a3bf))
- **lint:** Require JSDoc exception types in JavaScript ([c36fc78a](https://github.com/thedannywahl/cssdoc/commit/c36fc78a))
- **lint:** Use consistent test declarations ([df65c336](https://github.com/thedannywahl/cssdoc/commit/df65c336))
- **lint:** Clarify type-only import syntax ([0c0fa0f0](https://github.com/thedannywahl/cssdoc/commit/0c0fa0f0))
- **lint:** Distinguish non-null assertions from type casts ([1f6bdba8](https://github.com/thedannywahl/cssdoc/commit/1f6bdba8))
- **lint:** Prefer native cloning and test emitted JSON directly ([94f7859f](https://github.com/thedannywahl/cssdoc/commit/94f7859f))
- **lint:** Keep default public accessibility implicit ([9a1d23bf](https://github.com/thedannywahl/cssdoc/commit/9a1d23bf))
- **lint:** Require async promise-owning declarations ([f284a58b](https://github.com/thedannywahl/cssdoc/commit/f284a58b))
- **lint:** Prefer ESM outside the bundled parser shim ([531cbc7b](https://github.com/thedannywahl/cssdoc/commit/531cbc7b))
- **lint:** Add the e18e plugin for rule evaluation ([65e41a9a](https://github.com/thedannywahl/cssdoc/commit/65e41a9a))
- **lint:** Add the official JSON language plugin ([1a78a39f](https://github.com/thedannywahl/cssdoc/commit/1a78a39f))
- **docs:** Add Markdown lint tooling ([07079e2c](https://github.com/thedannywahl/cssdoc/commit/07079e2c))
- **fallow:** Pin native analysis and record discovery baselines ([92b27be0](https://github.com/thedannywahl/cssdoc/commit/92b27be0))
- **fallow:** Require verified full and production dead-code checks ([69dcf0ee](https://github.com/thedannywahl/cssdoc/commit/69dcf0ee))
- **fallow:** Require the verified architecture gate ([7f6cf945](https://github.com/thedannywahl/cssdoc/commit/7f6cf945))
- **fallow:** Enforce reviewed exact and near clone budgets ([4c7edca7](https://github.com/thedannywahl/cssdoc/commit/4c7edca7))
- **fallow:** Define graph-only structural health policy ([c7fdd52a](https://github.com/thedannywahl/cssdoc/commit/c7fdd52a))
- **fallow:** Enforce structural health and complexity gates ([6d3b79ff](https://github.com/thedannywahl/cssdoc/commit/6d3b79ff))
- **fallow:** Rename config to jsonc ([3c7e11bd](https://github.com/thedannywahl/cssdoc/commit/3c7e11bd))
- **lint:** Add missing tsdoc statements. ([1f997f07](https://github.com/thedannywahl/cssdoc/commit/1f997f07))
- Update pnpm workspace dependencies and improve coverage script ([43be6dce](https://github.com/thedannywahl/cssdoc/commit/43be6dce))
- Update dependencies in pnpm-workspace.yaml ([d7ac0e44](https://github.com/thedannywahl/cssdoc/commit/d7ac0e44))
- Migrate to vitepress-plugin-banner ([3cb35006](https://github.com/thedannywahl/cssdoc/commit/3cb35006))
- **tooling:** Refresh reviewed Fallow clone fingerprints ([6fe1e801](https://github.com/thedannywahl/cssdoc/commit/6fe1e801))
- **docs:** Mark version snapshots as generated ([6c7ffb41](https://github.com/thedannywahl/cssdoc/commit/6c7ffb41))
- **tooling:** Align project quality boundaries ([35c80c71](https://github.com/thedannywahl/cssdoc/commit/35c80c71))
- **tooling:** Record reviewed clone boundaries ([dbe4b9bb](https://github.com/thedannywahl/cssdoc/commit/dbe4b9bb))
- Introduce advisory file length limits ([d199daea](https://github.com/thedannywahl/cssdoc/commit/d199daea))
- Guard file length policy consistency ([a013bd76](https://github.com/thedannywahl/cssdoc/commit/a013bd76))
- **stylelint:** Remove unused core dependency ([58cdf8bf](https://github.com/thedannywahl/cssdoc/commit/58cdf8bf))
- **packages:** Declare supported Node runtime ([ddbe1aa3](https://github.com/thedannywahl/cssdoc/commit/ddbe1aa3))
- Avoid internal deprecated grammar warnings ([ff161785](https://github.com/thedannywahl/cssdoc/commit/ff161785))
- Align quality checks with workspace usage ([21cd673e](https://github.com/thedannywahl/cssdoc/commit/21cd673e))
- Update dependencies in pnpm-workspace.yaml ([3ea5fa90](https://github.com/thedannywahl/cssdoc/commit/3ea5fa90))
- **lint:** Enable vitest/padding-around-all ([c4d15b62](https://github.com/thedannywahl/cssdoc/commit/c4d15b62))
- **lint:** Run oxlint ([8c1eaadb](https://github.com/thedannywahl/cssdoc/commit/8c1eaadb))
- Add lint-check patterns to .gitignore ([5cc29b72](https://github.com/thedannywahl/cssdoc/commit/5cc29b72))

### ✅ Tests

- Verify cross-mode scanner boundary parity ([e9c428b5](https://github.com/thedannywahl/cssdoc/commit/e9c428b5))
- Cover integrated embedded prose boundaries ([25fd6581](https://github.com/thedannywahl/cssdoc/commit/25fd6581))
- Cover incomplete private link lookups ([01bc540e](https://github.com/thedannywahl/cssdoc/commit/01bc540e))
- Add integrated embedded projection fixture ([2b29e36d](https://github.com/thedannywahl/cssdoc/commit/2b29e36d))
- Add public output safety matrix ([cdf9c5d5](https://github.com/thedannywahl/cssdoc/commit/cdf9c5d5))
- Finalize lite dependency audit ([645dce1b](https://github.com/thedannywahl/cssdoc/commit/645dce1b))
- Add phase two bundle gate ([d3062122](https://github.com/thedannywahl/cssdoc/commit/d3062122))
- **lint:** Require explicit boolean matchers ([bb4bf2d9](https://github.com/thedannywahl/cssdoc/commit/bb4bf2d9))
- **lint:** Use resolves for async assertions ([d2a46702](https://github.com/thedannywahl/cssdoc/commit/d2a46702))
- **fallow:** Clear fixture warnings and avoid stale module caches ([0039ddb0](https://github.com/thedannywahl/cssdoc/commit/0039ddb0))
- **fallow:** Scope regex mutation to literal fixtures ([2fe05c9b](https://github.com/thedannywahl/cssdoc/commit/2fe05c9b))
- **core:** Simplify CommonMark boundary traversal ([826932f8](https://github.com/thedannywahl/cssdoc/commit/826932f8))
- **spec:** Split pattern association checks ([2a38e485](https://github.com/thedannywahl/cssdoc/commit/2a38e485))
- **syntax:** Iterate TextMate include graphs ([d4be900b](https://github.com/thedannywahl/cssdoc/commit/d4be900b))
- **core:** Split packed-lite audit helpers ([dd7fa1ec](https://github.com/thedannywahl/cssdoc/commit/dd7fa1ec))
- **vscode:** Split smoke message handling ([3b239fa3](https://github.com/thedannywahl/cssdoc/commit/3b239fa3))
- **docs:** Cover playground and Mermaid components ([16e226eb](https://github.com/thedannywahl/cssdoc/commit/16e226eb))
- **generators:** Cover CEM and DTCG output cases ([1316580b](https://github.com/thedannywahl/cssdoc/commit/1316580b))
- **vscode-custom-data:** Cover optional and duplicate entries ([6f1d53c2](https://github.com/thedannywahl/cssdoc/commit/6f1d53c2))
- **core:** Cover example filtering and privacy projection ([440fc4d4](https://github.com/thedannywahl/cssdoc/commit/440fc4d4))
- **core:** Cover cardinality and prose helpers ([c9f073c9](https://github.com/thedannywahl/cssdoc/commit/c9f073c9))
- **providers:** Cover rule settings and plaintext hovers ([cd0b7fa4](https://github.com/thedannywahl/cssdoc/commit/cd0b7fa4))
- Cover compilation, visibility, and directives ([587000ff](https://github.com/thedannywahl/cssdoc/commit/587000ff))
- **coverage:** Exercise summary validation and grouping ([88b393d6](https://github.com/thedannywahl/cssdoc/commit/88b393d6))
- **tooling:** Cover coverage ratchet and benchmark reporting ([c2e82a3e](https://github.com/thedannywahl/cssdoc/commit/c2e82a3e))
- **core:** Cover model validation and CLI errors ([8b16b791](https://github.com/thedannywahl/cssdoc/commit/8b16b791))
- **core:** Cover malformed URLs and CSS dialect parsing ([26fa03f8](https://github.com/thedannywahl/cssdoc/commit/26fa03f8))
- **docs:** Cover build plugins and lint reference data ([3de19baf](https://github.com/thedannywahl/cssdoc/commit/3de19baf))
- **index:** Cover public model projection ([928c2152](https://github.com/thedannywahl/cssdoc/commit/928c2152))
- **release:** Cover Zed version and registry commands ([ed8b73e4](https://github.com/thedannywahl/cssdoc/commit/ed8b73e4))
- **typedoc:** Exercise renderer lifecycle ([8c915d34](https://github.com/thedannywahl/cssdoc/commit/8c915d34))
- **providers:** Cover facade completions and diagnostics ([11fd1281](https://github.com/thedannywahl/cssdoc/commit/11fd1281))
- **docs:** Cover non-chunk bundle assets ([39a19e98](https://github.com/thedannywahl/cssdoc/commit/39a19e98))
- **config:** Cover provider resolution policies ([52f0b657](https://github.com/thedannywahl/cssdoc/commit/52f0b657))
- **lsp:** Exercise source server over LSP streams ([6464dbe8](https://github.com/thedannywahl/cssdoc/commit/6464dbe8))
- **docs:** Cover generated documentation assets ([1132d3f3](https://github.com/thedannywahl/cssdoc/commit/1132d3f3))
- **vscode:** Cover marketplace icon generation ([99017b20](https://github.com/thedannywahl/cssdoc/commit/99017b20))
- **markdown:** Cover embedded and dialect builds ([de21faad](https://github.com/thedannywahl/cssdoc/commit/de21faad))
- **stylelint:** Cover secondary option validation ([9bb33515](https://github.com/thedannywahl/cssdoc/commit/9bb33515))
- **codemirror:** Exercise editor decorations and token categories ([f46d76cc](https://github.com/thedannywahl/cssdoc/commit/f46d76cc))
- **embedded:** Cover explicit automatic host detection ([0e1b44d6](https://github.com/thedannywahl/cssdoc/commit/0e1b44d6))
- **core:** Cover selective tag support configuration ([29f4a65c](https://github.com/thedannywahl/cssdoc/commit/29f4a65c))
- **lsp:** Validate client settings edge cases ([a1d74281](https://github.com/thedannywahl/cssdoc/commit/a1d74281))
- **core:** Cover full Markdown grammar operations ([ecef3654](https://github.com/thedannywahl/cssdoc/commit/ecef3654))
- **benchmarks:** Cover comparison validation and CLI ([75656808](https://github.com/thedannywahl/cssdoc/commit/75656808))
- **fallow:** Cover malformed health configuration ([c54f708c](https://github.com/thedannywahl/cssdoc/commit/c54f708c))
- **fallow:** Exercise staged audit wrapper failures ([bbecc66d](https://github.com/thedannywahl/cssdoc/commit/bbecc66d))
- **toolchain:** Verify merged package build settings ([095dc8cc](https://github.com/thedannywahl/cssdoc/commit/095dc8cc))
- **syntaxes:** Verify TextMate asset generation ([8d7d0148](https://github.com/thedannywahl/cssdoc/commit/8d7d0148))
- **vscode:** Exercise bundled css-tree shim ([b75d1e20](https://github.com/thedannywahl/cssdoc/commit/b75d1e20))
- **vscode:** Cover extension lifecycle and edit handling ([1a80ecb7](https://github.com/thedannywahl/cssdoc/commit/1a80ecb7))
- **vscode:** Verify language server bootstrap ([8cc85be4](https://github.com/thedannywahl/cssdoc/commit/8cc85be4))
- **core:** Verify model schema generation and drift ([a437e00d](https://github.com/thedannywahl/cssdoc/commit/a437e00d))
- **config:** Verify schema mirror drift and regeneration ([47eb7518](https://github.com/thedannywahl/cssdoc/commit/47eb7518))
- **cli:** Exercise published executable ([52bf6f02](https://github.com/thedannywahl/cssdoc/commit/52bf6f02))
- **toolchain:** Exercise conventional commit policy ([7fe614c5](https://github.com/thedannywahl/cssdoc/commit/7fe614c5))
- **cli:** Cover interactive prompts and runtime adapters ([d881f54a](https://github.com/thedannywahl/cssdoc/commit/d881f54a))
- **docs:** Exercise site metadata and Markdown transforms ([ec6f15e9](https://github.com/thedannywahl/cssdoc/commit/ec6f15e9))
- **docs:** Verify theme component registration ([fd404695](https://github.com/thedannywahl/cssdoc/commit/fd404695))
- **providers:** Cover unscoped and incomplete highlights ([c9ec54ae](https://github.com/thedannywahl/cssdoc/commit/c9ec54ae))
- **regex:** Cover shared capture contract validation ([67174a8c](https://github.com/thedannywahl/cssdoc/commit/67174a8c))
- **release:** Verify changelog hook behavior ([a8a39b7f](https://github.com/thedannywahl/cssdoc/commit/a8a39b7f))
- **toolchain:** Cover package type checks and cleanup ([ab841921](https://github.com/thedannywahl/cssdoc/commit/ab841921))
- **llms:** Cover digest facets and file output ([29cc6f6e](https://github.com/thedannywahl/cssdoc/commit/29cc6f6e))
- **html:** Cover rendered component facets ([484d86ee](https://github.com/thedannywahl/cssdoc/commit/484d86ee))
- **core:** Cover Mermaid structure rendering ([93ec2dfb](https://github.com/thedannywahl/cssdoc/commit/93ec2dfb))
- **config:** Cover config errors and inheritance ([119d1328](https://github.com/thedannywahl/cssdoc/commit/119d1328))
- **eslint:** Cover rule options and usage edges ([c32b9f56](https://github.com/thedannywahl/cssdoc/commit/c32b9f56))
- **markdown:** Cover facets and structure variants ([8fd01edc](https://github.com/thedannywahl/cssdoc/commit/8fd01edc))
- **index:** Cover value sites and model queries ([2c6e5d80](https://github.com/thedannywahl/cssdoc/commit/2c6e5d80))
- **language-server:** Cover scope and property resolution ([eeb315a9](https://github.com/thedannywahl/cssdoc/commit/eeb315a9))
- **fallow:** Exercise runtime evidence capture ([45f84829](https://github.com/thedannywahl/cssdoc/commit/45f84829))
- **fallow:** Exercise runtime evidence workload ([0f5fc905](https://github.com/thedannywahl/cssdoc/commit/0f5fc905))
- **core:** Cover modifier convention matching ([4a0ad600](https://github.com/thedannywahl/cssdoc/commit/4a0ad600))
- **core:** Cover doc grammar edge cases ([9d158b59](https://github.com/thedannywahl/cssdoc/commit/9d158b59))
- **core:** Cover parsed facet merging ([4aab54a9](https://github.com/thedannywahl/cssdoc/commit/4aab54a9))
- **language-server:** Cover workspace and document events ([750b13c7](https://github.com/thedannywahl/cssdoc/commit/750b13c7))
- **providers:** Cover selector operators and hover facets ([4b04553c](https://github.com/thedannywahl/cssdoc/commit/4b04553c))
- **providers:** Exercise consumer diagnostics ([74def7fc](https://github.com/thedannywahl/cssdoc/commit/74def7fc))
- **providers:** Cover configured hover sections ([01804b17](https://github.com/thedannywahl/cssdoc/commit/01804b17))
- **language-server:** Cover dialects and error handling ([03c52fa3](https://github.com/thedannywahl/cssdoc/commit/03c52fa3))
- **providers:** Cover record variants and value handling ([e6dae6bb](https://github.com/thedannywahl/cssdoc/commit/e6dae6bb))
- **lint-core:** Verify diagnostic adapter boundaries ([10c3bfc9](https://github.com/thedannywahl/cssdoc/commit/10c3bfc9))
- **coverage:** Enforce workspace and per-file floors ([905729a8](https://github.com/thedannywahl/cssdoc/commit/905729a8))
- **core:** Define tag-first inline code boundaries ([ae2f2cb8](https://github.com/thedannywahl/cssdoc/commit/ae2f2cb8))
- **markdown:** Compile private labels in VitePress ([668a5edf](https://github.com/thedannywahl/cssdoc/commit/668a5edf))
- Integrate embedded parser and renderer safety ([b72b6619](https://github.com/thedannywahl/cssdoc/commit/b72b6619))
- **core:** Measure complete phase two bundles ([9c34cd67](https://github.com/thedannywahl/cssdoc/commit/9c34cd67))
- **markdown:** Verify embedded prose source spans ([0fca3eaf](https://github.com/thedannywahl/cssdoc/commit/0fca3eaf))
- **cli:** Exercise membership rule config overrides ([c0a38ba6](https://github.com/thedannywahl/cssdoc/commit/c0a38ba6))
- **json:** Cover record summary projection ([333092fe](https://github.com/thedannywahl/cssdoc/commit/333092fe))
- **config:** Cover missing versions in extends layers ([d56c2a8b](https://github.com/thedannywahl/cssdoc/commit/d56c2a8b))
- **lint:** Compare conformance across all hosts ([bb36b102](https://github.com/thedannywahl/cssdoc/commit/bb36b102))
- **language-server:** Refresh open document after config changes ([09ad1fae](https://github.com/thedannywahl/cssdoc/commit/09ad1fae))
- **providers:** Cover canonical host part selectors ([fa824140](https://github.com/thedannywahl/cssdoc/commit/fa824140))
- **config:** Align migration runner with remark sections ([63c76cff](https://github.com/thedannywahl/cssdoc/commit/63c76cff))
- **html:** Align remark mode assertion with config precedence ([dbfe33cf](https://github.com/thedannywahl/cssdoc/commit/dbfe33cf))
- Cover invalid config across lint hosts ([f4cdc2ec](https://github.com/thedannywahl/cssdoc/commit/f4cdc2ec))
- Cover host config override migration ([e31bc811](https://github.com/thedannywahl/cssdoc/commit/e31bc811))
- Preserve host migration review state on resume ([6890b55c](https://github.com/thedannywahl/cssdoc/commit/6890b55c))
- Verify migrated directive suppression scope ([cb51b24d](https://github.com/thedannywahl/cssdoc/commit/cb51b24d))
- Preserve inherited rule settings in migrations ([bcdaf3ef](https://github.com/thedannywahl/cssdoc/commit/bcdaf3ef))
- Cover unsupported legacy config migration ([18eff805](https://github.com/thedannywahl/cssdoc/commit/18eff805))
- **codemirror:** Stop highlighting removed members tag ([cd4be780](https://github.com/thedannywahl/cssdoc/commit/cd4be780))
- **config:** Add migration corpus acceptance ([a7e4d33f](https://github.com/thedannywahl/cssdoc/commit/a7e4d33f))
- **config:** Resolve schema checks from the repository root ([6d380ddf](https://github.com/thedannywahl/cssdoc/commit/6d380ddf))
- **config:** Separate docs lint coverage cases ([e721376a](https://github.com/thedannywahl/cssdoc/commit/e721376a))
- **providers:** Verify record description fix span ([ea6e235d](https://github.com/thedannywahl/cssdoc/commit/ea6e235d))
- **config:** Account for migration review issues ([9e4047a5](https://github.com/thedannywahl/cssdoc/commit/9e4047a5))
- **tooling:** Allow time for git-driven gates ([1e8dc39b](https://github.com/thedannywahl/cssdoc/commit/1e8dc39b))
- **core:** Audit published lite bundle graph ([273f180b](https://github.com/thedannywahl/cssdoc/commit/273f180b))
- **core:** Pin model schema version fingerprint ([0edff2a3](https://github.com/thedannywahl/cssdoc/commit/0edff2a3))
- **core:** Normalize model fingerprint line endings ([03342180](https://github.com/thedannywahl/cssdoc/commit/03342180))
- **config:** Cover source-qualified project records ([08abef6f](https://github.com/thedannywahl/cssdoc/commit/08abef6f))
- **core:** Audit lite entry source maps ([db200c27](https://github.com/thedannywahl/cssdoc/commit/db200c27))
- **lint:** Cover scoped directives across hosts ([7e4f5168](https://github.com/thedannywahl/cssdoc/commit/7e4f5168))
- **typedoc:** Cover render option forwarding ([a0678448](https://github.com/thedannywahl/cssdoc/commit/a0678448))
- **json:** Cover inherited internal documentation ([e814b754](https://github.com/thedannywahl/cssdoc/commit/e814b754))
- **emitters:** Cover private example builds ([a95ce360](https://github.com/thedannywahl/cssdoc/commit/a95ce360))
- **config:** Cover provider cache invalidation ([959ef530](https://github.com/thedannywahl/cssdoc/commit/959ef530))
- **config:** Avoid conflicting mock call lint rules ([69e7c111](https://github.com/thedannywahl/cssdoc/commit/69e7c111))
- **config:** Resolve mock assertion lint conflict ([add2767b](https://github.com/thedannywahl/cssdoc/commit/add2767b))
- **config:** Assert provider source read path ([e451c86e](https://github.com/thedannywahl/cssdoc/commit/e451c86e))
- **config:** Verify inherited provider settings refresh ([c0f9e1f0](https://github.com/thedannywahl/cssdoc/commit/c0f9e1f0))
- **language-server:** Cover embedded project definitions ([9046fcb2](https://github.com/thedannywahl/cssdoc/commit/9046fcb2))
- **index:** Cover qualified snapshot privacy ([451e274f](https://github.com/thedannywahl/cssdoc/commit/451e274f))
- **language-server:** Compare project diagnostic ranges ([b7283b5e](https://github.com/thedannywahl/cssdoc/commit/b7283b5e))
- **project:** Cover inherited provider links in emitters ([dd314ac0](https://github.com/thedannywahl/cssdoc/commit/dd314ac0))
- **config:** Cover linked legacy summary migration ([ba267bd4](https://github.com/thedannywahl/cssdoc/commit/ba267bd4))
- Update CLI and lint fixtures for 1.0 grammar ([a0065962](https://github.com/thedannywahl/cssdoc/commit/a0065962))
- **embedded:** Use 1.0 summary syntax ([d4e73f43](https://github.com/thedannywahl/cssdoc/commit/d4e73f43))
- Update generator and dialect summary fixtures ([9a9d3872](https://github.com/thedannywahl/cssdoc/commit/9a9d3872))
- **lint-core:** Replace legacy summary fixtures ([9a1f4526](https://github.com/thedannywahl/cssdoc/commit/9a1f4526))
- **providers:** Use record-header summaries ([a83a8648](https://github.com/thedannywahl/cssdoc/commit/a83a8648))
- **emitters:** Use record-header summaries ([1932f46c](https://github.com/thedannywahl/cssdoc/commit/1932f46c))
- **core:** Use record-header summaries in parsing fixtures ([4ac15bb9](https://github.com/thedannywahl/cssdoc/commit/4ac15bb9))
- Update index and plugin summary fixtures ([691fd656](https://github.com/thedannywahl/cssdoc/commit/691fd656))
- **language-server:** Use record-header summaries ([d15b5c4c](https://github.com/thedannywahl/cssdoc/commit/d15b5c4c))
- Modernize inline summary fixtures ([52ab7b41](https://github.com/thedannywahl/cssdoc/commit/52ab7b41))
- **language-server:** Avoid shadowing token source ([bb09c675](https://github.com/thedannywahl/cssdoc/commit/bb09c675))
- **core:** Use current tags in grammar boundary cases ([917e470c](https://github.com/thedannywahl/cssdoc/commit/917e470c))
- Exercise editor boundaries with current tags ([5e1b6fc1](https://github.com/thedannywahl/cssdoc/commit/5e1b6fc1))
- Update linked and private prose fixtures ([8c9678b0](https://github.com/thedannywahl/cssdoc/commit/8c9678b0))
- **benchmarks:** Advance corpus to 1.0 grammar ([23698bd2](https://github.com/thedannywahl/cssdoc/commit/23698bd2))
- Remove legacy summary fixture remnants ([06528be8](https://github.com/thedannywahl/cssdoc/commit/06528be8))
- Cover configured prose projection modes ([037f6b5b](https://github.com/thedannywahl/cssdoc/commit/037f6b5b))
- Snapshot frozen legacy corpus migrations ([24b150de](https://github.com/thedannywahl/cssdoc/commit/24b150de))
- Verify frozen corpus summary preservation ([b621b25a](https://github.com/thedannywahl/cssdoc/commit/b621b25a))
- **docs:** Validate CSS examples against 1.0 ([60300ede](https://github.com/thedannywahl/cssdoc/commit/60300ede))
- **docs:** Assert diagnostics for invalid examples ([c4dabac4](https://github.com/thedannywahl/cssdoc/commit/c4dabac4))
- Compare shared scenarios across lint hosts ([d7446b8c](https://github.com/thedannywahl/cssdoc/commit/d7446b8c))
- **typedoc:** Exercise shared scenario rendering options ([c24e0732](https://github.com/thedannywahl/cssdoc/commit/c24e0732))
- **migrate:** Exercise archived layout example ([eeabdb64](https://github.com/thedannywahl/cssdoc/commit/eeabdb64))
- **docs:** Check frozen example links ([c3663c3a](https://github.com/thedannywahl/cssdoc/commit/c3663c3a))
- **projection:** Cover unresolved references in outputs ([d5d42e31](https://github.com/thedannywahl/cssdoc/commit/d5d42e31))
- **config:** Snapshot migrated 0.20 project outputs ([a2799756](https://github.com/thedannywahl/cssdoc/commit/a2799756))
- **parser:** Cover unfinished doc comments ([479cc7e1](https://github.com/thedannywahl/cssdoc/commit/479cc7e1))
- **config:** Cover cross-output privacy projection ([b23a1af0](https://github.com/thedannywahl/cssdoc/commit/b23a1af0))
- **config:** Use supported tags in configuration tests ([61e88f17](https://github.com/thedannywahl/cssdoc/commit/61e88f17))
- **migrate:** Verify reviewed frozen scenarios ([029bf014](https://github.com/thedannywahl/cssdoc/commit/029bf014))
- **migrate:** Compare historical scenario outputs ([6f7138f4](https://github.com/thedannywahl/cssdoc/commit/6f7138f4))
- **typedoc:** Cover annotation and provider forwarding ([f4ef1a3a](https://github.com/thedannywahl/cssdoc/commit/f4ef1a3a))
- **typedoc:** Enforce complete render option forwarding ([57c674c6](https://github.com/thedannywahl/cssdoc/commit/57c674c6))
- Enforce published readme documentation policy ([9a6c4e52](https://github.com/thedannywahl/cssdoc/commit/9a6c4e52))
- **core:** Use supported tags in configuration coverage ([6883a0df](https://github.com/thedannywahl/cssdoc/commit/6883a0df))
- **vscode:** Update extension activation fixtures ([1dc49731](https://github.com/thedannywahl/cssdoc/commit/1dc49731))
- **markdown:** Separate prose rendering cases ([2c9b1aee](https://github.com/thedannywahl/cssdoc/commit/2c9b1aee))
- **index:** Separate reference resolution cases ([2258d4c4](https://github.com/thedannywahl/cssdoc/commit/2258d4c4))
- **providers:** Separate behavior suites ([a42e5102](https://github.com/thedannywahl/cssdoc/commit/a42e5102))
- **core:** Separate grammar and rendering suites ([7a480a27](https://github.com/thedannywahl/cssdoc/commit/7a480a27))
- **core:** Restore existing grammar cases ([b653fcf6](https://github.com/thedannywahl/cssdoc/commit/b653fcf6))
- **core:** Isolate prose safety cases ([81e9edff](https://github.com/thedannywahl/cssdoc/commit/81e9edff))
- **config:** Separate toolchain lint suites ([4bc58ed4](https://github.com/thedannywahl/cssdoc/commit/4bc58ed4))
- **language-server:** Separate feature integration cases ([37a8b090](https://github.com/thedannywahl/cssdoc/commit/37a8b090))
- **tooling:** Isolate lint policy fixtures ([dcb3ca1a](https://github.com/thedannywahl/cssdoc/commit/dcb3ca1a))
- **json:** Cover structured deprecation links ([f5480be3](https://github.com/thedannywahl/cssdoc/commit/f5480be3))
- **config:** Cover migration project scopes ([4fc4abe7](https://github.com/thedannywahl/cssdoc/commit/4fc4abe7))
- Align integration fixtures with 1.0 behavior ([2078d4ba](https://github.com/thedannywahl/cssdoc/commit/2078d4ba))
- **language-server:** Allow for loaded lifecycle runs ([464d6c2f](https://github.com/thedannywahl/cssdoc/commit/464d6c2f))
- **language-server:** Await initial scope validation ([4ae0f72c](https://github.com/thedannywahl/cssdoc/commit/4ae0f72c))
- **docs:** Relocate script tests ([129c52f5](https://github.com/thedannywahl/cssdoc/commit/129c52f5))
- **docs:** Relocate VitePress tests ([9733261c](https://github.com/thedannywahl/cssdoc/commit/9733261c))
- **docs:** Relocate theme and plugin tests ([5fda21c3](https://github.com/thedannywahl/cssdoc/commit/5fda21c3))
- **docs:** Mirror source layout in test tree ([388c88cd](https://github.com/thedannywahl/cssdoc/commit/388c88cd))
- **docs:** Relocate historical migration fixtures ([7c4b465f](https://github.com/thedannywahl/cssdoc/commit/7c4b465f))
- **config:** Own historical migration acceptance ([13387b64](https://github.com/thedannywahl/cssdoc/commit/13387b64))
- **config:** Relocate historical schema compatibility ([1e2692bd](https://github.com/thedannywahl/cssdoc/commit/1e2692bd))
- **docs:** Verify versioned search in browser ([819b348d](https://github.com/thedannywahl/cssdoc/commit/819b348d))
- **eslint:** Lock the rule ID prefix for every catalog host rule ([62b7fd6f](https://github.com/thedannywahl/cssdoc/commit/62b7fd6f))
- **lint-core:** Make the url() value test exercise the value checks ([b31c9600](https://github.com/thedannywahl/cssdoc/commit/b31c9600))
- **core:** Use valid scoped inheritance references ([1447e1d5](https://github.com/thedannywahl/cssdoc/commit/1447e1d5))
- **plugins:** Index conformance fixture source ([24626d33](https://github.com/thedannywahl/cssdoc/commit/24626d33))
- Provide realistic editor change ranges ([9318105e](https://github.com/thedannywahl/cssdoc/commit/9318105e))
- Smoke every public package and binary ([8b46ad27](https://github.com/thedannywahl/cssdoc/commit/8b46ad27))
- Discover rscss conformance fixture ([f1e5ca3a](https://github.com/thedannywahl/cssdoc/commit/f1e5ca3a))
- **docs:** Validate imported snippets and catalog rule metadata ([c600db99](https://github.com/thedannywahl/cssdoc/commit/c600db99))
- **index:** Cover section ordering and headings ([2cc35368](https://github.com/thedannywahl/cssdoc/commit/2cc35368))
- **coverage:** Attribute workspace imports to source ([08c10168](https://github.com/thedannywahl/cssdoc/commit/08c10168))
- **docs:** Cover preview and highlighting defaults ([f1a83454](https://github.com/thedannywahl/cssdoc/commit/f1a83454))
- **tooling:** Verify package build entry points ([441a25f1](https://github.com/thedannywahl/cssdoc/commit/441a25f1))
- **index:** Cover custom parser source spans ([b927f21f](https://github.com/thedannywahl/cssdoc/commit/b927f21f))
- **providers:** Cover missing diagnostic source spans ([1c5cfe64](https://github.com/thedannywahl/cssdoc/commit/1c5cfe64))
- **release:** Exercise model version CLI ([4921c672](https://github.com/thedannywahl/cssdoc/commit/4921c672))
- **coverage:** Reject malformed package reports ([df034a76](https://github.com/thedannywahl/cssdoc/commit/df034a76))
- **docs:** Cover snapshot provenance integrity ([230944b3](https://github.com/thedannywahl/cssdoc/commit/230944b3))
- **docs:** Verify committed snapshot guard ([1d87a17c](https://github.com/thedannywahl/cssdoc/commit/1d87a17c))
- **docs:** Cover search module resolution ([a26077a8](https://github.com/thedannywahl/cssdoc/commit/a26077a8))
- **core:** Cover normalization cache bounds ([d3e792be](https://github.com/thedannywahl/cssdoc/commit/d3e792be))
- **core:** Cover custom property escapes ([fac8d447](https://github.com/thedannywahl/cssdoc/commit/fac8d447))
- **core:** Validate generated model schema inputs ([e46f5c4e](https://github.com/thedannywahl/cssdoc/commit/e46f5c4e))
- **tooling:** Validate file length policy inputs ([9cbc4434](https://github.com/thedannywahl/cssdoc/commit/9cbc4434))
- **html:** Cover absent and escaped text ([cb0c5a31](https://github.com/thedannywahl/cssdoc/commit/cb0c5a31))
- **docs:** Cover playground version defaults ([081950e7](https://github.com/thedannywahl/cssdoc/commit/081950e7))
- **docs:** Cover theme integration and editor variants ([d56977bf](https://github.com/thedannywahl/cssdoc/commit/d56977bf))
- **core:** Cover invalid selector headers ([e7c92c41](https://github.com/thedannywahl/cssdoc/commit/e7c92c41))
- **config:** Reject invalid configuration roots ([88740979](https://github.com/thedannywahl/cssdoc/commit/88740979))
- **markdown:** Render bare modifier annotations ([85e3093c](https://github.com/thedannywahl/cssdoc/commit/85e3093c))
- **docs:** Exercise search isolation checks ([7d40104f](https://github.com/thedannywahl/cssdoc/commit/7d40104f))
- **docs:** Cover build preparation entry point ([80680762](https://github.com/thedannywahl/cssdoc/commit/80680762))
- **docs:** Cover schema publication failures ([60a5b833](https://github.com/thedannywahl/cssdoc/commit/60a5b833))
- **config:** Cover property syntax migration ([dac3b6e0](https://github.com/thedannywahl/cssdoc/commit/dac3b6e0))
- **config:** Cover inherited migration review failures ([3d2cb732](https://github.com/thedannywahl/cssdoc/commit/3d2cb732))
- **config:** Cover JSONC migration edge cases ([0bd602f6](https://github.com/thedannywahl/cssdoc/commit/0bd602f6))
- **config:** Reject stale example migration mappings ([7676e46e](https://github.com/thedannywahl/cssdoc/commit/7676e46e))
- **config:** Deduplicate equivalent rule migrations ([c60db59b](https://github.com/thedannywahl/cssdoc/commit/c60db59b))
- **config:** Validate inherited migration configs ([4999c273](https://github.com/thedannywahl/cssdoc/commit/4999c273))
- **docs:** Reject invalid frozen sidebars ([608e6673](https://github.com/thedannywahl/cssdoc/commit/608e6673))
- **docs:** Cover snippet freezing edge cases ([95baf782](https://github.com/thedannywahl/cssdoc/commit/95baf782))
- **docs:** Check archived version routing ([14b973b9](https://github.com/thedannywahl/cssdoc/commit/14b973b9))
- **release:** Detect missing schema mirrors ([b0326a65](https://github.com/thedannywahl/cssdoc/commit/b0326a65))
- **core:** Cover scope-root edge cases ([8fc50c9b](https://github.com/thedannywahl/cssdoc/commit/8fc50c9b))
- **language-server:** Cover virtual document overrides ([9d64ea3d](https://github.com/thedannywahl/cssdoc/commit/9d64ea3d))
- **docs:** Cover preview navigation defaults ([cc026a6a](https://github.com/thedannywahl/cssdoc/commit/cc026a6a))
- **config:** Retain atomic write cleanup errors ([8e122095](https://github.com/thedannywahl/cssdoc/commit/8e122095))
- **config:** Reject unsafe migration path components ([f4e3e3bb](https://github.com/thedannywahl/cssdoc/commit/f4e3e3bb))
- **core:** Cover authored selector resolution ([84db5506](https://github.com/thedannywahl/cssdoc/commit/84db5506))
- **language-server:** Cover selector lookup boundaries ([37e67131](https://github.com/thedannywahl/cssdoc/commit/37e67131))
- **benchmarks:** Validate result conversion ([eb76c128](https://github.com/thedannywahl/cssdoc/commit/eb76c128))
- **core:** Cover part selector identities ([48e93e44](https://github.com/thedannywahl/cssdoc/commit/48e93e44))
- **webref:** Verify generated data drift ([49dcc2e6](https://github.com/thedannywahl/cssdoc/commit/49dcc2e6))
- **providers:** Cover hover syntax formatting ([fe3dcf27](https://github.com/thedannywahl/cssdoc/commit/fe3dcf27))
- **config:** Validate migration journal entries ([cf8bbb53](https://github.com/thedannywahl/cssdoc/commit/cf8bbb53))
- **release:** Verify schema sync and version drift ([46fa3056](https://github.com/thedannywahl/cssdoc/commit/46fa3056))
- **providers:** Validate repeated privacy metadata ([896b38d6](https://github.com/thedannywahl/cssdoc/commit/896b38d6))
- **markdown:** Cover variant view combinations ([553c38dc](https://github.com/thedannywahl/cssdoc/commit/553c38dc))
- **config:** Validate migration source mapping ([b16ecbf9](https://github.com/thedannywahl/cssdoc/commit/b16ecbf9))
- **core:** Reject missing grammar captures ([ffaf0446](https://github.com/thedannywahl/cssdoc/commit/ffaf0446))
- **config:** Cover modifier migration safety ([3fcb29d4](https://github.com/thedannywahl/cssdoc/commit/3fcb29d4))
- **language-server:** Cover fallback scope indexes ([94259d2a](https://github.com/thedannywahl/cssdoc/commit/94259d2a))
- **language-server:** Cover usage cursor lookup ([dc27a7a4](https://github.com/thedannywahl/cssdoc/commit/dc27a7a4))
- **language-server:** Check attribute usage filtering ([9bd74c00](https://github.com/thedannywahl/cssdoc/commit/9bd74c00))
- **language-server:** Cover definition lookup ([113a9e0a](https://github.com/thedannywahl/cssdoc/commit/113a9e0a))
- **core:** Limit query exponent normalization ([99c07098](https://github.com/thedannywahl/cssdoc/commit/99c07098))
- **core:** Cover inherited CSS surfaces ([741a7b2f](https://github.com/thedannywahl/cssdoc/commit/741a7b2f))
- **index:** Validate targeted modifier guidance ([9f404d91](https://github.com/thedannywahl/cssdoc/commit/9f404d91))
- **embedded:** Cover nested interpolation boundaries ([551635e2](https://github.com/thedannywahl/cssdoc/commit/551635e2))
- **providers:** Report ambiguous surface records ([4cd292be](https://github.com/thedannywahl/cssdoc/commit/4cd292be))
- **config:** Verify legacy effect targets ([237aaaaa](https://github.com/thedannywahl/cssdoc/commit/237aaaaa))
- **language-server:** Cover hover lookup boundaries ([0703d392](https://github.com/thedannywahl/cssdoc/commit/0703d392))
- **language-server:** Cover unmatched selector ownership ([0754214b](https://github.com/thedannywahl/cssdoc/commit/0754214b))
- **tooling:** Reject failed runtime workload CLI ([004a18d1](https://github.com/thedannywahl/cssdoc/commit/004a18d1))
- **eslint:** Reject malformed rule contexts ([cdf16f76](https://github.com/thedannywahl/cssdoc/commit/cdf16f76))
- **eslint:** Handle unlocated property diagnostics ([b9ea1bf4](https://github.com/thedannywahl/cssdoc/commit/b9ea1bf4))
- **rules:** Handle missing documentation fixtures ([f0ad6020](https://github.com/thedannywahl/cssdoc/commit/f0ad6020))
- **config:** Validate migration runner state ([aa94fbed](https://github.com/thedannywahl/cssdoc/commit/aa94fbed))
- **config:** Cover source migration review cases ([b2291823](https://github.com/thedannywahl/cssdoc/commit/b2291823))
- **config:** Cover stale membership migration sources ([101f9cd1](https://github.com/thedannywahl/cssdoc/commit/101f9cd1))
- **core:** Cover record and property name boundaries ([e005d614](https://github.com/thedannywahl/cssdoc/commit/e005d614))
- **embedded:** Cover escaped JavaScript delimiters ([ec9795cb](https://github.com/thedannywahl/cssdoc/commit/ec9795cb))
- **index:** Cover missing source build metadata ([788e98d8](https://github.com/thedannywahl/cssdoc/commit/788e98d8))
- **part:** Add check for ambiguous parts when optional selector metadata is omitted ([b1ad6366](https://github.com/thedannywahl/cssdoc/commit/b1ad6366))
- **providers:** Cover part metadata fallbacks ([04d39596](https://github.com/thedannywahl/cssdoc/commit/04d39596))
- **providers:** Cover modifier guidance resolution ([90283fb3](https://github.com/thedannywahl/cssdoc/commit/90283fb3))
- **docs:** Reject unsafe release snapshot inputs ([23d3a08b](https://github.com/thedannywahl/cssdoc/commit/23d3a08b))
- **providers:** Cover surface resolution fallbacks ([cac9e43e](https://github.com/thedannywahl/cssdoc/commit/cac9e43e))
- **providers:** Cover empty token subjects ([5c3e80b4](https://github.com/thedannywahl/cssdoc/commit/5c3e80b4))
- **language-server:** Handle unknown diagnostic rules ([08931f1d](https://github.com/thedannywahl/cssdoc/commit/08931f1d))
- **core:** Reject selector parser fallback errors ([125e333e](https://github.com/thedannywahl/cssdoc/commit/125e333e))
- **core:** Cover model schema CLI failures ([757132f1](https://github.com/thedannywahl/cssdoc/commit/757132f1))
- **core:** Avoid shadowing schema helper ([0d98c313](https://github.com/thedannywahl/cssdoc/commit/0d98c313))
- **index:** Cover unnamed member keys ([16f8a3e5](https://github.com/thedannywahl/cssdoc/commit/16f8a3e5))
- **docs:** Cover snapshot CLI defaults ([f6006612](https://github.com/thedannywahl/cssdoc/commit/f6006612))
- **tooling:** Cover hidden peer metadata resolution ([d6ac2413](https://github.com/thedannywahl/cssdoc/commit/d6ac2413))

### 🎨 Styles

- **config:** Apply lint spacing ([3598473b](https://github.com/thedannywahl/cssdoc/commit/3598473b))
- **core:** Use consistent selector walker returns ([613c22b7](https://github.com/thedannywahl/cssdoc/commit/613c22b7))
- **language-server:** Order test imports ([88a671ee](https://github.com/thedannywahl/cssdoc/commit/88a671ee))

### 🤖 CI

- **docs:** Guard current snapshot commits ([1d03d52b](https://github.com/thedannywahl/cssdoc/commit/1d03d52b))
- Test configuration and migration on Windows ([79904d16](https://github.com/thedannywahl/cssdoc/commit/79904d16))
- Bound jobs and configure dependency updates ([2271763b](https://github.com/thedannywahl/cssdoc/commit/2271763b))
- Pin actions and scope release permissions ([95806b0e](https://github.com/thedannywahl/cssdoc/commit/95806b0e))

#### ⚠️ Breaking Changes

- **spec:** ⚠️  Remove inline label tag ([8919784a](https://github.com/thedannywahl/cssdoc/commit/8919784a))
- **core:** ⚠️  Remove legacy example label parsing ([407554fd](https://github.com/thedannywahl/cssdoc/commit/407554fd))
- **core:** ⚠️  Add documentation inheritance ([84574475](https://github.com/thedannywahl/cssdoc/commit/84574475))
- **core:** ⚠️  Remove demo integration from 1.0 ([626e0856](https://github.com/thedannywahl/cssdoc/commit/626e0856))
- **core:** ⚠️  Store example privacy and provenance on items ([619cda80](https://github.com/thedannywahl/cssdoc/commit/619cda80))
- **core:** ⚠️  Preserve inherited prose privacy and origins ([2bb81d44](https://github.com/thedannywahl/cssdoc/commit/2bb81d44))
- **eslint:** ⚠️  Preserve configured diagnostic severities ([c7cb8c91](https://github.com/thedannywahl/cssdoc/commit/c7cb8c91))
- **language-server:** ⚠️  Use configured project sources ([37f3e477](https://github.com/thedannywahl/cssdoc/commit/37f3e477))
- **emitters:** ⚠️  Require identified single-source builds ([334fae8d](https://github.com/thedannywahl/cssdoc/commit/334fae8d))
- **spec:** ⚠️  Remove legacy category synonym ([617da4fa](https://github.com/thedannywahl/cssdoc/commit/617da4fa))
- **spec:** ⚠️  Remove legacy noextend synonym ([f77b0f4b](https://github.com/thedannywahl/cssdoc/commit/f77b0f4b))
- **spec:** ⚠️  Remove legacy media and keyframes synonyms ([4a737800](https://github.com/thedannywahl/cssdoc/commit/4a737800))
- **spec:** ⚠️  Make property the canonical documentation tag ([cedfe2ce](https://github.com/thedannywahl/cssdoc/commit/cedfe2ce))
- **spec:** ⚠️  Remove legacy tokens synonym ([cb0f1f40](https://github.com/thedannywahl/cssdoc/commit/cb0f1f40))
- **spec:** ⚠️  Remove legacy visibility tag ([5c370700](https://github.com/thedannywahl/cssdoc/commit/5c370700))
- **spec:** ⚠️  Remove legacy defaultValue tag ([4735457c](https://github.com/thedannywahl/cssdoc/commit/4735457c))
- **spec:** ⚠️  Remove legacy privateRemarks tag ([5473c855](https://github.com/thedannywahl/cssdoc/commit/5473c855))
- **spec:** ⚠️  Remove legacy accessibility tag alias ([1a89d017](https://github.com/thedannywahl/cssdoc/commit/1a89d017))
- **spec:** ⚠️  Replace accessibility blocks with remarks ([9d06fc9e](https://github.com/thedannywahl/cssdoc/commit/9d06fc9e))
- **spec:** ⚠️  Replace compatibility blocks with remarks ([eda082f6](https://github.com/thedannywahl/cssdoc/commit/eda082f6))
- **spec:** ⚠️  Replace usage blocks with remarks ([169d2b4f](https://github.com/thedannywahl/cssdoc/commit/169d2b4f))
- **spec:** ⚠️  Replace see blocks with remarks ([43fcc0ef](https://github.com/thedannywahl/cssdoc/commit/43fcc0ef))
- **spec:** ⚠️  Replace todo blocks with remarks ([5d4b6cd6](https://github.com/thedannywahl/cssdoc/commit/5d4b6cd6))
- **spec:** ⚠️  Restrict modifier metadata to headers ([4c35e6ed](https://github.com/thedannywahl/cssdoc/commit/4c35e6ed))
- **core:** ⚠️  Require example prose dividers ([fc0399a7](https://github.com/thedannywahl/cssdoc/commit/fc0399a7))
- **spec:** ⚠️  Remove legacy annotation legends ([4c32c0bc](https://github.com/thedannywahl/cssdoc/commit/4c32c0bc))
- ⚠️  Remove legacy summary tags ([ee919f73](https://github.com/thedannywahl/cssdoc/commit/ee919f73))
- **rules:** ⚠️  Remove alias-requires-canonical ([fa48fb61](https://github.com/thedannywahl/cssdoc/commit/fa48fb61))
- **eslint:** ⚠️  Use configured project for class usage ([96f84478](https://github.com/thedannywahl/cssdoc/commit/96f84478))
- **regex:** ⚠️  Replace ArkRegex with native declarations ([cceb058c](https://github.com/thedannywahl/cssdoc/commit/cceb058c))

### ❤️ Contributors

- Danny Wahl <dwahl@instructure.com>

## v0.20.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.20.0...v0.20.1)

### 🩹 Fixes

- **zed:** Pin published language server 0.20.0 ([d133f14](https://github.com/thedannywahl/cssdoc/commit/d133f14))
- **language-server:** Specify doc-tag completion edits ([47836d6](https://github.com/thedannywahl/cssdoc/commit/47836d6))
- **language-server:** Classify doc tags as keywords ([7ba6760](https://github.com/thedannywahl/cssdoc/commit/7ba6760))
- **toolchain:** Isolate Vitest module caches ([38a88fb](https://github.com/thedannywahl/cssdoc/commit/38a88fb))

### 📖 Documentation

- **zed:** Note comment continuation limitation ([2c3b566](https://github.com/thedannywahl/cssdoc/commit/2c3b566))

### ❤️ Contributors

- Danny Wahl <dwahl@instructure.com>

## v0.20.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.19.0...v0.20.0)

### 🚀 Enhancements

- **regex:** Add shared filename extension pattern ([4ab0a7b](https://github.com/thedannywahl/cssdoc/commit/4ab0a7b))
- **regex:** Distinguish HTML and custom element names ([f559cae](https://github.com/thedannywahl/cssdoc/commit/f559cae))
- **regex:** Add reusable Markdown syntax patterns ([fe180ef](https://github.com/thedannywahl/cssdoc/commit/fe180ef))
- **regex:** Add reusable HTML scanning patterns ([e99098c](https://github.com/thedannywahl/cssdoc/commit/e99098c))
- **regex:** Add JavaScript template scanning patterns ([3173c4e](https://github.com/thedannywahl/cssdoc/commit/3173c4e))
- **regex:** Add HTML-like style close prefix pattern and update related regex definitions ([57e410b](https://github.com/thedannywahl/cssdoc/commit/57e410b))
- Add @arethetypeswrong/cli dependency ([6fb45c4](https://github.com/thedannywahl/cssdoc/commit/6fb45c4))
- Integrate TSDoc support with eslint plugins ([72dec89](https://github.com/thedannywahl/cssdoc/commit/72dec89))
- Enhance documentation structure and sidebar navigation ([529c070](https://github.com/thedannywahl/cssdoc/commit/529c070))
- **regex:** Classify grammar pattern associations ([87e0d3e](https://github.com/thedannywahl/cssdoc/commit/87e0d3e))
- Add lint rule reference data and loader for documentation ([43bed47](https://github.com/thedannywahl/cssdoc/commit/43bed47))
- **language-server:** Discover workspace stylesheets ([1f516be](https://github.com/thedannywahl/cssdoc/commit/1f516be))
- **language-server:** Refresh workspace indexes ([bc177da](https://github.com/thedannywahl/cssdoc/commit/bc177da))
- **language-server:** Support scoped client settings ([ffd8080](https://github.com/thedannywahl/cssdoc/commit/ffd8080))
- **language-server:** Discover provider configurations ([7d5f421](https://github.com/thedannywahl/cssdoc/commit/7d5f421))
- **providers:** Support portable hover presentation ([13ea2c8](https://github.com/thedannywahl/cssdoc/commit/13ea2c8))
- **language-server:** Negotiate portable hover output ([eee9522](https://github.com/thedannywahl/cssdoc/commit/eee9522))
- **zed:** Add development language server adapter ([9bac6c3](https://github.com/thedannywahl/cssdoc/commit/9bac6c3))
- **editor:** Enhance editor setup with download buttons for VS Code, VSCodium, and Zed ([7dda6f6](https://github.com/thedannywahl/cssdoc/commit/7dda6f6))

### 🩹 Fixes

- Escape module names in documentation comments for consistency ([35425e3](https://github.com/thedannywahl/cssdoc/commit/35425e3))
- Enable tsdoc-require-2 rule for stricter documentation enforcement ([922ca84](https://github.com/thedannywahl/cssdoc/commit/922ca84))
- Use `vendor-` as a generic prefix in documentation. ([4cba128](https://github.com/thedannywahl/cssdoc/commit/4cba128))
- **spec:** Model tag description spacing ([bce4dfc](https://github.com/thedannywahl/cssdoc/commit/bce4dfc))
- **spec:** Retain structure grammar and pattern links ([c694a6e](https://github.com/thedannywahl/cssdoc/commit/c694a6e))
- **spec:** Describe functional custom states ([f02e1cf](https://github.com/thedannywahl/cssdoc/commit/f02e1cf))
- **config:** Expand provider path globs ([00d3b9c](https://github.com/thedannywahl/cssdoc/commit/00d3b9c))
- **language-server:** Return valid editor token ranges ([4cff4eb](https://github.com/thedannywahl/cssdoc/commit/4cff4eb))
- **language-server:** Isolate workspace and provider lookups ([40f0cba](https://github.com/thedannywahl/cssdoc/commit/40f0cba))
- **language-server:** Validate initialization options ([f9b2d48](https://github.com/thedannywahl/cssdoc/commit/f9b2d48))

### 💅 Refactors

- Migrate inline match expressions ([6874ee4](https://github.com/thedannywahl/cssdoc/commit/6874ee4))
- **vscode:** Compose doc comment opener from tiers ([153526d](https://github.com/thedannywahl/cssdoc/commit/153526d))
- **vscode:** Compose record tag pattern from tiers ([ad87e8b](https://github.com/thedannywahl/cssdoc/commit/ad87e8b))
- **regex:** Share doc comment opener ([b389b2f](https://github.com/thedannywahl/cssdoc/commit/b389b2f))
- **regex:** Share block comment closer ([44e2a7e](https://github.com/thedannywahl/cssdoc/commit/44e2a7e))
- Update html-eslint and vscode dependencies to latest versions ([d0b72f2](https://github.com/thedannywahl/cssdoc/commit/d0b72f2))
- Remove deprecated `@rule` alias and update related documentation ([74b678a](https://github.com/thedannywahl/cssdoc/commit/74b678a))
- **providers:** Reuse at-sign character ([54b7847](https://github.com/thedannywahl/cssdoc/commit/54b7847))
- **providers:** Declare keyword regex before use ([cfafec3](https://github.com/thedannywahl/cssdoc/commit/cfafec3))
- **providers:** Use tier characters in syntax links ([54d4842](https://github.com/thedannywahl/cssdoc/commit/54d4842))
- **providers:** Reuse tier characters in aspects ([78e9f35](https://github.com/thedannywahl/cssdoc/commit/78e9f35))
- **regex:** Organize HTML and Markdown tier patterns ([3fb7150](https://github.com/thedannywahl/cssdoc/commit/3fb7150))
- **regex:** Share Markdown heading prefix ([ae67d5c](https://github.com/thedannywahl/cssdoc/commit/ae67d5c))
- Reuse shared Markdown patterns ([cd720f7](https://github.com/thedannywahl/cssdoc/commit/cd720f7))
- Reuse shared HTML scanning patterns ([16f61d9](https://github.com/thedannywahl/cssdoc/commit/16f61d9))
- **regex:** Separate JSX pattern definitions ([d4de951](https://github.com/thedannywahl/cssdoc/commit/d4de951))
- **regex:** Name tier files by domain ([21dc140](https://github.com/thedannywahl/cssdoc/commit/21dc140))
- **embedded:** Use JavaScript tier patterns ([33975d6](https://github.com/thedannywahl/cssdoc/commit/33975d6))
- **regex:** Rename regex constants for clarity and consistency ([ca3ecdf](https://github.com/thedannywahl/cssdoc/commit/ca3ecdf))
- **regex:** Share comment and whitespace patterns ([02aee35](https://github.com/thedannywahl/cssdoc/commit/02aee35))
- Migrate remaining production regex literals ([d355f35](https://github.com/thedannywahl/cssdoc/commit/d355f35))
- **regex:** Split CSS and common patterns ([7fb7a11](https://github.com/thedannywahl/cssdoc/commit/7fb7a11))
- **spec:** Order grammar from primitives to comment ([ed2bd74](https://github.com/thedannywahl/cssdoc/commit/ed2bd74))
- Remove @layout tag and related references from CSSDoc ([452b12c](https://github.com/thedannywahl/cssdoc/commit/452b12c))
- Reorganize documentation and enhance clarity ([1cfc1ed](https://github.com/thedannywahl/cssdoc/commit/1cfc1ed))
- **vscode:** Use server workspace discovery ([380b4b1](https://github.com/thedannywahl/cssdoc/commit/380b4b1))

### 📖 Documentation

- **regex:** Document exported patterns ([ed95b52](https://github.com/thedannywahl/cssdoc/commit/ed95b52))
- **core:** Document parsing and provider APIs ([7f9607a](https://github.com/thedannywahl/cssdoc/commit/7f9607a))
- Document CLI, plugins, and editor examples ([b6c53d3](https://github.com/thedannywahl/cssdoc/commit/b6c53d3))
- **site:** Document theme and playground exports ([9cb4aee](https://github.com/thedannywahl/cssdoc/commit/9cb4aee))
- Clarify core and embedded API contracts ([261f2da](https://github.com/thedannywahl/cssdoc/commit/261f2da))
- Clarify API documentation conventions and index ([e94237b](https://github.com/thedannywahl/cssdoc/commit/e94237b))
- Include syntax packages in API reference ([570187d](https://github.com/thedannywahl/cssdoc/commit/570187d))
- Clarify provider diagnostic contracts ([1fee098](https://github.com/thedannywahl/cssdoc/commit/1fee098))
- Clarify emitter inputs and output behavior ([cfc5410](https://github.com/thedannywahl/cssdoc/commit/cfc5410))
- Clarify manifest and token generators ([d59ace8](https://github.com/thedannywahl/cssdoc/commit/d59ace8))
- Document core model member contracts ([dae9f44](https://github.com/thedannywahl/cssdoc/commit/dae9f44))
- Document index member contracts ([fb02443](https://github.com/thedannywahl/cssdoc/commit/fb02443))
- Clarify config and embedded API members ([e063016](https://github.com/thedannywahl/cssdoc/commit/e063016))
- Document provider aspect APIs ([db4e36e](https://github.com/thedannywahl/cssdoc/commit/db4e36e))
- Document syntax highlighting API members ([87d4d2b](https://github.com/thedannywahl/cssdoc/commit/87d4d2b))
- Document emitter and generator result shapes ([5e0d7b4](https://github.com/thedannywahl/cssdoc/commit/5e0d7b4))
- Document remaining public API members ([52b5622](https://github.com/thedannywahl/cssdoc/commit/52b5622))
- Clarify index lookup contracts ([1479bcd](https://github.com/thedannywahl/cssdoc/commit/1479bcd))
- **spec:** Align comment grammar with parser behavior ([439f6d2](https://github.com/thedannywahl/cssdoc/commit/439f6d2))
- Generate grammar pattern reference ([0c0f6ae](https://github.com/thedannywahl/cssdoc/commit/0c0f6ae))
- Update configuration guide to clarify selector conventions and examples ([e7bbcf6](https://github.com/thedannywahl/cssdoc/commit/e7bbcf6))
- Document LSP editor setup ([1018f2b](https://github.com/thedannywahl/cssdoc/commit/1018f2b))
- **language-server:** Specify client settings ([a5ad6a7](https://github.com/thedannywahl/cssdoc/commit/a5ad6a7))
- **language-server:** Add user-facing reference ([b43ba1d](https://github.com/thedannywahl/cssdoc/commit/b43ba1d))
- **language-server:** Describe client settings in prose ([9daddae](https://github.com/thedannywahl/cssdoc/commit/9daddae))
- **language-server:** Add headings for client settings ([a12ea27](https://github.com/thedannywahl/cssdoc/commit/a12ea27))
- **zed:** Describe development setup ([8d06f40](https://github.com/thedannywahl/cssdoc/commit/8d06f40))
- **index:** Update feature details for clarity and consistency ([5cc373b](https://github.com/thedannywahl/cssdoc/commit/5cc373b))

### 🏡 Chore

- Update TypeScript version and refactor build scripts across packages ([f0d00b2](https://github.com/thedannywahl/cssdoc/commit/f0d00b2))
- Require descriptions for documented returns ([9c908f8](https://github.com/thedannywahl/cssdoc/commit/9c908f8))
- Fail TypeDoc builds on warnings ([11dfee9](https://github.com/thedannywahl/cssdoc/commit/11dfee9))
- Validate core API documentation coverage ([62f4156](https://github.com/thedannywahl/cssdoc/commit/62f4156))
- Validate index API documentation coverage ([e4f3332](https://github.com/thedannywahl/cssdoc/commit/e4f3332))
- Validate config and embedded API coverage ([9d34662](https://github.com/thedannywahl/cssdoc/commit/9d34662))
- Validate provider API documentation coverage ([a5c079e](https://github.com/thedannywahl/cssdoc/commit/a5c079e))
- Expand API documentation coverage checks ([bcde4f2](https://github.com/thedannywahl/cssdoc/commit/bcde4f2))
- Complete API documentation coverage gates ([6d5c113](https://github.com/thedannywahl/cssdoc/commit/6d5c113))
- Strengthen TSDoc-compatible JSDoc checks ([0bc3a9a](https://github.com/thedannywahl/cssdoc/commit/0bc3a9a))
- Update setup-vp action to v1.22.0 in CI workflows ([90bde52](https://github.com/thedannywahl/cssdoc/commit/90bde52))

### ✅ Tests

- **playground:** Add tests for HTML parsing with embedded CSS and JavaScript ([c379d41](https://github.com/thedannywahl/cssdoc/commit/c379d41))
- Configure test timeout and reset after all tests ([59627ad](https://github.com/thedannywahl/cssdoc/commit/59627ad))

### ❤️ Contributors

- Danny Wahl <dwahl@instructure.com>

## v0.19.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.18.1...v0.19.0)

### 🚀 Enhancements

- **regex:** Add tier 0 character class patterns ([a263280](https://github.com/thedannywahl/cssdoc/commit/a263280))
- **regex:** Add pattern registry with queryable metadata ([62fd8c7](https://github.com/thedannywahl/cssdoc/commit/62fd8c7))
- Implement pattern fixtures for Tiers 0-2 ([7295112](https://github.com/thedannywahl/cssdoc/commit/7295112))
- **regex:** Consolidate Tier 0-1 patterns into unified registry ([4fce560](https://github.com/thedannywahl/cssdoc/commit/4fce560))
- **regex:** Add ArkRegex support to unified definitions ([db6194f](https://github.com/thedannywahl/cssdoc/commit/db6194f))
- **regex:** Export all 48 patterns comprehensively from index.ts ([a141d0a](https://github.com/thedannywahl/cssdoc/commit/a141d0a))
- **regex:** Add TOKEN_CLASS_SELECTOR_REQUIRED_DOT pattern ([bc37567](https://github.com/thedannywahl/cssdoc/commit/bc37567))
- **regex:** Add comment punctuation patterns ([c4c977d](https://github.com/thedannywahl/cssdoc/commit/c4c977d))
- **regex:** Add brace punctuation patterns ([918131a](https://github.com/thedannywahl/cssdoc/commit/918131a))
- **regex+core:** Add pattern definitions and consolidate core/parse.ts ([72a936c](https://github.com/thedannywahl/cssdoc/commit/72a936c))
- **regex:** Add anchor support to toRegExp utility ([1c1397b](https://github.com/thedannywahl/cssdoc/commit/1c1397b))
- **regex:** Add generic tokenizer pattern definitions for doc-comment tags ([21dcfc7](https://github.com/thedannywahl/cssdoc/commit/21dcfc7))
- Add arkregex dependency to core and enhance structure tag highlighting ([7ea59ad](https://github.com/thedannywahl/cssdoc/commit/7ea59ad))
- **tests:** Enhance parsing tests for documentation comments and modifier matching ([0c094fe](https://github.com/thedannywahl/cssdoc/commit/0c094fe))
- Enhance regex pattern definitions with additional characters and structures ([4976d2b](https://github.com/thedannywahl/cssdoc/commit/4976d2b))
- Add CodeMirror highlighter for grammarkdown and update grammar definitions ([102656d](https://github.com/thedannywahl/cssdoc/commit/102656d))
- Replace CLASS_ATTR_RE regex with toRegExp for improved consistency and maintainability ([68d3a62](https://github.com/thedannywahl/cssdoc/commit/68d3a62))
- Add grammarkdown support with new TextMate grammar and CodeMirror highlighter ([c0837a5](https://github.com/thedannywahl/cssdoc/commit/c0837a5))
- Add CodeMirror dependencies and update grammarkdown syntax configurations ([9fda0d5](https://github.com/thedannywahl/cssdoc/commit/9fda0d5))
- **regex:** Prepare shared patterns for publication ([d1bb601](https://github.com/thedannywahl/cssdoc/commit/d1bb601))

### 🩹 Fixes

- **regex:** Correct pattern fixtures and test assertions ([c5c3278](https://github.com/thedannywahl/cssdoc/commit/c5c3278))
- **regex:** Add explicit type annotation to PATTERN_DEFINITIONS ([167ab6e](https://github.com/thedannywahl/cssdoc/commit/167ab6e))
- **regex:** Wrap unwrapped alpha in brackets for TOKEN patterns ([1c05911](https://github.com/thedannywahl/cssdoc/commit/1c05911))
- **codemirror:** Correct @structure body parsing for class selector highlighting ([c307996](https://github.com/thedannywahl/cssdoc/commit/c307996))
- **embedded:** Match configured template tags literally ([cb4fde4](https://github.com/thedannywahl/cssdoc/commit/cb4fde4))
- **config:** Annotate vite config exports for isolated declarations ([3a1a431](https://github.com/thedannywahl/cssdoc/commit/3a1a431))
- **types:** Annotate exports for isolated declarations ([5f24e47](https://github.com/thedannywahl/cssdoc/commit/5f24e47))

### 💅 Refactors

- **regex:** Update tier files to reference tier 0 character classes ([c382ba5](https://github.com/thedannywahl/cssdoc/commit/c382ba5))
- Use character classes in CSS_FUNCTION and CSS_PROPERTY_NAME ([c1dcfc6](https://github.com/thedannywahl/cssdoc/commit/c1dcfc6))
- Add CSS_IDENTIFIER_START_WITH_DASH character class ([048bec2](https://github.com/thedannywahl/cssdoc/commit/048bec2))
- Add hex digit character classes ([96426d9](https://github.com/thedannywahl/cssdoc/commit/96426d9))
- Use cssIdentifierStart in CSS_PROPERTY_NAME ([7f36764](https://github.com/thedannywahl/cssdoc/commit/7f36764))
- Extract CSSDOC_IDENTIFIER_PART character class ([65ddff5](https://github.com/thedannywahl/cssdoc/commit/65ddff5))
- Use cssdocIdentifierPart string export in templates ([c58f105](https://github.com/thedannywahl/cssdoc/commit/c58f105))
- Use Tier 0 patterns in modifier name patterns ([4e64f98](https://github.com/thedannywahl/cssdoc/commit/4e64f98))
- Add QUOTE character class to Tier 0 ([1a33d81](https://github.com/thedannywahl/cssdoc/commit/1a33d81))
- Use cssdocIdentifierPart for modifier patterns ([05f81bc](https://github.com/thedannywahl/cssdoc/commit/05f81bc))
- Use Tier 1 CSS identifiers for modifier patterns ([6e4f9e5](https://github.com/thedannywahl/cssdoc/commit/6e4f9e5))
- Use doubleDash from Tier 0 in CSS and CssDoc patterns ([e407540](https://github.com/thedannywahl/cssdoc/commit/e407540))
- Use CSS identifier rules in CSSDOC_CUSTOM_PROPERTY ([2284c85](https://github.com/thedannywahl/cssdoc/commit/2284c85))
- Modernize codemirror and tmlanguage syntax highlighters to use tier-organized regex patterns ([a78d352](https://github.com/thedannywahl/cssdoc/commit/a78d352))
- **regex:** Remove duplicate Tier 2 re-exports from index ([ce42e27](https://github.com/thedannywahl/cssdoc/commit/ce42e27))
- **regex:** Eliminate pattern duplication using getters ([9169097](https://github.com/thedannywahl/cssdoc/commit/9169097))
- **regex:** Implement pattern composition to eliminate duplication ([f31a22e](https://github.com/thedannywahl/cssdoc/commit/f31a22e))
- **regex:** Consolidate patterns into unified definitions with autogeneration ([fe9db72](https://github.com/thedannywahl/cssdoc/commit/fe9db72))
- **regex:** Simplify pattern descriptions to avoid duplication ([2cd9c0f](https://github.com/thedannywahl/cssdoc/commit/2cd9c0f))
- **regex:** Abstract PatternResolver type for composed patterns ([cfffa38](https://github.com/thedannywahl/cssdoc/commit/cfffa38))
- **regex:** Add unwrap parameter to resolver for bracket stripping ([19a61d7](https://github.com/thedannywahl/cssdoc/commit/19a61d7))
- **codemirror:** Add clarity on class selector pattern choice ([8fb2b5f](https://github.com/thedannywahl/cssdoc/commit/8fb2b5f))
- **regex+providers:** Consolidate syntax patterns with existing definitions ([fabea33](https://github.com/thedannywahl/cssdoc/commit/fabea33))
- **providers:** Use CSS_*_SOURCE exports instead of .source destructuring ([1cb05df](https://github.com/thedannywahl/cssdoc/commit/1cb05df))
- **core:** Use pattern _SOURCE exports instead of .source destructuring ([49512a9](https://github.com/thedannywahl/cssdoc/commit/49512a9))
- **codemirror:** Use tokenizer patterns from @cssdoc/regex ([8c42e7b](https://github.com/thedannywahl/cssdoc/commit/8c42e7b))
- **codemirror:** Extract tag placeholder pattern to constant ([3c04a38](https://github.com/thedannywahl/cssdoc/commit/3c04a38))
- **codemirror:** Add explicit RegExp type to TAG_NAME_PLACEHOLDER ([f1083f0](https://github.com/thedannywahl/cssdoc/commit/f1083f0))
- **codemirror:** Extract brace characters to named constants ([bb40154](https://github.com/thedannywahl/cssdoc/commit/bb40154))
- **regex+codemirror:** Hoist brace character constants to regex tier 0 ([3a294a8](https://github.com/thedannywahl/cssdoc/commit/3a294a8))
- **regex:** Compose BRACE_OPEN/BRACE_CLOSE from character tier 0 ([1a3d89b](https://github.com/thedannywahl/cssdoc/commit/1a3d89b))
- Use regex tier-0 patterns with word boundary resolver in syntax grammars ([bf8e37c](https://github.com/thedannywahl/cssdoc/commit/bf8e37c))
- Replace all .source usages with _SOURCE exports in tmlanguage ([8c52c53](https://github.com/thedannywahl/cssdoc/commit/8c52c53))
- Replace remaining -- literals with DOUBLE_DASH_SOURCE in at-rule patterns ([36066cc](https://github.com/thedannywahl/cssdoc/commit/36066cc))
- Use BRACE_OPEN_CHAR and BRACE_CLOSE_CHAR in structure pattern ([21e2cf2](https://github.com/thedannywahl/cssdoc/commit/21e2cf2))
- Use pattern definitions for INLINE_CUSTOM_MEDIA_PARAMS_RE ([2a467d8](https://github.com/thedannywahl/cssdoc/commit/2a467d8))
- Use pattern definitions for TAG_NAME_RE in configuration ([3d15a28](https://github.com/thedannywahl/cssdoc/commit/3d15a28))
- Use pattern definitions for LEADING_AT_RE in configuration ([c7c81c9](https://github.com/thedannywahl/cssdoc/commit/c7c81c9))
- Use AT_CHAR for @ prefix in tagName constructor ([2d0c2d6](https://github.com/thedannywahl/cssdoc/commit/2d0c2d6))
- Use LEADING_AT_RE in tryGetTagDefinition method ([946e1d6](https://github.com/thedannywahl/cssdoc/commit/946e1d6))
- Use pattern definitions for structure custom-media regexes ([3461b7e](https://github.com/thedannywahl/cssdoc/commit/3461b7e))
- Use arkregex.as() for structure custom-media regexes ([a577229](https://github.com/thedannywahl/cssdoc/commit/a577229))
- Use STRUCTURE_RECORD_KIND pattern for guard check in customMedia ([df5b92c](https://github.com/thedannywahl/cssdoc/commit/df5b92c))
- Declare selector attribute key regex with arkregex ([86448cd](https://github.com/thedannywahl/cssdoc/commit/86448cd))
- Use character patterns for string literals in grammar ([dcdbaee](https://github.com/thedannywahl/cssdoc/commit/dcdbaee))
- Convert COLON and DOT to tier 1, add POUND tier 1 pattern ([26b2005](https://github.com/thedannywahl/cssdoc/commit/26b2005))
- Split definitions.ts into modular definitions/ directory ([835fa8b](https://github.com/thedannywahl/cssdoc/commit/835fa8b))
- Remove types.ts and consolidate patterns ([5e2d1c5](https://github.com/thedannywahl/cssdoc/commit/5e2d1c5))
- Update Vite configuration to use UserConfig type for improved type safety ([a45d4a7](https://github.com/thedannywahl/cssdoc/commit/a45d4a7))
- Share base class reference patterns ([d972713](https://github.com/thedannywahl/cssdoc/commit/d972713))
- **providers:** Reuse shared selector primitives ([f6826ea](https://github.com/thedannywahl/cssdoc/commit/f6826ea))
- **config:** Reuse shared regex escaping ([ac3496b](https://github.com/thedannywahl/cssdoc/commit/ac3496b))
- **markdown:** Reuse shared structure patterns ([c14bee5](https://github.com/thedannywahl/cssdoc/commit/c14bee5))
- Share structure reference patterns ([121e078](https://github.com/thedannywahl/cssdoc/commit/121e078))
- Use ArkRegex for local provider patterns ([d5e3ae7](https://github.com/thedannywahl/cssdoc/commit/d5e3ae7))
- **language-server:** Reuse shared selector patterns ([aa80251](https://github.com/thedannywahl/cssdoc/commit/aa80251))
- Use ArkRegex in syntax and lint adapters ([0277da2](https://github.com/thedannywahl/cssdoc/commit/0277da2))
- **regex:** Construct adapters with ArkRegex ([b46d5f8](https://github.com/thedannywahl/cssdoc/commit/b46d5f8))
- Share selector scanning patterns ([54a3d16](https://github.com/thedannywahl/cssdoc/commit/54a3d16))
- Share permissive class reference pattern ([2421eb9](https://github.com/thedannywahl/cssdoc/commit/2421eb9))
- **language-server:** Share doc comment matcher ([abb6344](https://github.com/thedannywahl/cssdoc/commit/abb6344))
- Reuse shared characters for output escaping ([d64b038](https://github.com/thedannywahl/cssdoc/commit/d64b038))

### 📖 Documentation

- **regex:** Update README for unified definitions.ts structure ([9adbbe0](https://github.com/thedannywahl/cssdoc/commit/9adbbe0))
- **codemirror:** Clarify brace references to @cssdoc/regex definitions ([6aa2100](https://github.com/thedannywahl/cssdoc/commit/6aa2100))
- **regex:** Clarify global matching example ([b42ea24](https://github.com/thedannywahl/cssdoc/commit/b42ea24))

### 📦 Build

- **vscode:** Minify bundled extension assets ([7036cfb](https://github.com/thedannywahl/cssdoc/commit/7036cfb))

### 🏡 Chore

- **regex:** Remove backup definitions file ([8f4fcd6](https://github.com/thedannywahl/cssdoc/commit/8f4fcd6))
- Update dependencies in pnpm-workspace.yaml ([76e2903](https://github.com/thedannywahl/cssdoc/commit/76e2903))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.18.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.18.0...v0.18.1)

### 🚀 Enhancements

- Enhance CSS documentation with new visibility and stage tags ([4055bef](https://github.com/thedannywahl/cssdoc/commit/4055bef))

### 🩹 Fixes

- Add cssdoc config to dirty test fixture and update test expectations ([571cd0c](https://github.com/thedannywahl/cssdoc/commit/571cd0c))
- Resolve includeInternal option precedence and stale entry cleanup ([b7cdcee](https://github.com/thedannywahl/cssdoc/commit/b7cdcee))
- Remove unused catch parameter ([0cc78d0](https://github.com/thedannywahl/cssdoc/commit/0cc78d0))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.18.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.17.1...v0.18.0)

## v0.17.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.17.0...v0.17.1)

### 🩹 Fixes

- Mark @cssdoc/regex as private to prevent npm publishing ([60cfe8a](https://github.com/thedannywahl/cssdoc/commit/60cfe8a))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.17.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.16.2...v0.17.0)

### 🚀 Enhancements

- Implement multi-example support for doc comments ([8a36785](https://github.com/thedannywahl/cssdoc/commit/8a36785))
- **playground:** Add multi-example examples to the playground ([66b217d](https://github.com/thedannywahl/cssdoc/commit/66b217d))
- Update TypeScript compatibility to version 6.0.3 and improve error handling ([b858789](https://github.com/thedannywahl/cssdoc/commit/b858789))

### 🩹 Fixes

- **core:** Add explicit type annotations to toSorted comparators ([884689a](https://github.com/thedannywahl/cssdoc/commit/884689a))
- **dependencies:** Update TypeScript version to ^6.0.3 in package.json and pnpm-lock.yaml ([8c0525a](https://github.com/thedannywahl/cssdoc/commit/8c0525a))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.16.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.16.1...v0.16.2)

### 🚀 Enhancements

- Enhance documentation theme with improved SVG handling and background styles ([fd62eaf](https://github.com/thedannywahl/cssdoc/commit/fd62eaf))

### 🩹 Fixes

- Resolve oxlint binary path using vite-plus for correct toolchain integration ([feadf60](https://github.com/thedannywahl/cssdoc/commit/feadf60))
- Ensure footer visibility is set to false in index.md ([0ad1d78](https://github.com/thedannywahl/cssdoc/commit/0ad1d78))

### 📖 Documentation

- Clarify comments in parseStructure function regarding variant handling ([b7a25c8](https://github.com/thedannywahl/cssdoc/commit/b7a25c8))

### 🏡 Chore

- Update dependencies in pnpm-workspace.yaml and improve VSCE/OVSX publish tasks in vite.config.ts ([d8d7925](https://github.com/thedannywahl/cssdoc/commit/d8d7925))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.16.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.16.0...v0.16.1)

### 🚀 Enhancements

- Update favicon and social card assets for light and dark modes ([7cbd3ca](https://github.com/thedannywahl/cssdoc/commit/7cbd3ca))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.16.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.15.2...v0.16.0)

### 🚀 Enhancements

- **comments:** Add tests for closing behavior of CSSDoc records, fixes #41 ([#41](https://github.com/thedannywahl/cssdoc/issues/41))
- **providers:** Surface @global modifiers in modifier completions ([8a7e755](https://github.com/thedannywahl/cssdoc/commit/8a7e755))
- **core:** Support bounded max-N cardinality and nested @variant groups in @structure ([6a0f94e](https://github.com/thedannywahl/cssdoc/commit/6a0f94e))
- **emitters,providers:** Render and lint nested @variant groups and bounded cardinality ([0593283](https://github.com/thedannywahl/cssdoc/commit/0593283))
- **dependencies:** Add oxlint to ESLint plugin and workspace configurations ([b9ce501](https://github.com/thedannywahl/cssdoc/commit/b9ce501))

### 🩹 Fixes

- **config:** Actually apply cssdoc.json's globalPrecedence setting ([b813abd](https://github.com/thedannywahl/cssdoc/commit/b813abd))

### 📖 Documentation

- **authoring:** Document bounded max-N cardinality and nested @variant groups ([5b768d3](https://github.com/thedannywahl/cssdoc/commit/5b768d3))
- Update README and example files with enhanced editor capabilities and usage instructions ([79a33a2](https://github.com/thedannywahl/cssdoc/commit/79a33a2))
- Add demo images ([f06af9f](https://github.com/thedannywahl/cssdoc/commit/f06af9f))

### 🏡 Chore

- Update deps ([d883c53](https://github.com/thedannywahl/cssdoc/commit/d883c53))
- **docs:** Add demo gifs ([39019ca](https://github.com/thedannywahl/cssdoc/commit/39019ca))

### ✅ Tests

- **core:** Cover bounded max-N cardinality and nested @variant groups ([38bc539](https://github.com/thedannywahl/cssdoc/commit/38bc539))
- **providers,index,language-server:** Cover global-modifier completions and precedence ([62da995](https://github.com/thedannywahl/cssdoc/commit/62da995))
- **emitters,providers:** Cover bounded max-N cardinality and nested @variant groups ([f065fd8](https://github.com/thedannywahl/cssdoc/commit/f065fd8))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.15.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.15.1...v0.15.2)

### 🚀 Enhancements

- **tests:** Update version check to use package version ([42ef403](https://github.com/thedannywahl/cssdoc/commit/42ef403))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.15.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.15.0...v0.15.1)

### 🚀 Enhancements

- **cli:** Add per-glob rule severity overrides to cssdoc configuration ([09b16b8](https://github.com/thedannywahl/cssdoc/commit/09b16b8))
- **stylelint:** Preserve and report warning severity in diagnostics ([8445c93](https://github.com/thedannywahl/cssdoc/commit/8445c93))
- **cli:** Implement guided lint flow and enhance CLI functionality ([9f8d08f](https://github.com/thedannywahl/cssdoc/commit/9f8d08f))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.15.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.14.2...v0.15.0)

### 🚀 Enhancements

- **vscode:** Auto-format CSSDoc comments ([8798a30](https://github.com/thedannywahl/cssdoc/commit/8798a30))
- **cli:** Add @cssdoc/cli, a host-agnostic cssdoc lint ([#36](https://github.com/thedannywahl/cssdoc/pull/36))
- Add oxlint dependency ([9561b7e](https://github.com/thedannywahl/cssdoc/commit/9561b7e))

### 🩹 Fixes

- Ignore generated stylelint declaration ([923dfa8](https://github.com/thedannywahl/cssdoc/commit/923dfa8))

### 📖 Documentation

- Explain the oxlint/stylelint split for CSS doc linting ([#35](https://github.com/thedannywahl/cssdoc/pull/35))

### ✅ Tests

- Add stylelint/eslint conformance suite for valid-doc-comments ([#34](https://github.com/thedannywahl/cssdoc/pull/34))
- **eslint:** Verify valid-class-usage under oxlint jsPlugins ([#37](https://github.com/thedannywahl/cssdoc/pull/37))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.14.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.14.1...v0.14.2)

### 🚀 Enhancements

- Add fullSelector to ParsedDoc ([d9662ec](https://github.com/thedannywahl/cssdoc/commit/d9662ec))

### 🎨 Styles

- Format collect function call for better readability ([bf1b86d](https://github.com/thedannywahl/cssdoc/commit/bf1b86d))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.14.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.14.0...v0.14.1)

### 🚀 Enhancements

- Add scope handling functions and related tests for CSS modifiers ([39cb991](https://github.com/thedannywahl/cssdoc/commit/39cb991))

### 🩹 Fixes

- Update ampBase parameter to be optional in collect function ([c299df6](https://github.com/thedannywahl/cssdoc/commit/c299df6))

### ✅ Tests

- Add case for `&` behavior in nested class selectors within scope ([e92347d](https://github.com/thedannywahl/cssdoc/commit/e92347d))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.14.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.12...v0.14.0)

### 🩹 Fixes

- Pin @types/vscode to version 1.125.0 ([971bd54](https://github.com/thedannywahl/cssdoc/commit/971bd54))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.12

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.11...v0.13.12)

### 🚀 Enhancements

- Add sync-schema script and update build command to include fix option ([523a5a5](https://github.com/thedannywahl/cssdoc/commit/523a5a5))

### 🩹 Fixes

- Remove orphaned scripts/sync-schema.d.ts causing flaky formatting check ([df350b6](https://github.com/thedannywahl/cssdoc/commit/df350b6))
- Update CI workflow to run checks with --fix option for formatting and linting ([788d49b](https://github.com/thedannywahl/cssdoc/commit/788d49b))
- Remove redundant sync-schema.d.ts, revert ineffective --fix workaround ([f71f90f](https://github.com/thedannywahl/cssdoc/commit/f71f90f))
- Ignore scripts/sync-schema.d.ts in oxfmt ([0584053](https://github.com/thedannywahl/cssdoc/commit/0584053))

### 🤖 CI

- Re-run with cleared build cache ([52d71a8](https://github.com/thedannywahl/cssdoc/commit/52d71a8))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.11

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.10...v0.13.11)

### 🏡 Chore

- Update setup-vp action to v1.18.0 in CI workflows ([bbc631d](https://github.com/thedannywahl/cssdoc/commit/bbc631d))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.10

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.9...v0.13.10)

### 🚀 Enhancements

- Add prefix rewriting support for provider base-class names ([b896e8a](https://github.com/thedannywahl/cssdoc/commit/b896e8a))

### 🩹 Fixes

- Add git push command to release process ([4b874c6](https://github.com/thedannywahl/cssdoc/commit/4b874c6))
- Import ProviderRef type for enhanced provider resolution ([2737c66](https://github.com/thedannywahl/cssdoc/commit/2737c66))
- Correct formatting in config documentation and schema description ([8f35c62](https://github.com/thedannywahl/cssdoc/commit/8f35c62))

### 🏡 Chore

- Update dependencies ([a4af218](https://github.com/thedannywahl/cssdoc/commit/a4af218))
- **fmt:** Format package and workspace ([713263f](https://github.com/thedannywahl/cssdoc/commit/713263f))
- Update TypeScript version and add new dependencies ([966ac10](https://github.com/thedannywahl/cssdoc/commit/966ac10))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.9

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.8...v0.13.9)

### 🚀 Enhancements

- Enhance index merging to support non-BEM modifiers ([ce01b60](https://github.com/thedannywahl/cssdoc/commit/ce01b60))

### 💅 Refactors

- Format index merging for improved readability ([e3cb087](https://github.com/thedannywahl/cssdoc/commit/e3cb087))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.8

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.7...v0.13.8)

### 🚀 Enhancements

- Enhance modifier recognition for `&` in @scope ([5aeba50](https://github.com/thedannywahl/cssdoc/commit/5aeba50))

### 🩹 Fixes

- Update scopeName from "documentation.cssdoc" to "text.cssdoc" ([e45b432](https://github.com/thedannywahl/cssdoc/commit/e45b432))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.7

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.6...v0.13.7)

### 🩹 Fixes

- Correct typo in config file names from "csddoc" to "cssdoc" ([674968e](https://github.com/thedannywahl/cssdoc/commit/674968e))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.6

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.5...v0.13.6)

### 🚀 Enhancements

- **provider:** Add options for provider resolution and enhance config discovery ([302aabc](https://github.com/thedannywahl/cssdoc/commit/302aabc))

### 💅 Refactors

- **provider:** Simplify provider path resolution and remove glob expansion logic ([2340fc1](https://github.com/thedannywahl/cssdoc/commit/2340fc1))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.5

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.4...v0.13.5)

### 🚀 Enhancements

- **structure:** Enhance `@component` and `@member` references with cardinality support ([b125d1d](https://github.com/thedannywahl/cssdoc/commit/b125d1d))

### 💅 Refactors

- **tests:** Simplify test case for @component rendering in toMermaid ([e347e96](https://github.com/thedannywahl/cssdoc/commit/e347e96))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.4

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.3...v0.13.4)

### 🚀 Enhancements

- **structure:** Add support for parent-side member declarations ([bc4909a](https://github.com/thedannywahl/cssdoc/commit/bc4909a))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.3

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.2...v0.13.3)

### 🚀 Enhancements

- Streamline publish scripts and improve CI ENV handling ([8593221](https://github.com/thedannywahl/cssdoc/commit/8593221))
- Enhance linting rules for @affects modifiers and update tests ([c5580d9](https://github.com/thedannywahl/cssdoc/commit/c5580d9))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.1...v0.13.2)

### 🚀 Enhancements

- Add support for alias modifiers with canonical mapping and update related schema ([d7bd8f4](https://github.com/thedannywahl/cssdoc/commit/d7bd8f4))
- Add descriptions to CSSDoc tags for improved editor completions ([8a35af1](https://github.com/thedannywahl/cssdoc/commit/8a35af1))
- Enhance editor support with quick suggestions for various languages ([c26413e](https://github.com/thedannywahl/cssdoc/commit/c26413e))
- **vscode:** Update configurationDefaults for improved quick suggestions in multiple languages ([8646b88](https://github.com/thedannywahl/cssdoc/commit/8646b88))

### 🩹 Fixes

- **vscode:** Pass the OVSX_PAT token explicitly to ovsx publish ([a331a9c](https://github.com/thedannywahl/cssdoc/commit/a331a9c))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.13.0...v0.13.1)

### 🚀 Enhancements

- **tmlanguage:** Highlight dotted @component names ([359d3cc](https://github.com/thedannywahl/cssdoc/commit/359d3cc))
- **spec,core:** Add @members tag ([5a34dd2](https://github.com/thedannywahl/cssdoc/commit/5a34dd2))
- **providers,lint-core,markdown:** Validate and render @members ([44279e9](https://github.com/thedannywahl/cssdoc/commit/44279e9))

### 🩹 Fixes

- **codemirror:** Highlight record names, including dotted ones ([3794e84](https://github.com/thedannywahl/cssdoc/commit/3794e84))
- **core:** Don't flag a memberOf record's own base class as an undocumented part in a parent @scope ([234f422](https://github.com/thedannywahl/cssdoc/commit/234f422))

### 🏡 Chore

- **docs,schema:** Document and schema-sync @members and dotted @memberOf inference ([89e75bf](https://github.com/thedannywahl/cssdoc/commit/89e75bf))
- Fix formatting ([53dd7f0](https://github.com/thedannywahl/cssdoc/commit/53dd7f0))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.13.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.12.0...v0.13.0)

### 🚀 Enhancements

- **core:** Support attribute-reflected cssstate for ARIA/data-* state hooks ([35e4172](https://github.com/thedannywahl/cssdoc/commit/35e4172))
- **structure:** Resolve every alternative in a comma-separated @structure selector list ([40e6641](https://github.com/thedannywahl/cssdoc/commit/40e6641))
- **structure:** Add @memberOf for declared sub-component family membership ([9392ae0](https://github.com/thedannywahl/cssdoc/commit/9392ae0))
- **modifier:** Add @affects inline marker for cross-record modifier effects ([e324a15](https://github.com/thedannywahl/cssdoc/commit/e324a15))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.12.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.11.0...v0.12.0)

### 🚀 Enhancements

- Add global modifier support and precedence model for CSS documentation ([88f5d3c](https://github.com/thedannywahl/cssdoc/commit/88f5d3c))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.11.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.10.2...v0.11.0)

### 🚀 Enhancements

- Enhance documentation tracking for modifiers and parts with line spans ([0db7292](https://github.com/thedannywahl/cssdoc/commit/0db7292))
- Add support for @interaction markers in modifiers, exempting them from CSS checks ([914ac64](https://github.com/thedannywahl/cssdoc/commit/914ac64))
- Add support for @variant blocks in @structure to enhance component documentation ([0f51a24](https://github.com/thedannywahl/cssdoc/commit/0f51a24))
- Mask template literal interpolations in scanClassUsages to preserve static prefixes ([829e834](https://github.com/thedannywahl/cssdoc/commit/829e834))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.10.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.10.1...v0.10.2)

### 🚀 Enhancements

- **prose:** Add normalizeProseMarkdown function and update renderEntry to use it ([b9847bb](https://github.com/thedannywahl/cssdoc/commit/b9847bb))

### 🩹 Fixes

- **tests:** Format multiline expectations for remarks and accessibility ([49804a0](https://github.com/thedannywahl/cssdoc/commit/49804a0))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.10.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.10.0...v0.10.1)

### 🚀 Enhancements

- **core:** Add StructureNode.colocated; parse and classify :is() co-location ([3188a17](https://github.com/thedannywahl/cssdoc/commit/3188a17))
- **providers:** Lint and hover for :is() co-located structure nodes ([ec96ecc](https://github.com/thedannywahl/cssdoc/commit/ec96ecc))
- **markdown:** Render :is() co-located nodes in text tree and Subcomponents ([37fb0bf](https://github.com/thedannywahl/cssdoc/commit/37fb0bf))
- **json:** Add colocated property to StructureNode schema ([901d6c2](https://github.com/thedannywahl/cssdoc/commit/901d6c2))

### 📖 Documentation

- **layouts:** Add co-located component section for :is() syntax ([7526f75](https://github.com/thedannywahl/cssdoc/commit/7526f75))
- **layouts:** Clarify co-located component containment and usage of :is() pseudo ([daa2a2e](https://github.com/thedannywahl/cssdoc/commit/daa2a2e))

### 🏡 Chore

- Bump deps ([a60f03b](https://github.com/thedannywahl/cssdoc/commit/a60f03b))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.10.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.9.0...v0.10.0)

### 🚀 Enhancements

- Add coverage directory to .gitignore ([bd82044](https://github.com/thedannywahl/cssdoc/commit/bd82044))
- **providers:** Add layout/structure/element diagnostics ([3f69c6e](https://github.com/thedannywahl/cssdoc/commit/3f69c6e))
- **config:** Add layout kind and new diagnostic rule IDs to schema ([2d6ff70](https://github.com/thedannywahl/cssdoc/commit/2d6ff70))
- **core:** Add custom-media profile syntax and declaration builder ([0aae85c](https://github.com/thedannywahl/cssdoc/commit/0aae85c))
- **syntax:** Add at-rule injection grammar for cssdoc structure refs ([0e0d7f9](https://github.com/thedannywahl/cssdoc/commit/0e0d7f9))
- **spec:** Add @stable modifier tag ([1746a38](https://github.com/thedannywahl/cssdoc/commit/1746a38))
- **markdown:** Add includeAnnotations and includeDecorators render options ([c139421](https://github.com/thedannywahl/cssdoc/commit/c139421))

### 📖 Documentation

- Add layouts guide and update authoring/config/linting docs ([bea8d14](https://github.com/thedannywahl/cssdoc/commit/bea8d14))

### 🏡 Chore

- **examples:** Demonstrate layouts, annotations, refs, decorators, @stable ([9c36191](https://github.com/thedannywahl/cssdoc/commit/9c36191))
- Update pnpm lockfile and workspace config ([4cdb648](https://github.com/thedannywahl/cssdoc/commit/4cdb648))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.9.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.8.1...v0.9.0)

### 🚀 Enhancements

- **core:** Add annotations/refs parsing and decorator lint semantics ([9134f9e](https://github.com/thedannywahl/cssdoc/commit/9134f9e))
- **config:** Add strict rule keys and ruleOptions support ([bf3b542](https://github.com/thedannywahl/cssdoc/commit/bf3b542))
- **emitters:** Render annotations and refs across outputs ([740cdd5](https://github.com/thedannywahl/cssdoc/commit/740cdd5))

### 💅 Refactors

- Clean up code formatting and improve readability in multiple files ([5d7bdf6](https://github.com/thedannywahl/cssdoc/commit/5d7bdf6))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.8.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.8.0...v0.8.1)

### 🚀 Enhancements

- Enhance @part handling for descendant chains and aliasing in parser ([52c1ba1](https://github.com/thedannywahl/cssdoc/commit/52c1ba1))

### 📖 Documentation

- Update authoring guide and grammar for @modifier and @wrapper tags ([d1054e4](https://github.com/thedannywahl/cssdoc/commit/d1054e4))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.8.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.10...v0.8.0)

### 🚀 Enhancements

- **spec,core:** ⚠️  Add @selector tag; deprecate @class as alias ([cacb9c4](https://github.com/thedannywahl/cssdoc/commit/cacb9c4))
- **core,index,providers:** ⚠️  @part accepts non-class selectors with optional alias ([8ee0008](https://github.com/thedannywahl/cssdoc/commit/8ee0008))
- **core,markdown:** ParseStructure handles @scope at-rules as scope-boundary StructureNodes ([7068b00](https://github.com/thedannywahl/cssdoc/commit/7068b00))

### 🩹 Fixes

- Add missing image to README for better visibility ([4a56ee5](https://github.com/thedannywahl/cssdoc/commit/4a56ee5))
- **providers:** Correct name-not-in-css false positive for attribute-selector @part ([b7ddb4d](https://github.com/thedannywahl/cssdoc/commit/b7ddb4d))
- **index:** Recurse into nested CSS rule nodes in scanNodes ([f6e7980](https://github.com/thedannywahl/cssdoc/commit/f6e7980))
- **core:** Recurse into nested CSS rule nodes in collect ([474f372](https://github.com/thedannywahl/cssdoc/commit/474f372))
- **language-server:** Guard createIndex in rebuild() against PostCSS parse errors ([63c7383](https://github.com/thedannywahl/cssdoc/commit/63c7383))

### 💅 Refactors

- **parse:** Improve code readability with consistent formatting ([d4063e1](https://github.com/thedannywahl/cssdoc/commit/d4063e1))

### 📖 Documentation

- Comprehensive docs sweep for @selector, @part, @scope, and CSS nesting ([0234869](https://github.com/thedannywahl/cssdoc/commit/0234869))
- **examples:** Replace pendo-specific example with generic x-banner web component ([c6e35f8](https://github.com/thedannywahl/cssdoc/commit/c6e35f8))

#### ⚠️ Breaking Changes

- **spec,core:** ⚠️  Add @selector tag; deprecate @class as alias ([cacb9c4](https://github.com/thedannywahl/cssdoc/commit/cacb9c4))
- **core,index,providers:** ⚠️  @part accepts non-class selectors with optional alias ([8ee0008](https://github.com/thedannywahl/cssdoc/commit/8ee0008))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.10

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.9...v0.7.10)

### 🩹 Fixes

- **scope:** Correct scopeName to match CSS documentation standards ([4246fa6](https://github.com/thedannywahl/cssdoc/commit/4246fa6))
- Standardize quotes in minimumReleaseAgeExclude section ([a9b5cc2](https://github.com/thedannywahl/cssdoc/commit/a9b5cc2))

### 🏡 Chore

- Update dependencies ([8ed8651](https://github.com/thedannywahl/cssdoc/commit/8ed8651))

### ✅ Tests

- Add regression tests for TSDoc comment handling in CSS projection ([08ac979](https://github.com/thedannywahl/cssdoc/commit/08ac979))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.9

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.8...v0.7.9)

### 🚀 Enhancements

- Enhance modifier name grammar with suffix, chained, and attribute forms ([5719ac7](https://github.com/thedannywahl/cssdoc/commit/5719ac7))
- Enhance Vite configuration to ignore worktree directories in linting and formatting ([dee5e7a](https://github.com/thedannywahl/cssdoc/commit/dee5e7a))
- **markdown:** Group sidebar and index by @group, not only by record kind ([231c242](https://github.com/thedannywahl/cssdoc/commit/231c242))
- **config:** Add render.groups for explicit sidebar group order ([083dfc7](https://github.com/thedannywahl/cssdoc/commit/083dfc7))
- **typedoc:** Forward groups through the emit path ([187cdb5](https://github.com/thedannywahl/cssdoc/commit/187cdb5))

### 🩹 Fixes

- Exclude engineering-log.md from src processing ([87fc762](https://github.com/thedannywahl/cssdoc/commit/87fc762))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.8

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.7...v0.7.8)

### ✅ Tests

- Add tests for TypeScript config command globs handling in diagnostics, hover, and definition ([3f67a3b](https://github.com/thedannywahl/cssdoc/commit/3f67a3b))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.7

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.6...v0.7.7)

### 🩹 Fixes

- **embedded:** Ignore comment-like globs ([d9b839b](https://github.com/thedannywahl/cssdoc/commit/d9b839b))

### 📖 Documentation

- Add AGENTS.md and engineering log ([fc1e890](https://github.com/thedannywahl/cssdoc/commit/fc1e890))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.6

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.5...v0.7.6)

### 🩹 Fixes

- **vscode:** Serialize and debounce client restarts to stop server leak ([f771578](https://github.com/thedannywahl/cssdoc/commit/f771578))
- **core:** Accept upper-case and PascalCase base classes in inference ([47f85bf](https://github.com/thedannywahl/cssdoc/commit/47f85bf))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.5

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.4...v0.7.5)

### 🩹 Fixes

- **render:** Wrap only the marker word in classNames spans, not the prose ([3c24ec8](https://github.com/thedannywahl/cssdoc/commit/3c24ec8))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.4

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.3...v0.7.4)

### 🩹 Fixes

- **parse:** Improve class name resolution for masked prefixes in bare rules ([4d14bb0](https://github.com/thedannywahl/cssdoc/commit/4d14bb0))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.3

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.2...v0.7.3)

### 🩹 Fixes

- **typedoc:** Forward classNames through emitCssApi to the renderer ([747df10](https://github.com/thedannywahl/cssdoc/commit/747df10))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.1...v0.7.2)

### 🚀 Enhancements

- **render:** Add classNames option for customizable styling of deprecation and release-stage markers ([f9125fe](https://github.com/thedannywahl/cssdoc/commit/f9125fe))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.7.0...v0.7.1)

### 🚀 Enhancements

- **schema:** Enhance JSON schema structure and add sync script for consistency ([736eb0e](https://github.com/thedannywahl/cssdoc/commit/736eb0e))

### 🏡 Chore

- Update dependencies in pnpm-workspace.yaml ([d0dd182](https://github.com/thedannywahl/cssdoc/commit/d0dd182))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.7.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.6.1...v0.7.0)

### 🚀 Enhancements

- **config:** Providers field + resolveProviders (cross-provider consumption, phase 1) ([fa86349](https://github.com/thedannywahl/cssdoc/commit/fa86349))
- **language-server,lint-core,plugins:** Consume providers in lint + hover (phase 2) ([9f36457](https://github.com/thedannywahl/cssdoc/commit/9f36457))
- **markdown:** Cross-link provider components in generated docs (phase 3) ([4a939a3](https://github.com/thedannywahl/cssdoc/commit/4a939a3))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.6.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.6.0...v0.6.1)

### 🩹 Fixes

- **core,providers:** Render @wrapper prose in the mermaid diagram and the hover ([78735f9](https://github.com/thedannywahl/cssdoc/commit/78735f9))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.6.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.5.4...v0.6.0)

### 🚀 Enhancements

- **index,providers,language-server:** Resolve var() chains + attribute-selector & cross-component hover ([c2cb0aa](https://github.com/thedannywahl/cssdoc/commit/c2cb0aa))
- **core,index,providers,emitters:** Document native pseudo-elements (@pseudo + derivation) ([4ad1d57](https://github.com/thedannywahl/cssdoc/commit/4ad1d57))
- **core,config,providers:** Inline-comment prose, inlineComments mode, and @todo ([8f7f775](https://github.com/thedannywahl/cssdoc/commit/8f7f775))
- **core,providers,emitters:** Optional-ancestor wrappers in @structure (+ @wrapper prose) ([f45040a](https://github.com/thedannywahl/cssdoc/commit/f45040a))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.5.4

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.5.3...v0.5.4)

### 🚀 Enhancements

- **core,providers,markdown:** Markdown @example (prose + fenced code) ([32ab62e](https://github.com/thedannywahl/cssdoc/commit/32ab62e))

### 🩹 Fixes

- **dependencies:** Update postcss version to ^8.5.19 in lockfile and workspace ([21ed041](https://github.com/thedannywahl/cssdoc/commit/21ed041))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.5.3

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.5.2...v0.5.3)

### 🩹 Fixes

- **providers,language-server:** Full hover card on empty sectionOrder; unmask card interpolations ([1c87df9](https://github.com/thedannywahl/cssdoc/commit/1c87df9))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.5.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.5.1...v0.5.2)

### 🚀 Enhancements

- **structure:** Mirror the flowchart's classification in the text tree ([1009627](https://github.com/thedannywahl/cssdoc/commit/1009627))
- **config:** Render.structureView to choose text / diagram / both ([6fa6e71](https://github.com/thedannywahl/cssdoc/commit/6fa6e71))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.5.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.5.0...v0.5.1)

### 🚀 Enhancements

- **mermaid:** Render `@structure` as a classified, cardinality-aware flowchart ([df34e2d](https://github.com/thedannywahl/cssdoc/commit/df34e2d))

### 🩹 Fixes

- **providers,language-server:** Recognize cross-file @structure siblings and unmask interpolations ([73b9ec7](https://github.com/thedannywahl/cssdoc/commit/73b9ec7))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.5.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.4.2...v0.5.0)

### 🚀 Enhancements

- **docs:** Add social card and Open Graph/Twitter meta for link unfurling ([9919257](https://github.com/thedannywahl/cssdoc/commit/9919257))
- **docs:** Flesh out meta tags — longer description, Twitter, JSON-LD ([7bf4dcd](https://github.com/thedannywahl/cssdoc/commit/7bf4dcd))
- **core:** Add parse-free @cssdoc/core/lite entry (no postcss) ([321c388](https://github.com/thedannywahl/cssdoc/commit/321c388))
- **providers:** Make name-not-in-css attribute-aware; add * wildcards, exempt deprecated ([70f43cf](https://github.com/thedannywahl/cssdoc/commit/70f43cf))
- **core:** Derive `*` family modifiers from [class*=…] selectors ([1ec0cb3](https://github.com/thedannywahl/cssdoc/commit/1ec0cb3))
- **index:** Resolve concrete usages to `*` family modifiers ([b94b0ec](https://github.com/thedannywahl/cssdoc/commit/b94b0ec))
- **config,markdown,plugins:** Drive docs render + lint from cssdoc.json ([e4e2183](https://github.com/thedannywahl/cssdoc/commit/e4e2183))
- **core:** @structure cardinality (:card) and slot content nodes ([333bb2e](https://github.com/thedannywahl/cssdoc/commit/333bb2e))
- **providers:** Accept sibling components as @structure children ([e28ba80](https://github.com/thedannywahl/cssdoc/commit/e28ba80))
- **markdown:** Render @structure content, cardinality, and a Subcomponents list ([0a4b47a](https://github.com/thedannywahl/cssdoc/commit/0a4b47a))
- **structure:** Add `:opt` and `:more` cardinality shorthands ([ba37525](https://github.com/thedannywahl/cssdoc/commit/ba37525))

### 🩹 Fixes

- **docs:** Add image to Schema.org JSON-LD ([20b2ec5](https://github.com/thedannywahl/cssdoc/commit/20b2ec5))

### 💅 Refactors

- **structure:** Use word pseudos for cardinality (:optional/:many/:one-or-more) ([b078c4e](https://github.com/thedannywahl/cssdoc/commit/b078c4e))

### 📖 Documentation

- **spec:** Document * wildcard families and name-not-in-css matching ([7a65b74](https://github.com/thedannywahl/cssdoc/commit/7a65b74))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.4.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.4.1...v0.4.2)

### 🩹 Fixes

- **docs:** Add title to Playground documentation ([61ddc80](https://github.com/thedannywahl/cssdoc/commit/61ddc80))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.4.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.4.0...v0.4.1)

### 🚀 Enhancements

- **providers:** Add a reason suffix to suppression directives ([49f8e6a](https://github.com/thedannywahl/cssdoc/commit/49f8e6a))
- **eslint:** Check dynamic class bindings in valid-class-usage ([90b6ca5](https://github.com/thedannywahl/cssdoc/commit/90b6ca5))
- **hover:** Link property syntaxes to MDN and make section order configurable ([c4c2505](https://github.com/thedannywahl/cssdoc/commit/c4c2505))

### 🩹 Fixes

- **core:** Export CssSource/CssTokenConsumed/CssRelated; fix docs interpolation ([b906ee2](https://github.com/thedannywahl/cssdoc/commit/b906ee2))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.4.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.3.3...v0.4.0)

### 🚀 Enhancements

- **spec:** Add @tokens, @usage, @compat, and @related tags ([592c714](https://github.com/thedannywahl/cssdoc/commit/592c714))
- **core:** ⚠️ Enrich consumed tokens and add usage/compat/related/source ([1911c00](https://github.com/thedannywahl/cssdoc/commit/1911c00))
- **markdown:** Add usage, browser-support, related, and source surfaces ([5a486c2](https://github.com/thedannywahl/cssdoc/commit/5a486c2))
- **json:** ⚠️ Emit consumed tokens as objects; add usage/compat/related/source ([b4529fe](https://github.com/thedannywahl/cssdoc/commit/b4529fe))
- **typedoc:** Thread resolveSource, importSnippet, and sectionOrder options ([c98240f](https://github.com/thedannywahl/cssdoc/commit/c98240f))

### 🩹 Fixes

- **docs:** Render consumed tokens by name in the playground ([6c933e7](https://github.com/thedannywahl/cssdoc/commit/6c933e7))

### 📖 Documentation

- Document the new tags and markdown emitter options ([5b1b195](https://github.com/thedannywahl/cssdoc/commit/5b1b195))

### 🏡 Chore

- **tmlanguage:** Regenerate injection grammar for the new tags ([f30b0a4](https://github.com/thedannywahl/cssdoc/commit/f30b0a4))
- Update postcss and eslint versions to 8.5.17 and 10.7.0 respectively ([8184981](https://github.com/thedannywahl/cssdoc/commit/8184981))

#### ⚠️ Breaking Changes

- **core:** ⚠️ Enrich consumed tokens and add usage/compat/related/source ([1911c00](https://github.com/thedannywahl/cssdoc/commit/1911c00))
- **json:** ⚠️ Emit consumed tokens as objects; add usage/compat/related/source ([b4529fe](https://github.com/thedannywahl/cssdoc/commit/b4529fe))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.3.3

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.3.2...v0.3.3)

### 🩹 Fixes

- Edge cases for VS Code plugin ([ee2aeee](https://github.com/thedannywahl/cssdoc/commit/ee2aeee))
- Update playground instructions for clarity and usability ([157daf9](https://github.com/thedannywahl/cssdoc/commit/157daf9))

### 🏡 Chore

- Update dependencies for CodeMirror packages ([d66d9e2](https://github.com/thedannywahl/cssdoc/commit/d66d9e2))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.3.2

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.3.1...v0.3.2)

### 🏡 Chore

- Add vitepress-plugin-llms to pnpm workspace catalog ([9c70458](https://github.com/thedannywahl/cssdoc/commit/9c70458))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.3.1

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.3.0...v0.3.1)

### 🩹 Fixes

- Esm calls in VS Code server bundle ([14d885c](https://github.com/thedannywahl/cssdoc/commit/14d885c))
- Add css-tree shim for improved compatibility with bundled builds ([a26c658](https://github.com/thedannywahl/cssdoc/commit/a26c658))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.3.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.2.0...v0.3.0)

### 🚀 Enhancements

- **core:** Allow an array of modifier separators ([6ce8e45](https://github.com/thedannywahl/cssdoc/commit/6ce8e45))
- **lint:** Add configurable name-case rules for class names ([b533e81](https://github.com/thedannywahl/cssdoc/commit/b533e81))
- **language-server:** Per-package cssdoc.json config with live reload ([8597b32](https://github.com/thedannywahl/cssdoc/commit/8597b32))
- Enhance CodeEditor and playground with improved linting rules and configurations ([9762c0c](https://github.com/thedannywahl/cssdoc/commit/9762c0c))
- Add @cssdoc/codemirror extension for highlighting cssdoc tags in CSS comments ([6090d0e](https://github.com/thedannywahl/cssdoc/commit/6090d0e))
- Add grammar specification and validation test for CssDoc ([6ce8f00](https://github.com/thedannywahl/cssdoc/commit/6ce8f00))
- Add support for jsonc configuration files and enhance modifier conventions ([c70693c](https://github.com/thedannywahl/cssdoc/commit/c70693c))
- Refactor HTML generation in presets and add TypeScript configuration ([ddc4972](https://github.com/thedannywahl/cssdoc/commit/ddc4972))
- Enhance CSS documentation with shadow parts and native pseudo-class states ([8d207fb](https://github.com/thedannywahl/cssdoc/commit/8d207fb))
- Enhance modifier and part handling in CSS documentation and diagnostics ([94e9da7](https://github.com/thedannywahl/cssdoc/commit/94e9da7))
- Enhance @structure support with nested CSS and description handling ([2b10772](https://github.com/thedannywahl/cssdoc/commit/2b10772))
- Add support for @structure highlighting in CSS documentation ([59b33e9](https://github.com/thedannywahl/cssdoc/commit/59b33e9))
- Add DEFAULT_STATE_PSEUDO_CLASSES export to index ([3b5e15e](https://github.com/thedannywahl/cssdoc/commit/3b5e15e))
- **embedded:** Add @cssdoc/embedded package for extracting CSS from various sources ([eb9d6de](https://github.com/thedannywahl/cssdoc/commit/eb9d6de))
- Add support for SCSS and Less dialects in cssdoc ([0249f47](https://github.com/thedannywahl/cssdoc/commit/0249f47))
- Add class usage scanning for JSX, Vue, and Svelte templates ([eb3fec6](https://github.com/thedannywahl/cssdoc/commit/eb3fec6))
- Implement cssdoc comment directives for inline suppression and error expectations ([f8c2b22](https://github.com/thedannywahl/cssdoc/commit/f8c2b22))
- Update documentation and package structure for improved clarity and usability ([80c93c8](https://github.com/thedannywahl/cssdoc/commit/80c93c8))

### 🩹 Fixes

- **changelog:** Update version from v0.1.0 to v0.2.0 ([b406332](https://github.com/thedannywahl/cssdoc/commit/b406332))
- **docs:** Publish cssdoc.schema.json to the docs site ([1eafbb0](https://github.com/thedannywahl/cssdoc/commit/1eafbb0))

### 💅 Refactors

- **release-changelog:** Remove unused changelog cleaning logic ([e0afc1f](https://github.com/thedannywahl/cssdoc/commit/e0afc1f))
- Simplify and clarify comments in CssDoc grammar specification ([edbe53c](https://github.com/thedannywahl/cssdoc/commit/edbe53c))

### 📖 Documentation

- Add Example + Playground reference pages ([ea51b15](https://github.com/thedannywahl/cssdoc/commit/ea51b15))

### 📦 Build

- Move root package.json scripts to vite.config.ts tasks ([7101ff2](https://github.com/thedannywahl/cssdoc/commit/7101ff2))

### 🤖 CI

- **release:** Title changelog sections by version, not the compare range ([782bf3e](https://github.com/thedannywahl/cssdoc/commit/782bf3e))
- **release:** Title changelog by version and drop the compare-changes line ([0c0c35e](https://github.com/thedannywahl/cssdoc/commit/0c0c35e))
- Use the setup-vp action instead of pnpm exec ([e20a988](https://github.com/thedannywahl/cssdoc/commit/e20a988))
- **docs:** Deploy docs on a successful release, not on every push ([4224e27](https://github.com/thedannywahl/cssdoc/commit/4224e27))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.2.0

[compare changes](https://github.com/thedannywahl/cssdoc/compare/v0.1.0...main)

### 🚀 Enhancements

- **vscode:** Auto-detect documented CSS with include/exclude globs ([a562183](https://github.com/thedannywahl/cssdoc/commit/a562183))
- **core:** ⚠️ Configurable modifier convention ([a705fd3](https://github.com/thedannywahl/cssdoc/commit/a705fd3))

### 📖 Documentation

- Rewrite the VS Code extension README for consumers + add install links ([d40d528](https://github.com/thedannywahl/cssdoc/commit/d40d528))

### 🤖 CI

- **release:** Make extension publishing resilient ([05bf62c](https://github.com/thedannywahl/cssdoc/commit/05bf62c))
- **release:** Switch npm publish to OIDC trusted publishing ([8fe9e9d](https://github.com/thedannywahl/cssdoc/commit/8fe9e9d))

#### ⚠️ Breaking Changes

- **core:** ⚠️ Configurable modifier convention ([a705fd3](https://github.com/thedannywahl/cssdoc/commit/a705fd3))

### ❤️ Contributors

- Danny Wahl <danny@iywahl.com>

## v0.1.0

The first public release of cssdoc — TSDoc, for CSS. You write structured `/** … */` doc comments above
your CSS; cssdoc parses those comments _plus the stylesheet itself_ into a serializable model, and a
family of small packages turns that model into documentation, standard-format exports, lint rules, and
editor IntelliSense. The machine facts — base classes, `-modifier` families, parts, registered custom
properties, functions, keyframes, layers, and conditions — are read from the actual selectors and
at-rules, so the docs can't drift from what ships.

### Core

- **`@cssdoc/core`** — the parser and model. An AST-first extractor over doc comments and the PostCSS
  tree, with an expansive, TSDoc-modeled tag vocabulary (record, block, modifier, and inline tags)
  covering the modern CSSOM surface. The doc-comment grammar is defined by a formal grammarkdown spec.
- **`@cssdoc/config`** — loads and validates a `cssdoc.json` (custom tags, `extends` chains), the way
  `@microsoft/tsdoc-config` configures TSDoc.
- **`@cssdoc/index`** — a queryable semantic index over the model, with source spans and a host-agnostic
  usage abstraction shared by the linters and the language server.

### Emitters

- **`@cssdoc/markdown`** — renders the model to Markdown pages plus a sidebar.
- **`@cssdoc/html`** — a standalone HTML reference.
- **`@cssdoc/json`** — the model as JSON, with a JSON Schema.
- **`@cssdoc/llms`** — an `llms.txt`-style digest.

### Standard-format generators

- **`@cssdoc/vscode-custom-data`**, **`@cssdoc/cem`** (Custom Elements Manifest), and **`@cssdoc/dtcg`**
  (W3C Design Tokens) — export the model into the formats other tools already understand.

### Linting

- **`@cssdoc/lint-core`** with **`@cssdoc/stylelint-plugin`** and **`@cssdoc/eslint-plugin`** — one shared
  rule core, two linters. Three kinds of check:
  - doc-comment hygiene (missing summaries, undocumented or drifted modifiers and parts);
  - consumer-side class usage — the classes your HTML and JSX apply, including chained `-modifiers`, are
    validated against the documented surface;
  - registered-property value checks — values are matched against a custom property's `@property`
    `syntax`, flagging a bad `initial-value`, assignment, or `var()` fallback (runtime substitutions and
    CSS-wide keywords are skipped).

### TypeDoc integration

- **`@cssdoc/typedoc`** — a TypeDoc plugin that renders a CSS reference alongside a TypeScript API build
  and merges it into the same sidebar.

### Editor support

- **`@cssdoc/language-server`** — an editor-agnostic LSP server: completions, hover, go-to-definition,
  deprecation quick-fixes, and live diagnostics for CSS documents.
- The **cssdoc VS Code extension** ships the language server and a TextMate injection grammar, published
  to the VS Code Marketplace and Open VSX.

### Syntax highlighting

- **`@cssdoc/tmlanguage`** — a TextMate injection grammar that highlights cssdoc doc-comment tags inside
  CSS comments, the way TSDoc highlights JSDoc.
- **`@cssdoc/grammarkdown-tmlanguage`** — a TextMate grammar for the grammarkdown notation.

### Documentation

- A VitePress documentation site at [cssdoc.dev](https://cssdoc.dev), including a generated API
  reference and the grammar spec.
