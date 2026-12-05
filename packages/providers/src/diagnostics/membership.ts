import { parseRecordReferenceList } from "@cssdoc/core/lite";

import type { Diagnostic } from "../types.ts";
import { grammarDiagnostic } from "./diagnostic.ts";
import type { AuthoredTag } from "./grammar.ts";

/** Reports invalid membership lists without resolving their targets. */
export function membershipHeaderDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  argument: string,
): Diagnostic | undefined {
  const { canonicalName: canonical } = tag;
  if (canonical !== "member" && canonical !== "memberOf") return undefined;
  if (hasPositionalMembershipRestriction(argument)) {
    return grammarDiagnostic(
      "malformed-tag-header",
      `Block tag "@${tag.name}" uses "{@restricted}" instead of the positional "private" marker.`,
      recordName,
      tag.span,
      canonical,
    );
  }
  const error = membershipHeaderError(canonical, argument);
  return error
    ? grammarDiagnostic(
        "malformed-tag-header",
        `Block tag "@${tag.name}" requires ${error}.`,
        recordName,
        tag.span,
        canonical,
      )
    : undefined;
}

/** Detects the removed positional membership restriction marker. */
function hasPositionalMembershipRestriction(argument: string): boolean {
  const markerStart = argument.lastIndexOf(" private");
  return markerStart > 0 && !argument.slice(0, markerStart).trimEnd().endsWith(",");
}

/** Describes invalid record lists. */
function membershipHeaderError(
  canonical: string | undefined,
  argument: string,
): string | undefined {
  if (canonical !== "member" && canonical !== "memberOf") return undefined;
  const subjects = parseRecordReferenceList(argument);
  if (subjects && (canonical !== "memberOf" || subjects.length === 1)) return undefined;
  return canonical === "memberOf"
    ? "one record reference"
    : "a comma-separated list of record references";
}
