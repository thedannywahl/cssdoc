import { parsePartStateArg, type CssPart, type CssState } from "@cssdoc/core/lite";
import { partStateSurfaces, resolvePartStateSubject } from "@cssdoc/core/selectors";
import type { RecordInfo, ReferenceLookup } from "@cssdoc/index";

import { headerArgumentWithoutMetadata } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import {
  hasPrivateSurfaceProse,
  partSurfaceRecord,
  undocumentedPartSurfaces,
} from "./part-surface.ts";
import type { AuthoredRecordTag } from "./surface.ts";

/** CSS states that are known but not enabled by the default pseudo-class set. */
const KNOWN_CONFIGURABLE_STATE_PSEUDO = /:(?:focus|hover)\b/u;

/** Maps a part-state resolution to its diagnostic rule. */
function partStateDiagnosticRule(
  status: "resolved" | "ambiguous" | "invalid-subject" | "missing",
): "ambiguous-surface" | "invalid-surface-subject" | "surface-not-found" {
  if (status === "ambiguous") return "ambiguous-surface";
  if (status === "invalid-subject") return "invalid-surface-subject";
  return "surface-not-found";
}

/** Builds the part-state diagnostic message for a missing or ambiguous subject. */
function partStateDiagnosticMessage(
  status: "resolved" | "ambiguous" | "invalid-subject" | "missing",
  subject: string,
  entryName: string,
): string {
  if (status === "ambiguous") {
    return `Documented CSS state "${subject}" matches multiple part surfaces.`;
  }
  const stateHint = KNOWN_CONFIGURABLE_STATE_PSEUDO.test(subject)
    ? " Add it to `statePseudoClasses` to document it."
    : "";
  return `Documented CSS state "${subject}" of "${entryName}" has no matching selector.${stateHint}`;
}

/** Reports missing or ambiguous CSS-backed part-state annotations. */
export function authoredPartStateDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  const subject = headerArgumentWithoutMetadata(tag);
  const parsed = parsePartStateArg(subject);
  if (!parsed) return undefined;
  const record = partSurfaceRecord(info, tag, lookup, "cssstate");
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  if (!record) return undefined;
  if ("diagnostic" in record) return record.diagnostic;
  const resolution = resolvePartStateSubject(record.record.entry.parts, parsed.owner, parsed.state);
  if (resolution.status === "resolved") return undefined;
  return warn({
    aspect: "record",
    rule: partStateDiagnosticRule(resolution.status),
    tag: "cssstate",
    message: partStateDiagnosticMessage(resolution.status, subject, info.entry.name),
    record: info.entry.name,
    span,
  });
}

/** Whether the effective authored description for this part state is private. */
function hasPrivateDescription(info: RecordInfo, part: CssPart, state: CssState): boolean {
  const tag = info.authoredDocTags?.findLast((item) => {
    if (item.canonicalName !== "cssstate" || !item.known || !item.enabled) return false;
    const parsed = parsePartStateArg(headerArgumentWithoutMetadata(item));
    if (!parsed) return false;
    const found = resolvePartStateSubject(info.entry.parts, parsed.owner, parsed.state);
    return found.status === "resolved" && found.part === part && found.state === state;
  });
  return hasPrivateSurfaceProse(tag);
}

/** Reports CSS-backed part states without descriptions and offers a scaffold. */
export function undocumentedPartStateDiagnostics(info: RecordInfo): Diagnostic[] {
  const surfaces = partStateSurfaces(info.entry.parts);
  return undocumentedPartSurfaces(info, "cssstate", surfaces, ({ part, state }) =>
    hasPrivateDescription(info, part, state),
  );
}
