# Function: ruleDocsUrl()

```ts
function ruleDocsUrl(id): string;
```

Defined in: [packages/rules/src/docs.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/docs.ts#L35)

Build the version-managed reference URL for one diagnostic rule.

## Parameters

### id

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
  \| `"unknown-custom-property"`

Canonical catalog ID; aliases should be resolved before calling.

## Returns

`string`

The release's lint-reference URL with the rule ID as its fragment. No request is made.
