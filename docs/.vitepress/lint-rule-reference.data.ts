import { MarkdownExit } from "markdown-exit";

import {
  DEFAULT_RULE_SEVERITIES,
  type RuleId,
  type RuleSeverities,
} from "../../packages/providers/src/index.ts";

/** Display metadata for each lint-rule reference section. */
const sections = {
  "doc-comments": {
    title: "Doc comments",
    description:
      "These rules check whether records and CSS members have the information readers need, including summaries, modifier descriptions, replacement notes, and annotation references.",
  },
  "selectors-and-class-usage": {
    title: "Selectors and class usage",
    description:
      "These rules compare selectors with their documentation and check how classes are used. Naming conventions and allowed HTML elements apply when you configure or document them.",
  },
  "structure-and-record-relationships": {
    title: "Structure and record relationships",
    description:
      "These rules check record IDs and references between records, including structure trees, family membership, and modifier effects on other components.",
  },
  "properties-and-values": {
    title: "Properties and values",
    description:
      "These rules check custom property references and values against registered syntax. They also check value changes in records marked read-only, sealed, or frozen.",
  },
  directives: {
    title: "Directives",
    description:
      "This rule reports an expectation that matched no diagnostic. Use these directives to manage exceptions close to the CSS they apply to.",
  },
};

/** Identifiers for the documented lint-rule groups. */
type LintRuleGroupId = keyof typeof sections;

