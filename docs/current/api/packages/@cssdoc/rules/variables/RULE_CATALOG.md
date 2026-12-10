# Variable: RULE\_CATALOG

```ts
const RULE_CATALOG: object;
```

Defined in: [packages/rules/src/catalog.ts:5](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/catalog.ts#L5)

Existing diagnostic rules, their defaults, and the hosts that can report them.

## Type Declaration

### ambiguous-reference

```ts
readonly "ambiguous-reference": object;
```

#### ambiguous-reference.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### ambiguous-reference.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### ambiguous-reference.severity

```ts
readonly severity: "warn" = "warn";
```

#### ambiguous-reference.tags

```ts
readonly tags: readonly ["memberOf", "member", "affects", "structure", "extends", "media", "container", "supports", "scope", "csspart", "pseudo", "cssstate", "function", "keyframes", "layer"];
```

### ambiguous-surface

```ts
readonly "ambiguous-surface": object;
```

#### ambiguous-surface.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### ambiguous-surface.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### ambiguous-surface.severity

```ts
readonly severity: "warn" = "warn";
```

#### ambiguous-surface.tags

```ts
readonly tags: readonly ["modifier", "part", "wrapper", "csspart", "pseudo", "cssstate", "function", "keyframes", "layer", "media", "container", "supports", "scope", "remarks", "affects"];
```

### component-name-case

```ts
readonly "component-name-case": object;
```

#### component-name-case.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### component-name-case.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### component-name-case.severity

```ts
readonly severity: "warn" = "warn";
```

### conflicting-annotation-definition

```ts
readonly "conflicting-annotation-definition": object;
```

#### conflicting-annotation-definition.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### conflicting-annotation-definition.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### conflicting-annotation-definition.severity

```ts
readonly severity: "error" = "error";
```

#### conflicting-annotation-definition.tags

```ts
readonly tags: readonly ["annotation"];
```

### conflicting-global-modifier

```ts
readonly "conflicting-global-modifier": object;
```

#### conflicting-global-modifier.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### conflicting-global-modifier.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### conflicting-global-modifier.severity

```ts
readonly severity: "warn" = "warn";
```

### conflicting-token-description

```ts
readonly "conflicting-token-description": object;
```

#### conflicting-token-description.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### conflicting-token-description.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### conflicting-token-description.severity

```ts
readonly severity: "warn" = "warn";
```

#### conflicting-token-description.tags

```ts
readonly tags: readonly ["token"];
```

### cssdoc-directive

```ts
readonly "cssdoc-directive": object;
```

#### cssdoc-directive.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### cssdoc-directive.category

```ts
readonly category: "directives" = "directives";
```

#### cssdoc-directive.severity

```ts
readonly severity: "warn" = "warn";
```

### deprecated-modifier

```ts
readonly "deprecated-modifier": object;
```

#### deprecated-modifier.applicability

```ts
readonly applicability: "usage" = "usage";
```

#### deprecated-modifier.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### deprecated-modifier.severity

```ts
readonly severity: "warn" = "warn";
```

### deprecated-requires-canonical

```ts
readonly "deprecated-requires-canonical": object;
```

#### deprecated-requires-canonical.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### deprecated-requires-canonical.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### deprecated-requires-canonical.severity

```ts
readonly severity: "warn" = "warn";
```

### disabled-block-tag

```ts
readonly "disabled-block-tag": object;
```

#### disabled-block-tag.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### disabled-block-tag.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### disabled-block-tag.severity

```ts
readonly severity: "warn" = "warn";
```

#### disabled-block-tag.tags

```ts
readonly tags: "*" = "*";
```

### disabled-remark-kind

```ts
readonly "disabled-remark-kind": object;
```

#### disabled-remark-kind.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### disabled-remark-kind.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### disabled-remark-kind.severity

```ts
readonly severity: "warn" = "warn";
```

#### disabled-remark-kind.tags

```ts
readonly tags: readonly ["remarks"];
```

### disallowed-element

```ts
readonly "disallowed-element": object;
```

#### disallowed-element.applicability

```ts
readonly applicability: "usage" = "usage";
```

#### disallowed-element.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### disallowed-element.severity

```ts
readonly severity: "warn" = "warn";
```

### duplicate-record-id

```ts
readonly "duplicate-record-id": object;
```

#### duplicate-record-id.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### duplicate-record-id.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### duplicate-record-id.severity

```ts
readonly severity: "error" = "error";
```

### duplicate-record-id-cross-kind

```ts
readonly "duplicate-record-id-cross-kind": object;
```

#### duplicate-record-id-cross-kind.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### duplicate-record-id-cross-kind.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### duplicate-record-id-cross-kind.severity

```ts
readonly severity: "warn" = "warn";
```

### duplicate-singleton-metadata

```ts
readonly "duplicate-singleton-metadata": object;
```

#### duplicate-singleton-metadata.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### duplicate-singleton-metadata.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### duplicate-singleton-metadata.severity

```ts
readonly severity: "error" = "error";
```

#### duplicate-singleton-metadata.tags

```ts
readonly tags: "*" = "*";
```

### duplicate-singleton-tag

```ts
readonly "duplicate-singleton-tag": object;
```

#### duplicate-singleton-tag.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### duplicate-singleton-tag.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### duplicate-singleton-tag.severity

```ts
readonly severity: "error" = "error";
```

#### duplicate-singleton-tag.tags

```ts
readonly tags: "*" = "*";
```

### empty-prose

```ts
readonly "empty-prose": object;
```

#### empty-prose.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### empty-prose.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### empty-prose.severity

```ts
readonly severity: "warn" = "warn";
```

#### empty-prose.tags

```ts
readonly tags: "*" = "*";
```

### inheritance-cycle

```ts
readonly "inheritance-cycle": object;
```

#### inheritance-cycle.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### inheritance-cycle.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### inheritance-cycle.severity

```ts
readonly severity: "error" = "error";
```

#### inheritance-cycle.tags

```ts
readonly tags: readonly ["extends"];
```

### invalid-default-value

```ts
readonly "invalid-default-value": object;
```

#### invalid-default-value.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### invalid-default-value.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### invalid-default-value.severity

```ts
readonly severity: "warn" = "warn";
```

### invalid-fallback-value

```ts
readonly "invalid-fallback-value": object;
```

#### invalid-fallback-value.applicability

```ts
readonly applicability: "both" = "both";
```

#### invalid-fallback-value.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### invalid-fallback-value.severity

```ts
readonly severity: "warn" = "warn";
```

### invalid-inline-tag

```ts
readonly "invalid-inline-tag": object;
```

#### invalid-inline-tag.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### invalid-inline-tag.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### invalid-inline-tag.severity

```ts
readonly severity: "warn" = "warn";
```

#### invalid-inline-tag.tags

```ts
readonly tags: "*" = "*";
```

### invalid-property-syntax

```ts
readonly "invalid-property-syntax": object;
```

#### invalid-property-syntax.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### invalid-property-syntax.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### invalid-property-syntax.severity

```ts
readonly severity: "error" = "error";
```

#### invalid-property-syntax.tags

```ts
readonly tags: readonly ["property"];
```

### invalid-property-value

```ts
readonly "invalid-property-value": object;
```

#### invalid-property-value.applicability

```ts
readonly applicability: "both" = "both";
```

#### invalid-property-value.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### invalid-property-value.severity

```ts
readonly severity: "warn" = "warn";
```

### invalid-surface-subject

```ts
readonly "invalid-surface-subject": object;
```

#### invalid-surface-subject.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### invalid-surface-subject.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### invalid-surface-subject.severity

```ts
readonly severity: "error" = "error";
```

#### invalid-surface-subject.tags

```ts
readonly tags: readonly ["modifier", "part", "csspart", "pseudo", "cssstate", "property", "element", "token", "function", "keyframes", "layer", "media", "container", "supports", "scope", "remarks", "affects"];
```

### malformed-tag-header

```ts
readonly "malformed-tag-header": object;
```

#### malformed-tag-header.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### malformed-tag-header.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### malformed-tag-header.severity

```ts
readonly severity: "error" = "error";
```

#### malformed-tag-header.tags

```ts
readonly tags: "*" = "*";
```

### markdown-in-plain-prose

```ts
readonly "markdown-in-plain-prose": object;
```

#### markdown-in-plain-prose.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### markdown-in-plain-prose.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### markdown-in-plain-prose.severity

```ts
readonly severity: "off" = "off";
```

#### markdown-in-plain-prose.tags

```ts
readonly tags: "*" = "*";
```

### markdown-unclosed-fence

```ts
readonly "markdown-unclosed-fence": object;
```

#### markdown-unclosed-fence.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### markdown-unclosed-fence.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### markdown-unclosed-fence.severity

```ts
readonly severity: "off" = "off";
```

#### markdown-unclosed-fence.tags

```ts
readonly tags: "*" = "*";
```

### missing-membership-reciprocity

```ts
readonly "missing-membership-reciprocity": object;
```

#### missing-membership-reciprocity.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### missing-membership-reciprocity.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### missing-membership-reciprocity.severity

```ts
readonly severity: "off" = "off";
```

#### missing-membership-reciprocity.tags

```ts
readonly tags: readonly ["member", "memberOf"];
```

### missing-prose-divider

```ts
readonly "missing-prose-divider": object;
```

#### missing-prose-divider.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### missing-prose-divider.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### missing-prose-divider.severity

```ts
readonly severity: "error" = "error";
```

#### missing-prose-divider.tags

```ts
readonly tags: "*" = "*";
```

### missing-summary

```ts
readonly "missing-summary": object;
```

#### missing-summary.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### missing-summary.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### missing-summary.severity

```ts
readonly severity: "off" = "off";
```

### modifier-guidance-mismatch

```ts
readonly "modifier-guidance-mismatch": object;
```

#### modifier-guidance-mismatch.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### modifier-guidance-mismatch.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### modifier-guidance-mismatch.severity

```ts
readonly severity: "warn" = "warn";
```

#### modifier-guidance-mismatch.tags

```ts
readonly tags: readonly ["remarks"];
```

### obsolete-element

```ts
readonly "obsolete-element": object;
```

#### obsolete-element.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### obsolete-element.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### obsolete-element.severity

```ts
readonly severity: "warn" = "warn";
```

#### obsolete-element.tags

```ts
readonly tags: readonly ["element"];
```

### part-name-case

```ts
readonly "part-name-case": object;
```

#### part-name-case.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### part-name-case.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### part-name-case.severity

```ts
readonly severity: "warn" = "warn";
```

### property-descriptor-conflict

```ts
readonly "property-descriptor-conflict": object;
```

#### property-descriptor-conflict.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### property-descriptor-conflict.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### property-descriptor-conflict.severity

```ts
readonly severity: "warn" = "warn";
```

#### property-descriptor-conflict.tags

```ts
readonly tags: readonly ["property"];
```

### public-ref-to-private-annotation

```ts
readonly "public-ref-to-private-annotation": object;
```

#### public-ref-to-private-annotation.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### public-ref-to-private-annotation.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### public-ref-to-private-annotation.severity

```ts
readonly severity: "warn" = "warn";
```

#### public-ref-to-private-annotation.tags

```ts
readonly tags: readonly ["ref"];
```

### readonly-redefinition

```ts
readonly "readonly-redefinition": object;
```

#### readonly-redefinition.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### readonly-redefinition.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### readonly-redefinition.severity

```ts
readonly severity: "warn" = "warn";
```

### record-deprecation-requires-replacement

```ts
readonly "record-deprecation-requires-replacement": object;
```

#### record-deprecation-requires-replacement.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### record-deprecation-requires-replacement.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### record-deprecation-requires-replacement.severity

```ts
readonly severity: "off" = "off";
```

#### record-deprecation-requires-replacement.tags

```ts
readonly tags: readonly ["deprecated"];
```

### reference-not-found

```ts
readonly "reference-not-found": object;
```

#### reference-not-found.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### reference-not-found.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### reference-not-found.severity

```ts
readonly severity: "warn" = "warn";
```

#### reference-not-found.tags

```ts
readonly tags: readonly ["memberOf", "member", "affects", "structure", "extends"];
```

### relationship-conflict

```ts
readonly "relationship-conflict": object;
```

#### relationship-conflict.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### relationship-conflict.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### relationship-conflict.severity

```ts
readonly severity: "warn" = "warn";
```

#### relationship-conflict.tags

```ts
readonly tags: readonly ["member", "modifier"];
```

### restricted-member-outside-structure

```ts
readonly "restricted-member-outside-structure": object;
```

#### restricted-member-outside-structure.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### restricted-member-outside-structure.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### restricted-member-outside-structure.severity

```ts
readonly severity: "warn" = "warn";
```

#### restricted-member-outside-structure.tags

```ts
readonly tags: readonly ["member", "memberOf"];
```

### restriction-mismatch

```ts
readonly "restriction-mismatch": object;
```

#### restriction-mismatch.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### restriction-mismatch.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### restriction-mismatch.severity

```ts
readonly severity: "warn" = "warn";
```

#### restriction-mismatch.tags

```ts
readonly tags: readonly ["member"];
```

### sealed-reset-value

```ts
readonly "sealed-reset-value": object;
```

#### sealed-reset-value.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### sealed-reset-value.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### sealed-reset-value.severity

```ts
readonly severity: "warn" = "warn";
```

### since-format

```ts
readonly "since-format": object;
```

#### since-format.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### since-format.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### since-format.severity

```ts
readonly severity: "warn" = "warn";
```

#### since-format.tags

```ts
readonly tags: readonly ["since"];
```

### structure-unknown-selector

```ts
readonly "structure-unknown-selector": object;
```

#### structure-unknown-selector.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### structure-unknown-selector.category

```ts
readonly category: "structure-and-record-relationships" = "structure-and-record-relationships";
```

#### structure-unknown-selector.severity

```ts
readonly severity: "warn" = "warn";
```

#### structure-unknown-selector.tags

```ts
readonly tags: readonly ["structure"];
```

### surface-not-found

```ts
readonly "surface-not-found": object;
```

#### surface-not-found.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### surface-not-found.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### surface-not-found.severity

```ts
readonly severity: "warn" = "warn";
```

#### surface-not-found.tags

```ts
readonly tags: readonly ["modifier", "part", "csspart", "pseudo", "cssstate", "function", "keyframes", "layer", "media", "container", "supports", "scope", "remarks", "token", "affects"];
```

### tag-order

```ts
readonly "tag-order": object;
```

#### tag-order.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### tag-order.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### tag-order.severity

```ts
readonly severity: "off" = "off";
```

#### tag-order.tags

```ts
readonly tags: "*" = "*";
```

### unattached-prose

```ts
readonly "unattached-prose": object;
```

#### unattached-prose.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unattached-prose.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unattached-prose.severity

```ts
readonly severity: "warn" = "warn";
```

### undocumented-surface

```ts
readonly "undocumented-surface": object;
```

#### undocumented-surface.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### undocumented-surface.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### undocumented-surface.severity

```ts
readonly severity: "warn" = "warn";
```

#### undocumented-surface.tags

```ts
readonly tags: readonly ["modifier", "part", "csspart", "pseudo", "cssstate", "property", "function", "keyframes", "layer"];
```

### unknown-annotation-ref

```ts
readonly "unknown-annotation-ref": object;
```

#### unknown-annotation-ref.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-annotation-ref.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unknown-annotation-ref.severity

```ts
readonly severity: "warn" = "warn";
```

### unknown-block-tag

```ts
readonly "unknown-block-tag": object;
```

#### unknown-block-tag.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-block-tag.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unknown-block-tag.severity

```ts
readonly severity: "warn" = "warn";
```

### unknown-custom-property

```ts
readonly "unknown-custom-property": object;
```

#### unknown-custom-property.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-custom-property.category

```ts
readonly category: "properties-and-values" = "properties-and-values";
```

#### unknown-custom-property.severity

```ts
readonly severity: "off" = "off";
```

### unknown-element

```ts
readonly "unknown-element": object;
```

#### unknown-element.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-element.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### unknown-element.severity

```ts
readonly severity: "warn" = "warn";
```

#### unknown-element.tags

```ts
readonly tags: readonly ["element"];
```

### unknown-inline-tag

```ts
readonly "unknown-inline-tag": object;
```

#### unknown-inline-tag.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-inline-tag.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unknown-inline-tag.severity

```ts
readonly severity: "warn" = "warn";
```

#### unknown-inline-tag.tags

```ts
readonly tags: "*" = "*";
```

### unknown-modifier

```ts
readonly "unknown-modifier": object;
```

#### unknown-modifier.applicability

```ts
readonly applicability: "usage" = "usage";
```

#### unknown-modifier.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### unknown-modifier.severity

```ts
readonly severity: "warn" = "warn";
```

### unknown-part

```ts
readonly "unknown-part": object;
```

#### unknown-part.applicability

```ts
readonly applicability: "usage" = "usage";
```

#### unknown-part.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### unknown-part.severity

```ts
readonly severity: "warn" = "warn";
```

### unknown-release-stage

```ts
readonly "unknown-release-stage": object;
```

#### unknown-release-stage.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-release-stage.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unknown-release-stage.severity

```ts
readonly severity: "warn" = "warn";
```

### unknown-remark-kind

```ts
readonly "unknown-remark-kind": object;
```

#### unknown-remark-kind.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unknown-remark-kind.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unknown-remark-kind.severity

```ts
readonly severity: "warn" = "warn";
```

#### unknown-remark-kind.tags

```ts
readonly tags: readonly ["remarks"];
```

### unknown-state

```ts
readonly "unknown-state": object;
```

#### unknown-state.applicability

```ts
readonly applicability: "usage" = "usage";
```

#### unknown-state.category

```ts
readonly category: "selectors-and-class-usage" = "selectors-and-class-usage";
```

#### unknown-state.severity

```ts
readonly severity: "warn" = "warn";
```

### unsafe-prose-link

```ts
readonly "unsafe-prose-link": object;
```

#### unsafe-prose-link.applicability

```ts
readonly applicability: "authoring" = "authoring";
```

#### unsafe-prose-link.category

```ts
readonly category: "doc-comments" = "doc-comments";
```

#### unsafe-prose-link.severity

```ts
readonly severity: "warn" = "warn";
```

#### unsafe-prose-link.tags

```ts
readonly tags: "*" = "*";
```
