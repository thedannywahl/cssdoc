# Function: resolveRuleSeverities()

```ts
function resolveRuleSeverities(overrides?): RuleSeverities;
```

Defined in: [packages/providers/src/types.ts:186](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L186)

Merge per-rule overrides over [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md).

## Parameters

### overrides?

`Partial`\<`Record`\<
  \| `"missing-summary"`
  \| `"unknown-release-stage"`
  \| `"component-name-case"`
  \| `"part-name-case"`
  \| `"unknown-element"`
  \| `"obsolete-element"`
  \| `"invalid-property-syntax"`
  \| `"deprecated-requires-canonical"`
  \| `"duplicate-record-id"`
  \| `"duplicate-record-id-cross-kind"`
  \| `"structure-unknown-selector"`
  \| `"unknown-annotation-ref"`
  \| `"readonly-redefinition"`
  \| `"sealed-reset-value"`
  \| `"conflicting-global-modifier"`
  \| `"invalid-default-value"`
  \| `"invalid-property-value"`
  \| `"invalid-fallback-value"`
  \| `"cssdoc-directive"`
  \| `"malformed-tag-header"`
  \| `"missing-prose-divider"`
  \| `"duplicate-singleton-tag"`
  \| `"duplicate-singleton-metadata"`
  \| `"invalid-surface-subject"`
  \| `"inheritance-cycle"`
  \| `"conflicting-annotation-definition"`
  \| `"unknown-block-tag"`
  \| `"disabled-block-tag"`
  \| `"unknown-remark-kind"`
  \| `"disabled-remark-kind"`
  \| `"invalid-inline-tag"`
  \| `"unknown-inline-tag"`
  \| `"empty-prose"`
  \| `"unattached-prose"`
  \| `"surface-not-found"`
  \| `"ambiguous-surface"`
  \| `"undocumented-surface"`
  \| `"conflicting-token-description"`
  \| `"property-descriptor-conflict"`
  \| `"reference-not-found"`
  \| `"ambiguous-reference"`
  \| `"relationship-conflict"`
  \| `"restriction-mismatch"`
  \| `"modifier-guidance-mismatch"`
  \| `"public-ref-to-private-annotation"`
  \| `"unsafe-prose-link"`
  \| `"since-format"`
  \| `"tag-order"`
  \| `"missing-membership-reciprocity"`
  \| `"record-deprecation-requires-replacement"`
  \| `"markdown-unclosed-fence"`
  \| `"markdown-in-plain-prose"`
  \| `"restricted-member-outside-structure"`
  \| `"unknown-modifier"`
  \| `"deprecated-modifier"`
  \| `"disallowed-element"`
  \| `"unknown-state"`
  \| `"unknown-part"`
  \| `"unknown-custom-property"`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md)\>\>

## Returns

[`RuleSeverities`](../type-aliases/RuleSeverities.md)

## Throws

If an override names an unknown rule.
