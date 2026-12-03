import type { DOC_COMMENTS } from "../definitions/doc-comments.ts";
import type { RuleFixtures } from "../types.ts";

/** Pass and fail examples for doc-comment content, metadata, and policy rules. */
export const DOC_COMMENT_FIXTURES: Partial<Record<keyof typeof DOC_COMMENTS, RuleFixtures>> = {
  "alias-requires-canonical": {
    passes: [
      {
        css: `/** @component card - Card.
 * @modifier .card--compact {@alias .card--dense} - Old name for dense.
 * @modifier .card--dense - Dense spacing.
 */
.card {}
.card--compact {}
.card--dense {}`,
      },
    ],
    fails: [],
  },
  "deprecated-requires-canonical": {
    passes: [
      {
        css: `/** @component card - Card.
 * @modifier card--old {@deprecated} {@replacement card--compact}
 * @modifier card--compact - Compact spacing.
 */
.card {}
.card--old {}
.card--compact {}`,
      },
      {
        css: `/** @component card - Card.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
.card--old {}`,
        note: "Targeted deprecation guidance counts as the note.",
      },
    ],
    fails: [
      {
        css: `/** @component card - Card.
 * @modifier card--old {@deprecated}
 */
.card {}
.card--old {}`,
        reason: "The deprecated modifier has no replacement target and no note.",
      },
    ],
  },
  "missing-summary": {
    passes: [{ css: "/** @component button - The primary action control. */\n.button {}" }],
    fails: [
      {
        css: "/** @component chip */\n.chip {}",
        reason: "The record header has no description after its name.",
      },
    ],
  },
  "unknown-release-stage": {
    passes: [
      { css: "/** @component card - Card.\n * @stage beta - The API may change.\n */\n.card {}" },
      {
        css: "/** @component preview-card - Preview.\n * @stage preview\n */\n.preview-card {}",
        config: { stages: { add: ["preview"] } },
        note: "A stage added in configuration is accepted.",
      },
    ],
    fails: [
      {
        css: "/** @component future-card - Future.\n * @stage future\n */\n.future-card {}",
        reason: "The `future` stage isn't one of the configured release stages.",
      },
      {
        css: "/** @component old-card - Old.\n * @stage experimental\n */\n.old-card {}",
        config: { stages: { remove: ["experimental"] } },
        reason: "Configuration removed the `experimental` stage.",
      },
    ],
  },
  "unknown-annotation-ref": {
    passes: [
      {
        css: `/** @component card - Card.
 * @annotation 3 - Keep focus visible.
 * @ref 3 - Applies to the card's focus ring.
 */
.card {}`,
      },
    ],
    fails: [
      {
        css: "/** @component card - Card.\n * @ref 3\n */\n.card {}",
        reason: "No `@annotation 3` entry exists in the record.",
      },
    ],
  },
  "markdown-in-plain-prose": {
    passes: [
      {
        css: "/** @component example - Component.\n * @remarks - **Formatted** details.\n */\n.example {}",
        config: { prose: { mode: "markdown" } },
      },
    ],
    fails: [
      {
        css: "/** @component example - Component.\n * @remarks - **Formatted** details.\n */\n.example {}",
        config: { prose: { mode: "plain" } },
        reason: "The bold markers render literally because prose uses plain-text mode.",
      },
    ],
  },
  "markdown-unclosed-fence": {
    passes: [
      {
        css: `/** @component example - Component.
 * @remarks - Supporting details.
 * \`\`\`css
 * .example {}
 * \`\`\`
 */
.example {}`,
      },
    ],
    fails: [
      {
        css: `/** @component example - Component.
 * @remarks - Supporting details.
 * \`\`\`css
 * .example {}
 */
.example {}`,
        reason: "The code fence opens but never closes before the comment ends.",
      },
    ],
  },
  "public-ref-to-private-annotation": {
    passes: [
      {
        css: `/** @component card - Card.
 * @annotation badge.secret {@private} - Internal detail.
 * @ref badge.secret {@private} - Private reference.
 */
.card {}`,
      },
    ],
    fails: [
      {
        css: `/** @component card - Card.
 * @annotation badge.secret {@private} - Internal detail.
 * @ref badge.secret - Publicly referenced detail.
 */
.card {}`,
        reason: "A public `@ref` points at an annotation marked private.",
        expect: { count: 1, tag: "ref" },
      },
    ],
  },
  "record-deprecation-requires-replacement": {
    passes: [
      {
        css: `/** @component current - Current.
 * @deprecated current-next - Replaces the old record.
 */
.current {}`,
      },
    ],
    fails: [
      {
        css: "/** @component legacy - Legacy.\n * @deprecated\n */\n.legacy {}",
        reason: "The deprecated record doesn't name what replaces it.",
        expect: { tag: "deprecated" },
      },
    ],
  },
  "since-format": {
    passes: [
      {
        css: "/** @component button - A button.\n * @since 1.2.0\n */\n.button {}",
        config: { ruleOptions: { sinceFormat: "semver" } },
      },
    ],
    fails: [
      {
        css: "/** @component button - A button.\n * @since v1.2 - Introduced with the redesign.\n */\n.button {}",
        config: { ruleOptions: { sinceFormat: "semver" } },
        reason: "`v1.2` isn't a semantic version.",
      },
    ],
  },
  "tag-order": {
    passes: [
      {
        css: `/** @component button - A button.
 * @remarks usage - Usage note.
 * @remarks compat - Compatibility note.
 */
.button {}`,
        config: { ruleOptions: { tagOrder: ["remarks.usage", "remarks.compat"] } },
      },
    ],
    fails: [
      {
        css: `/** @component button - A button.
 * @remarks compat - Compatibility note.
 * @remarks usage - Usage note.
 */
.button {}`,
        config: { ruleOptions: { tagOrder: ["remarks.usage", "remarks.compat"] } },
        reason: "The usage remark comes after the compat remark, against the configured order.",
      },
    ],
  },
  "undocumented-surface": {
    passes: [
      {
        css: `/** @component button - Button.
 * @modifier .button--busy - Shows a spinner.
 */
.button {}
.button--busy {}`,
      },
    ],
    fails: [
      {
        css: "/** @component card - Card. */\n.card {}\n.card--busy {}",
        reason: "The CSS defines `.card--busy`, but no `@modifier` tag documents it.",
        expect: { tag: "modifier" },
      },
    ],
  },
  "unsafe-prose-link": {
    passes: [
      {
        css: `/** @component button - Button.
 * @remarks - [Guide](https://example.test) and \`[code](javascript:alert)\`.
 */
.button {}`,
        note: "Links inside code spans aren't checked.",
      },
    ],
    fails: [
      {
        css: "/** @component button - Button.\n * @remarks - [bad](javascript:alert)\n */\n.button {}",
        reason: "The `javascript:` scheme isn't an allowed link target.",
      },
    ],
  },
};
