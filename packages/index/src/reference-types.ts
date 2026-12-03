import type {
  CssAnimation,
  ReferenceMemberKind,
  CssFunction,
  CssLayer,
  CssPart,
  CssPropertyDeclared,
  CssSlot,
  CssTokenConsumed,
} from "@cssdoc/core";
import type { SelectorKey } from "@cssdoc/core/selectors";

import type { CssDocIndex } from "./index-model.ts";
import type {
  ContainerOccurrence,
  MediaOccurrence,
  RecordInfo,
  ScopeOccurrence,
  SourceSpan,
  SupportsOccurrence,
} from "./model-types.ts";

/** Maps each supported named-member kind to its model type. */
type NamedMemberByKind = {
  csspart: CssPart;
  slot: CssSlot;
  property: CssPropertyDeclared;
  token: CssTokenConsumed;
  function: CssFunction;
  keyframes: CssAnimation;
  layer: CssLayer;
};

/** One occurrence of a named surface, before model deduplication. */
export type NamedMemberOccurrence = {
  [K in keyof NamedMemberByKind]: {
    /** Typed surface represented by this occurrence. */
    kind: K;
    /** The surface at this occurrence. */
    member: NamedMemberByKind[K];
    /** Source range of the occurrence, when available. */
    span?: SourceSpan;
  };
}[keyof NamedMemberByKind];

/** A selector-backed surface before model deduplication or documentation aliasing. */
export interface SelectorMemberOccurrence {
  /** Typed surface represented by this occurrence. */
  kind: "modifier" | "part" | "wrapper" | "state" | "pseudo-element";
  /** Original CSS selector identifying the surface. */
  selector: string;
  /** Source range of the occurrence, when available. */
  span?: SourceSpan;
}

/** One indexed source and its explicitly assigned portable source key, when available. */
export interface ReferenceSource {
  /** Index whose records are candidates in this source. */
  index: CssDocIndex;
  /** Project-relative or explicitly assigned virtual key; never inferred from an absolute path. */
  sourceKey?: string;
  /** Whether named member occurrences are complete, either in the model or the occurrence map. */
  membersComplete?: boolean;
  /**
   * Occurrences for records whose model has collapsed duplicates. When provided, a record missing
   * from this map has unavailable members; use an empty list if it has no named surfaces.
   */
  namedMemberOccurrences?: ReadonlyMap<RecordInfo, readonly NamedMemberOccurrence[]>;
  /**
   * Selector occurrences, keyed by the source index's records. An absent record is unavailable,
   * not empty; provide an empty list for a complete record with no selector-backed surfaces.
   */
  selectorMemberOccurrences?: ReadonlyMap<RecordInfo, readonly SelectorMemberOccurrence[]>;
  /** Whether the selector occurrence map contains every relevant occurrence. Defaults to false. */
  selectorMembersComplete?: boolean;
}

/** A lookup scope and whether its candidate set is complete. */
export interface ReferenceLookupScope {
  /** Indexed sources available in this scope. */
  sources: readonly ReferenceSource[];
  /** False if loading or analysis left the candidate set incomplete. */
  complete: boolean;
  /** Consumer-configured page URL prefix for a provider, when supplied. */
  baseHref?: string;
}

/** Workspace and provider scopes used for reference resolution. */
export interface ReferenceLookup {
  /** Candidate set used by unqualified and local source-qualified references. */
  workspace: ReferenceLookupScope;
  /** Provider candidate sets keyed by the consumer-side provider ID. */
  providers?: ReadonlyMap<string, ReferenceLookupScope>;
}

/** A record candidate with its portable source provenance. */
export interface ReferenceCandidate {
  /** Indexed record, including its source spans where available. */
  record: RecordInfo;
  /** Source key explicitly supplied for its index. */
  sourceKey?: string;
  /** Provider ID for a provider-scoped lookup. */
  providerId?: string;
  /** Whether this source retains all named member occurrences. */
  membersComplete?: boolean;
  /** Named occurrences supplied for this particular record, before deduplication. */
  namedMemberOccurrences?: readonly NamedMemberOccurrence[];
  /** Whether a supplied named-occurrence map contains this record. */
  namedMembersAvailable?: boolean;
  /** Selector occurrences supplied for this particular record. */
  selectorMemberOccurrences?: readonly SelectorMemberOccurrence[];
  /** Whether the selector occurrences are complete. */
  selectorMembersComplete?: boolean;
}

/** Result of resolving the record portion of a reference. */
export type RecordReferenceResolution =
  | {
      /** Exactly one record matches in a complete lookup scope. */
      status: "resolved";
      /** Matching record and its source provenance. */
      candidate: ReferenceCandidate;
    }
  | {
      /** No record matches in a complete lookup scope. */
      status: "missing";
    }
  | {
      /** Multiple records match in a complete lookup scope. */
      status: "ambiguous";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The required scope or source provenance is incomplete. */
      status: "unavailable";
      /** Known record candidates; their uniqueness cannot be established. */
      candidates: readonly ReferenceCandidate[];
    };

/** Adds the record-ambiguity stage to member-resolution results. */
export type MemberRecordResolution =
  | Exclude<RecordReferenceResolution, { status: "ambiguous" }>
  | {
      status: "ambiguous";
      stage: "record";
      candidates: readonly ReferenceCandidate[];
    };

