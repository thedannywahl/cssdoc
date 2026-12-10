# @cssdoc/providers

`@cssdoc/providers` — the host-agnostic language-service core. It exposes diagnostics (author-side
hygiene and consumer-side usage), completions, hover, and definitions over a `@cssdoc/index`, built
from modular aspect modules. Every adapter — the Stylelint and ESLint plugins, and the language
server — is a thin translation of these into its host's API.

`highlightDocComment` in `@cssdoc/providers/highlighting` reports source-mapped tags, header
arguments, dividers, inline tags, protected code, and Markdown constructs in Markdown-mode prose.
Structure and directive tokens use the shared CSS tokenizer.

`hoverForClass` accepts a reference render context for destinations and provider prefixes.
Pass the project's `lookupFor` for inherited prose and select `view: "author"` to include
internal records and labeled private guidance. Public view omits private content.

`@cssdoc/lint-core` adapts providers for standalone linting. Hosts with a loaded config can use
`lintOptionsForFile(config, path, hostOptions)` to apply file overrides before host options.
Editors holding source and sibling indexes can use `lintIndexedCssDocs` with resolved policy.

## Variables

- [ASPECTS](variables/ASPECTS.md)

## References

### applyDirectives

Re-exports [applyDirectives](../cssdoc/functions/applyDirectives.md)

***

### checkClassUsage

Re-exports [checkClassUsage](../cssdoc/functions/checkClassUsage.md)

***

### checkPropertyAssignments

Re-exports [checkPropertyAssignments](../cssdoc/functions/checkPropertyAssignments.md)

***

### checkPropertyUsage

Re-exports [checkPropertyUsage](../cssdoc/functions/checkPropertyUsage.md)

***

### completeClasses

Re-exports [completeClasses](../cssdoc/functions/completeClasses.md)

***

### completeCustomProperties

Re-exports [completeCustomProperties](../cssdoc/functions/completeCustomProperties.md)

***

### completeDirectiveTags

Re-exports [completeDirectiveTags](../cssdoc/functions/completeDirectiveTags.md)

***

### completeFunctions

Re-exports [completeFunctions](../cssdoc/functions/completeFunctions.md)

***

### Completion

Re-exports [Completion](../cssdoc/interfaces/Completion.md)

***

### CompletionKind

Re-exports [CompletionKind](../cssdoc/type-aliases/CompletionKind.md)

***

### cssPart

Re-exports [cssPart](../cssdoc/variables/cssPart.md)

***

### customProperty

Re-exports [customProperty](../cssdoc/variables/customProperty.md)

***

### CustomPropertyReferenceSite

Re-exports [CustomPropertyReferenceSite](../cssdoc/interfaces/CustomPropertyReferenceSite.md)

***

### customPropertyReferenceSites

Re-exports [customPropertyReferenceSites](../cssdoc/functions/customPropertyReferenceSites.md)

***

### DEFAULT\_RULE\_OPTIONS

Re-exports [DEFAULT_RULE_OPTIONS](../cssdoc/variables/DEFAULT_RULE_OPTIONS.md)

***

### DEFAULT\_RULE\_SEVERITIES

Re-exports [DEFAULT_RULE_SEVERITIES](../cssdoc/variables/DEFAULT_RULE_SEVERITIES.md)

***

### definitionForClass

Re-exports [definitionForClass](../cssdoc/functions/definitionForClass.md)

***

### definitionForCustomProperty

Re-exports [definitionForCustomProperty](../cssdoc/functions/definitionForCustomProperty.md)

***

### definitionForFunction

Re-exports [definitionForFunction](../cssdoc/functions/definitionForFunction.md)

***

### Diagnostic

Re-exports [Diagnostic](../cssdoc/interfaces/Diagnostic.md)

***

### DiagnosticFix

Re-exports [DiagnosticFix](../cssdoc/interfaces/DiagnosticFix.md)

***

### DirectiveHighlight

Re-exports [DirectiveHighlight](../cssdoc/interfaces/DirectiveHighlight.md)

***

### DirectiveTagCompletion

Re-exports [DirectiveTagCompletion](../cssdoc/interfaces/DirectiveTagCompletion.md)

***

### DocHighlight

Re-exports [DocHighlight](highlighting/interfaces/DocHighlight.md)

***

### elementUsage

Re-exports [elementUsage](../cssdoc/functions/elementUsage.md)

***

### func

Re-exports [func](../cssdoc/variables/func.md)

***

### hasExplicitRuleSeverity

Re-exports [hasExplicitRuleSeverity](../cssdoc/functions/hasExplicitRuleSeverity.md)

***

### highlightDirectives

Re-exports [highlightDirectives](../cssdoc/functions/highlightDirectives.md)

***

### highlightDocComment

Re-exports [highlightDocComment](highlighting/functions/highlightDocComment.md)

***

### Hover

Re-exports [Hover](../cssdoc/interfaces/Hover.md)

***

### HOVER\_SECTION\_KEYS