/** Maps every rule to its reference section and user-facing summary. */
const descriptions: Record<RuleId, [group: LintRuleGroupId, description: string]> = {
  "affects-unknown-component": [
    "structure-and-record-relationships",
    "An `@affects` target names a component that cannot be resolved.",
  ],
  "alias-requires-canonical": [
    "doc-comments",
    "An `@alias` modifier has no canonical target, such as a `{@link}` reference.",
  ],
  "component-name-case": [
    "selectors-and-class-usage",
    "Component class names must match the configured naming convention.",
  ],
  "conflicting-global-modifier": [
    "selectors-and-class-usage",
    "Component modifiers conflicting with global modifier definitions must be resolved.",
  ],
  "cssdoc-directive": [
    "directives",
    "A `cssdoc-expect-error` directive matched no diagnostic on the next line.",
  ],
  "deprecated-modifier": ["selectors-and-class-usage", "A consumer uses a deprecated modifier."],
  "deprecated-requires-canonical": [
    "doc-comments",
    "A deprecated modifier has neither a canonical replacement via `{@link}` nor a note.",
  ],
  "disallowed-element": [
    "selectors-and-class-usage",
    "A component is applied to an HTML element outside its `@element` allow-list.",
  ],
  "duplicate-record-id": [
    "structure-and-record-relationships",
    "Record identifier is duplicated within the same kind in this scope.",
  ],
  "duplicate-record-id-cross-kind": [
    "structure-and-record-relationships",
    "Records of different kinds share an ID.",
  ],
  "invalid-default-value": [
    "properties-and-values",
    "Custom property default value doesn't match declared syntax.",
  ],
  "invalid-fallback-value": [
    "properties-and-values",
    "A `var()` fallback doesn't match the custom property's declared syntax.",
  ],
  "invalid-property-value": [
    "properties-and-values",
    "Custom property value doesn't match declared syntax.",
  ],
  "member-of-unknown-component": [
    "structure-and-record-relationships",
    "A record's `@memberOf` parent cannot be resolved.",
  ],
  "members-unknown-component": [
    "structure-and-record-relationships",
    "A parent names an unknown record in `@member` or `@members`.",
  ],
  "missing-summary": [
    "doc-comments",
    "A record lacks a summary in its header or legacy `@summary` tag.",
  ],
  "unknown-release-stage": [
    "doc-comments",
    "An `@stage` value isn't among the configured release stages.",
  ],
  "name-not-in-css": [
    "selectors-and-class-usage",
    "Documented modifier or part name is not found in any CSS selector.",
  ],
  "part-name-case": [
    "selectors-and-class-usage",
    "Part name must match the configured naming convention.",
  ],
  "private-member-orphaned": [
    "structure-and-record-relationships",
    "A private member is missing a matching relationship or a reference in its parent's structure.",
  ],
  "readonly-redefinition": [
    "properties-and-values",
    "A `@readonly` or `@frozen` record redefines a property with incompatible values.",
  ],
  "sealed-reset-value": [
    "properties-and-values",
    "A `@sealed` or `@frozen` record uses a disallowed reset keyword.",
  ],
  "structure-ambiguous-record": [
    "structure-and-record-relationships",
    "An untyped `@structure` reference matches records of more than one kind.",
  ],
  "structure-unknown-record": [
    "structure-and-record-relationships",
    "`@structure` references a missing record or a record of a different kind.",
  ],
  "structure-unknown-selector": [
    "structure-and-record-relationships",
    "`@structure` references a selector that isn't the component class or a documented member.",
  ],
  "undocumented-css-part": [
    "doc-comments",
    "A `::part()` selector lacks a corresponding `@csspart` description.",
  ],
  "undocumented-modifier": [
    "doc-comments",
    "A modifier selector lacks a corresponding `@modifier` description.",
  ],
  "undocumented-part": [
    "doc-comments",
    "A part selector lacks a corresponding `@part` description.",
  ],
  "unknown-annotation-ref": [
    "doc-comments",
    "`@ref` doesn't match an `@annotations` entry in the record.",
  ],
  "unknown-custom-property": [
    "properties-and-values",
    "Usage references a custom property that isn't documented.",
  ],
  "unknown-modifier": [
    "selectors-and-class-usage",
    "Applied or referenced modifier isn't documented for the component.",
  ],
  "unknown-part": [
    "selectors-and-class-usage",
    "Applied or referenced part isn't documented for the component.",
  ],
  "unknown-state": [
    "selectors-and-class-usage",
    "Applied or referenced pseudo-class state isn't documented for the component.",
  ],
  "ambiguous-reference": [
    "structure-and-record-relationships",
    "A prose reference resolves to more than one public target.",
  ],
  "ambiguous-surface": [
    "selectors-and-class-usage",
    "A valid authored surface subject matches more than one AST-derived surface.",
  ],
  "conflicting-annotation-definition": [
    "structure-and-record-relationships",
    "An annotation name has conflicting definitions in its applicable scope.",
  ],
  "conflicting-token-description": [
    "properties-and-values",
    "Declarations provide conflicting descriptions for the same custom property.",
  ],
  "disabled-block-tag": [
    "doc-comments",
    "A recognized block tag is disabled by the effective configuration.",
  ],
  "disabled-remark-kind": [
    "doc-comments",
    "A recognized `@remarks` kind is disabled by the effective configuration.",
  ],
  "duplicate-singleton-metadata": [
    "doc-comments",
    "Singleton metadata occurs more than once in its applicable scope.",
  ],
  "duplicate-singleton-tag": [
    "doc-comments",
    "A tag that allows one occurrence appears more than once, including through an alias.",
  ],
  "empty-prose": ["doc-comments", "A prose tag has no description."],
  "inheritance-cycle": [
    "structure-and-record-relationships",
    "An annotation inheritance chain resolves back to an earlier annotation.",
  ],
  "invalid-inline-tag": [
    "doc-comments",
    "An inline tag has invalid syntax or is missing a required argument.",
  ],
  "invalid-surface-subject": [
    "selectors-and-class-usage",
    "An AST-backed surface tag has a subject that doesn't match its required syntax.",
  ],
  "markdown-in-plain-prose": [
    "doc-comments",
    "Markdown syntax appears in prose configured to use plain-text rendering.",
  ],
  "markdown-unclosed-fence": [
    "doc-comments",
    "A fenced Markdown code block in prose isn't closed.",
  ],
  "malformed-tag-header": [
    "doc-comments",
    "A block-tag header is malformed or lacks a required argument.",
  ],
  "missing-membership-reciprocity": [
    "structure-and-record-relationships",
    "A `@memberOf` relationship isn't reflected by the parent's membership tag.",
  ],
  "missing-prose-divider": [
    "doc-comments",
    "Prose is missing the required divider after a tag subject.",
  ],
  "modifier-guidance-mismatch": [
    "selectors-and-class-usage",
    "Modifier guidance conflicts with the modifier's documented interaction or scope.",
  ],
  "property-descriptor-conflict": [
    "properties-and-values",
    "A custom property has conflicting descriptors in its applicable scope.",
  ],
  "public-ref-to-private-annotation": [
    "doc-comments",
    "A public reference targets an annotation marked private.",
  ],
  "record-summary-conflict": [
    "doc-comments",
    "Record-header prose and the legacy `@summary` tag provide different summaries.",
  ],
  "record-deprecation-requires-replacement": [
    "doc-comments",
    "A deprecated record doesn't identify a replacement.",
  ],
  "reference-not-found": [
    "structure-and-record-relationships",
    "A prose reference or relationship names a target that can't be resolved.",
  ],
  "relationship-conflict": [
    "structure-and-record-relationships",
    "Authored relationship tags specify conflicting targets.",
  ],
  "restriction-mismatch": [
    "structure-and-record-relationships",
    "A member's access restriction conflicts with its parent's structure.",
  ],
  "restricted-member-outside-structure": [
    "structure-and-record-relationships",
    "A restricted member isn't included in its parent's `@structure`.",
  ],
  "since-format": ["doc-comments", "A `@since` value doesn't match the configured version format."],
  "surface-not-found": [
    "selectors-and-class-usage",
    "A valid authored surface subject has no matching AST-derived surface.",
  ],
  "tag-order": [
    "doc-comments",
    "A tag, remark kind, or example label appears outside the configured order.",
  ],
  "undocumented-surface": [
    "doc-comments",
    "An AST-derived surface lacks a corresponding documentation tag.",
  ],
  "unknown-block-tag": [
    "doc-comments",
    "A block tag isn't recognized by the built-in or configured tag vocabulary.",
  ],
  "unknown-inline-tag": [
    "doc-comments",
    "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
  ],
  "unknown-remark-kind": [
    "doc-comments",
    "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.",
  ],
  "unsafe-prose-link": [
    "doc-comments",
    "A prose link uses a URL scheme or form that isn't allowed.",
  ],
};