/** Describes missing, ambiguous, or unique member candidates. */
export type MemberCandidatesResolution<Candidate> =
  | { status: "missing" }
  | { status: "ambiguous"; stage: "member"; candidates: Candidate[] }
  | { status: "resolved"; candidate: Candidate };

/** Carries a resolved record and validated key into member lookup. */
export type PreparedMemberReference<Key extends { status: "valid" }> =
  | { status: "invalid-subject" }
  | { status: "unavailable"; candidates: [] }
  | Exclude<MemberRecordResolution, { status: "resolved" }>
  | { status: "resolved"; candidate: ReferenceCandidate; key: Key };

/** Memoized normalization for an occurrence, invalidated if its authored text changes. */
export type OccurrenceKeyCache<Key> = WeakMap<object, { input: string; key: Key }>;

/** One named member and the record that owns it. */
export interface NamedMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Member type from the authored reference. */
  kind: ReferenceMemberKind;
  /** The matching modeled surface. */
  member:
    | CssPart
    | CssSlot
    | CssPropertyDeclared
    | CssTokenConsumed
    | CssFunction
    | CssAnimation
    | CssLayer;
  /** Source range of this occurrence, when supplied. */
  span?: SourceSpan;
}

/** Resolution of the named-member forms supported by {@link resolveNamedMemberReference}. */
export type NamedMemberResolution =
  | {
      /** Exactly one named-member occurrence matches. */
      status: "resolved";
      /** Matching named member and its owning record. */
      candidate: NamedMemberCandidate;
    }
  | {
      /** No record or named member matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple named-member occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching named-member occurrences retained without deduplication. */
      candidates: readonly NamedMemberCandidate[];
    }
  | {
      /** Required records or named-member occurrences are incomplete or unsupported. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is invalid for the requested named-member type. */
      status: "invalid-subject";
    };

/** One selector-backed occurrence and its owning record. */
export interface SelectorMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** The original, occurrence-preserving selector surface. */
  occurrence: SelectorMemberOccurrence;
}

/** Resolution of a selector-backed member reference. */
export type SelectorMemberResolution =
  | {
      /** Exactly one selector-backed occurrence matches. */
      status: "resolved";
      /** Matching selector occurrence and its owning record. */
      candidate: SelectorMemberCandidate;
    }
  | {
      /** No record or selector occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple selector-backed occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching selector occurrences retained without deduplication. */
      candidates: readonly SelectorMemberCandidate[];
    }
  | {
      /** Required records, selector occurrences, or selector syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid selector for the requested member type. */
      status: "invalid-subject";
    };

/** CSS selector subject classification and its normalized identity when supported. */
export type SelectorMemberSubjectKey = SelectorKey;

/** One CSS `@scope` occurrence and its owning record. */
export interface ScopeMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS scope. */
  occurrence: ScopeOccurrence;
}

/** Resolution of a CSS scope member reference. */
export type ScopeMemberResolution =
  | {
      /** Exactly one CSS scope occurrence matches. */
      status: "resolved";
      /** Matching scope occurrence and its owning record. */
      candidate: ScopeMemberCandidate;
    }
  | {
      /** No record or scope occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple scope occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching scope occurrences retained without deduplication. */
      candidates: readonly ScopeMemberCandidate[];
    }
  | {
      /** Required records, scope occurrences, or scope syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS scope prelude. */
      status: "invalid-subject";
    };

/** One CSS `@media` occurrence and its owning record. */
export interface MediaMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS media rule. */
  occurrence: MediaOccurrence;
}

/** Resolution of a CSS media member reference. */
export type MediaMemberResolution =
  | {
      /** Exactly one CSS media occurrence matches. */
      status: "resolved";
      /** Matching media occurrence and its owning record. */
      candidate: MediaMemberCandidate;
    }
  | {
      /** No record or media occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple media occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching media occurrences retained without deduplication. */
      candidates: readonly MediaMemberCandidate[];
    }
  | {
      /** Required records, media occurrences, or media syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS media prelude. */
      status: "invalid-subject";
    };

/** One CSS `@container` occurrence and its owning record. */
export interface ContainerMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS container rule. */
  occurrence: ContainerOccurrence;
}

/** Resolution of a CSS container member reference. */
export type ContainerMemberResolution =
  | {
      /** Exactly one CSS container occurrence matches. */
      status: "resolved";
      /** Matching container occurrence and its owning record. */
      candidate: ContainerMemberCandidate;
    }
  | {
      /** No record or container occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple container occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching container occurrences retained without deduplication. */
      candidates: readonly ContainerMemberCandidate[];
    }
  | {
      /** Required records, container occurrences, or container syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS container prelude. */
      status: "invalid-subject";
    };

/** One CSS `@supports` occurrence and its owning record. */
export interface SupportsMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS supports rule. */
  occurrence: SupportsOccurrence;
}

/** Resolution of a CSS supports member reference. */
export type SupportsMemberResolution =
  | {
      /** Exactly one CSS supports occurrence matches. */
      status: "resolved";
      /** Matching supports occurrence and its owning record. */
      candidate: SupportsMemberCandidate;
    }
  | {
      /** No record or supports occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple supports occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching supports occurrences retained without deduplication. */
      candidates: readonly SupportsMemberCandidate[];
    }
  | {
      /** Required records, supports occurrences, or supports syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS supports prelude. */
      status: "invalid-subject";
    };