Re-exports [HOVER_SECTION_KEYS](../cssdoc/variables/HOVER_SECTION_KEYS.md)

***

### HoverDetail

Re-exports [HoverDetail](../cssdoc/type-aliases/HoverDetail.md)

***

### hoverForClass

Re-exports [hoverForClass](../cssdoc/functions/hoverForClass.md)

***

### hoverForCustomProperty

Re-exports [hoverForCustomProperty](../cssdoc/functions/hoverForCustomProperty.md)

***

### hoverForFunction

Re-exports [hoverForFunction](../cssdoc/functions/hoverForFunction.md)

***

### HoverPresentation

Re-exports [HoverPresentation](../cssdoc/type-aliases/HoverPresentation.md)

***

### HoverReferenceContext

Re-exports [HoverReferenceContext](../cssdoc/interfaces/HoverReferenceContext.md)

***

### HoverSectionKey

Re-exports [HoverSectionKey](../cssdoc/type-aliases/HoverSectionKey.md)

***

### HoverSectionMode

Re-exports [HoverSectionMode](../cssdoc/type-aliases/HoverSectionMode.md)

***

### HoverSectionOrder

Re-exports [HoverSectionOrder](../cssdoc/type-aliases/HoverSectionOrder.md)

***

### HoverSections

Re-exports [HoverSections](../cssdoc/type-aliases/HoverSections.md)

***

### linkSyntax

Re-exports [linkSyntax](../cssdoc/functions/linkSyntax.md)

***

### lintModel

Re-exports [lintModel](../cssdoc/functions/lintModel.md)

***

### matchesSyntax

Re-exports [matchesSyntax](../cssdoc/functions/matchesSyntax.md)

***

### mdnUrlForType

Re-exports [mdnUrlForType](../cssdoc/functions/mdnUrlForType.md)

***

### modifier

Re-exports [modifier](../cssdoc/variables/modifier.md)

***

### NAME\_CASE\_PRESETS

Re-exports [NAME_CASE_PRESETS](../cssdoc/variables/NAME_CASE_PRESETS.md)

***

### NameCase

Re-exports [NameCase](../cssdoc/type-aliases/NameCase.md)

***

### NamingRules

Re-exports [NamingRules](../cssdoc/interfaces/NamingRules.md)

***

### parseDirectives

Re-exports [parseDirectives](../cssdoc/functions/parseDirectives.md)

***

### part

Re-exports [part](../cssdoc/variables/part.md)

***

### partUsage

Re-exports [partUsage](../cssdoc/functions/partUsage.md)

***

### record

Re-exports [record](../cssdoc/variables/record.md)

***

### releaseStageCompletions

Re-exports [releaseStageCompletions](../cssdoc/functions/releaseStageCompletions.md)

***

### ResolvedNaming

Re-exports [ResolvedNaming](../cssdoc/interfaces/ResolvedNaming.md)

***

### ResolvedRuleOptions

Re-exports [ResolvedRuleOptions](../cssdoc/interfaces/ResolvedRuleOptions.md)

***

### resolveNaming

Re-exports [resolveNaming](../cssdoc/functions/resolveNaming.md)

***

### resolveRuleOptions

Re-exports [resolveRuleOptions](../cssdoc/functions/resolveRuleOptions.md)

***

### resolveRuleSeverities

Re-exports [resolveRuleSeverities](../cssdoc/functions/resolveRuleSeverities.md)

***

### RuleId

Re-exports [RuleId](../core/type-aliases/RuleId.md)

***

### RuleOptions

Re-exports [RuleOptions](../cssdoc/interfaces/RuleOptions.md)

***

### RuleSeverities

Re-exports [RuleSeverities](../cssdoc/type-aliases/RuleSeverities.md)

***

### RuleSeveritiesByTag

Re-exports [RuleSeveritiesByTag](../cssdoc/type-aliases/RuleSeveritiesByTag.md)

***

### RuleSeverity

Re-exports [RuleSeverity](../core/type-aliases/RuleSeverity.md)

***

### selectorDefines

Re-exports [selectorDefines](../cssdoc/variables/selectorDefines.md)

***

### Severity

Re-exports [Severity](../cssdoc/type-aliases/Severity.md)

***

### SinceFormat

Re-exports [SinceFormat](../cssdoc/type-aliases/SinceFormat.md)

***

### SinceFormatPattern

Re-exports [SinceFormatPattern](../cssdoc/interfaces/SinceFormatPattern.md)

***

### stateUsage

Re-exports [stateUsage](../cssdoc/functions/stateUsage.md)

***

### SyntaxMatch

Re-exports [SyntaxMatch](../cssdoc/interfaces/SyntaxMatch.md)

***

### TextEdit

Re-exports [TextEdit](../cssdoc/interfaces/TextEdit.md)

***

### UsageOptions

Re-exports [UsageOptions](../cssdoc/interfaces/UsageOptions.md)

***

### validateRuleNames

Re-exports [validateRuleNames](../cssdoc/functions/validateRuleNames.md)