/** A diagnostic and its default severity, listed on the lint reference page. */
interface LintRuleReferenceRow {
  name: RuleId;
  severity: RuleSeverities[RuleId];
  descriptionHtml: string;
}

/** Rules that check the same part of a stylesheet or its usage. */
interface LintRuleReferenceGroup {
  id: LintRuleGroupId;
  title: string;
  description: string;
  rules: LintRuleReferenceRow[];
}

/** Data supplied to the reference page by VitePress. */
declare const data: LintRuleReferenceGroup[];
export { data };

/** Group the rules for the reference page and read their defaults from the providers. */
const loader = {
  watch: "../packages/providers/src/types.ts",
  load(): LintRuleReferenceGroup[] {
    const markdown = new MarkdownExit({ html: false });
    const rules = Object.keys(DEFAULT_RULE_SEVERITIES)
      .filter((name): name is RuleId => Object.hasOwn(DEFAULT_RULE_SEVERITIES, name))
      .sort();
    return Object.keys(sections)
      .filter((id): id is LintRuleGroupId => Object.hasOwn(sections, id))
      .map((id) => ({
        id,
        ...sections[id],
        rules: rules
          .filter((name) => descriptions[name][0] === id)
          .map((name) => ({
            name,
            severity: DEFAULT_RULE_SEVERITIES[name],
            descriptionHtml: markdown.renderInline(descriptions[name][1]),
          })),
      }));
  },
};

export default loader;
