/** Reference descriptions for structure-and-record-relationships rules. */
export const STRUCTURE_AND_RECORD_RELATIONSHIPS = {
  "duplicate-record-id": "Record identifier is duplicated within the same kind in this scope.",
  "duplicate-record-id-cross-kind": "Records of different kinds share an ID.",
  "structure-unknown-selector":
    "`@structure` references a selector that isn't the component class or a documented member.",
  "ambiguous-reference":
    "An unqualified prose reference or relationship matches multiple record targets.",
  "conflicting-annotation-definition":
    "An annotation name has conflicting definitions in its applicable scope.",
  "inheritance-cycle": "An annotation inheritance chain resolves back to an earlier annotation.",
  "missing-membership-reciprocity":
    "A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.",
  "reference-not-found": "A prose reference or relationship names a target that can't be resolved.",
  "relationship-conflict": "Authored relationship tags specify conflicting targets.",
  "restriction-mismatch":
    "Parent-side and child-side membership declarations disagree about restriction.",
  "restricted-member-outside-structure":
    "A restricted member isn't included in its parent's `@structure`.",
} as const;
