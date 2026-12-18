import type { DOC_COMMENTS } from "../definitions/doc-comments.ts";
import type { RuleFixtures } from "../types.ts";

/** A typed custom tag used by the value-diagnostic examples. */
const PRIORITY_CONFIG = {
  tagDefinitions: [
    {
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high", "low"] },
      },
    },
  ],
};

/** Pass and fail examples for doc-comment tag grammar and vocabulary rules. */
export const DOC_COMMENT_GRAMMAR_FIXTURES: Partial<
  Record<keyof typeof DOC_COMMENTS, RuleFixtures>
> = {
  "disabled-block-tag": {
    passes: [{ css: "/** @component button - A button.\n * @since 1.0.0\n */\n.button {}" }],
    fails: [
      {
        css: "/** @component button - A button.\n * @since 1.0.0\n */\n.button {}",
        config: { supportForTags: { "@since": false } },
        reason: "Configuration disables the `@since` tag.",
      },
    ],
  },
  "disabled-remark-kind": {
    passes: [
      {
        css: "/** @component button - A button.\n * @remarks usage - A usage note.\n */\n.button {}",
      },
    ],
    fails: [
      {
        css: "/** @component button - A button.\n * @remarks usage - A usage note.\n */\n.button {}",
        config: { remarks: { kinds: { usage: { enabled: false } } } },
        reason: "Configuration disables the `usage` remark kind.",
      },
    ],
  },
  "duplicate-singleton-metadata": {
    passes: [
      {
        css: `/** @component button - A button.
 * @modifier .button--busy {@interaction} - Busy.
 */
.button {}
.button--busy {}`,
      },
    ],
    fails: [
      {
        css: `/** @component button - A button.
 * @modifier .button--busy {@interaction} {@interaction} - Busy.
 */
.button {}
.button--busy {}`,
        reason: "`{@interaction}` appears twice on the same modifier.",
      },
    ],
  },
  "duplicate-singleton-tag": {
    passes: [
      {
        css: `/** @component button - A button.
 * @since - 1.0.0
 * @remarks usage - First note.
 * @remarks usage - Second note.
 */
.button {}`,
        note: "`@remarks` is repeatable, so two usage notes are fine.",
      },
    ],
    fails: [
      {
        css: `/** @component button - A button.
 * @since - 1.0.0
 * @since - 2.0.0
 */
.button {}`,
        reason: "`@since` allows one occurrence per record.",
        expect: { count: 1 },
      },
    ],
  },
  "empty-prose": {
    passes: [
      { css: "/** @component button - Button.\n * @example - Basic usage.\n */\n.button {}" },
    ],
    fails: [
      {
        css: "/** @component button - Button.\n * @example -\n */\n.button {}",
        reason: "The `@example` tag has a divider but no description.",
        expect: { tag: "example" },
      },
    ],
  },
  "unattached-prose": {
    passes: [{ css: "/** @component card - Card. */\n.card {}" }],
    fails: [
      {
        css: "/** First line.\n * @component card - Card.\n */\n.card {}",
        reason: "The text comes before the first block tag, so no tag owns it.",
      },
    ],
  },
  "invalid-inline-tag": {
    passes: [
      {
        css: `/** @component button - Button.
 * @element button {@profile compact} - Compact layout.
 */
.button {}`,
      },
    ],
    fails: [
      {
        css: `/** @component button - Button.
 * @element button {@profile} - Invalid profile.
 */
.button {}`,
        reason: "`{@profile}` requires an identifier argument.",
      },
      {
        css: "/** @component {@private} card - Internal. */\n.card {}",
        reason: "`{@private}` must follow the record name.",
      },
      {
        css: `/** @component card - Card.
 * @modifier .card--compact {@alias} - Old name.
 */
.card {}
.card--compact {}`,
        reason: "`{@alias}` requires the canonical modifier it stands in for.",
      },
    ],
  },
  "invalid-custom-block-value": {
    passes: [
      {
        css: "/** @component button - Button.\n * @priority high\n */\n.button {}",
        config: PRIORITY_CONFIG,
      },
    ],
    fails: [
      {
        css: "/** @component button - Button.\n * @priority urgent\n */\n.button {}",
        config: PRIORITY_CONFIG,
        reason: "`urgent` isn't one of the declared values.",
      },
    ],
  },
  "malformed-tag-header": {
    passes: [
      { css: "/** @component tabs - Tabs.\n * @member panel {@restricted}\n */\n.tabs {}" },
      { css: "/** @component card - Card.\n * @example docs, demo - Valid.\n */\n.card {}" },
    ],
    fails: [
      {
        css: "/** @component tabs - Tabs.\n * @member panel private\n */\n.tabs {}",
        reason: "A membership restriction needs the `{@restricted}` marker, not a bare word.",
        expect: { tag: "member" },
      },
      {
        css: "/** @component card - Card.\n * @example a,,b - First.\n */\n.card {}",
        reason: "The example label list has an empty entry.",
        expect: { tag: "example" },
      },
    ],
  },
  "missing-prose-divider": {
    passes: [
      { css: "/** @component card - Card.\n * @annotation valid - Has a divider.\n */\n.card {}" },
    ],
    fails: [
      {
        css: "/** @component button A button. */\n.button {}",
        reason: "The summary follows the record name without a ` - ` divider.",
      },
      {
        css: "/** @component card - Card.\n * @remarks usage Missing divider.\n */\n.card {}",
        reason: "The remark's prose isn't separated from its kind.",
        expect: { tag: "remarks" },
      },
    ],
  },
  "unknown-block-tag": {
    passes: [
      {
        css: "/** @component card - Card.\n * @fixture - A custom tag.\n */\n.card {}",
        config: { tagDefinitions: [{ tagName: "@fixture", syntaxKind: "block" }] },
        note: "Configured custom tags are recognized.",
      },
    ],
    fails: [
      {
        css: "/** @component button - Header summary.\n * @summary - Legacy summary.\n */\n.button {}",
        reason: "`@summary` was removed; the summary belongs in the record header.",
      },
    ],
  },
  "unknown-inline-tag": {
    passes: [
      {
        css: "/** @component button - Button.\n * @remarks - See {@link button}.\n */\n.button {}",
      },
    ],
    fails: [
      {
        css: "/** @component button - Button.\n * @remarks - See {@typo value}.\n */\n.button {}",
        reason: "`{@typo}` isn't a built-in or configured inline tag.",
      },
    ],
  },
  "unknown-remark-kind": {
    passes: [
      { css: "/** @component card - Card.\n * @remarks usage - Description.\n */\n.card {}" },
    ],
    fails: [
      {
        css: "/** @component card - Card.\n * @remarks mystery - Description.\n */\n.card {}",
        reason: "`mystery` isn't a built-in or configured remark kind.",
      },
    ],
  },
};
