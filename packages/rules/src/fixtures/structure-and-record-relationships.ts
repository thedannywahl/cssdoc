import type { STRUCTURE_AND_RECORD_RELATIONSHIPS } from "../definitions/structure-and-record-relationships.ts";
import type { RuleFixtures } from "../types.ts";

/** Tabs that own a restricted tab through both sides and the parent structure. */
const RESTRICTED_TABS = `/** @component tabs - Tabs.
 * @member tab {@restricted}
 * @structure
 * .tabs {
 *   @component tab {}
 * }
 */
.tabs {}
/** @component tab - Tab.
 * @memberOf tabs {@restricted}
 */
.tab {}`;

/** Pass and fail examples for structure-and-record-relationships rules. */
export const STRUCTURE_AND_RECORD_RELATIONSHIP_FIXTURES: Partial<
  Record<keyof typeof STRUCTURE_AND_RECORD_RELATIONSHIPS, RuleFixtures>
> = {
  "duplicate-record-id": {
    passes: [
      {
        css: "/** @component badge - A badge. */\n.badge {}\n/** @component chip - A chip. */\n.chip {}",
      },
    ],
    fails: [
      {
        css: `/** @component badge - A badge. */
.badge {}
/** @component badge - Another badge record. */
.badge-alt {}`,
        reason: "Two component records share the ID `badge`.",
      },
    ],
  },
  "duplicate-record-id-cross-kind": {
    passes: [
      {
        css: "/** @component badge - A badge. */\n.badge {}\n/** @utility badge-layout - Badge layout. */\n.badge-layout {}",
      },
    ],
    fails: [
      {
        css: "/** @component badge - A badge. */\n.badge {}\n/** @utility badge - A badge utility. */\n.badge-layout {}",
        reason: "A component and a utility both use the ID `badge`.",
      },
    ],
  },
  "structure-unknown-selector": {
    passes: [
      {
        css: `/** @component alert - An alert.
 * @slot - The message.
 * @structure
 * .alert {
 *   slot {}
 *   .close-button {}
 * }
 */
.alert {}
/** @component close-button - A dismiss control. */
.close-button {}`,
        note: "A documented sibling component can appear as a child.",
      },
    ],
    fails: [
      {
        css: `/** @component alert - An alert.
 * @structure
 * .alert {
 *   .bogus {}
 * }
 */
.alert {}`,
        reason: "`.bogus` isn't the component class, a documented member, or a sibling component.",
        expect: { count: 1 },
      },
    ],
  },
  "ambiguous-reference": {
    passes: [
      {
        css: `/** @component child - Child.
 * @memberOf parent
 */
.child {}
/** @component parent - Parent.
 * @member child
 */
.parent {}`,
      },
    ],
    fails: [
      {
        css: `/** @component child - Child.
 * @memberOf duplicate
 */
.child {}
/** @component duplicate - First. */
.one-duplicate {}
/** @component duplicate - Second. */
.two-duplicate {}`,
        reason: "Two records are named `duplicate`, so the reference has no single target.",
        expect: { tag: "memberOf" },
      },
    ],
  },
  "conflicting-annotation-definition": {
    passes: [
      {
        css: `/** @component card - Card.
 * @annotation badge.note - First definition.
 * @annotation badge.other - Another note.
 */
.card {}`,
      },
    ],
    fails: [
      {
        css: `/** @component card - Card.
 * @annotation badge.note - First definition.
 * @annotation badge.note - Later definition.
 */
.card {}`,
        reason: "`badge.note` is defined twice with different text.",
        expect: { count: 1, tag: "annotation" },
      },
    ],
  },
  "inheritance-cycle": {
    passes: [
      {
        css: "/** @component base - Base. */\n.base {}\n/** @component child - Child.\n * @extends base\n */\n.child {}",
      },
    ],
    fails: [
      {
        css: `/** @component a - A.
 * @extends b
 */
.a {}
/** @component b - B.
 * @extends a
 */
.b {}`,
        reason: "`a` extends `b`, which extends `a` again.",
        expect: { tag: "extends" },
      },
    ],
  },
  "missing-membership-reciprocity": {
    passes: [
      {
        css: RESTRICTED_TABS,
        config: { membership: { reciprocity: "require" } },
      },
    ],
    fails: [
      {
        css: `/** @component tabs - Tabs. */
.tabs {}
/** @component tab - Tab.
 * @memberOf tabs
 */
.tab {}`,
        config: { membership: { reciprocity: "require" } },
        reason: "The tab claims `tabs` as its parent, but `tabs` has no matching `@member`.",
        expect: { tag: "memberOf" },
      },
    ],
  },
  "reference-not-found": {
    passes: [
      {
        css: `/** @component table - A data table. */
.table {}
/** @component table-cell - A table cell.
 * @memberOf table
 */
.table-cell {}`,
      },
    ],
    fails: [
      {
        css: "/** @component table-cell - A table cell.\n * @memberOf ghost-table\n */\n.table-cell {}",
        reason: "No record named `ghost-table` exists.",
        expect: { tag: "memberOf" },
      },
      {
        css: "/** @component child - Child.\n * @extends absent\n */\n.child {}",
        reason: "No record named `absent` exists to inherit from.",
        expect: { tag: "extends" },
      },
    ],
  },
  "relationship-conflict": {
    passes: [
      {
        css: `/** @component alpha - Alpha.
 * @member tab
 */
.alpha {}
/** @component tab - Tab.
 * @memberOf alpha
 */
.tab {}`,
      },
    ],
    fails: [
      {
        css: `/** @component alpha - Alpha.
 * @member tab
 */
.alpha {}
/** @component beta - Beta.
 * @member tab
 */
.beta {}
/** @component tab - Tab.
 * @memberOf beta
 */
.tab {}`,
        reason: "Both `alpha` and `beta` claim `tab` as a member.",
        expect: { count: 1, tag: "member" },
      },
    ],
  },
  "restriction-mismatch": {
    passes: [{ css: RESTRICTED_TABS }],
    fails: [
      {
        css: `/** @component tabs - Tabs.
 * @member tab {@restricted}
 */
.tabs {}
/** @component tab - Tab.
 * @memberOf tabs
 */
.tab {}`,
        reason: "The parent marks `tab` restricted, but the child's `@memberOf` doesn't.",
        expect: { tag: "member" },
      },
    ],
  },
  "restricted-member-outside-structure": {
    passes: [{ css: RESTRICTED_TABS }],
    fails: [
      {
        css: `/** @component side-nav-bar - A side navigation rail. */
.side-nav-bar {}
/** @component side-nav-bar-item - A side nav item.
 * @memberOf side-nav-bar {@restricted}
 */
.side-nav-bar-item {}`,
        reason: "The restricted item never appears in its parent's `@structure`.",
      },
    ],
  },
};
