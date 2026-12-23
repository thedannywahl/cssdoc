import type { CssDocEntry, CssDocReference, CssModifier, CssSelectorContext } from "@cssdoc/core";
import {
  isPortableSourceKey,
  parseAffectsHeader,
  parseReference,
  redactSurfaceOrigins,
} from "@cssdoc/core/lite";

import type { PublicModelOptions } from "./public-model.ts";
import type { ReferenceCandidate } from "./reference-types.ts";
import { resolveRecordReference } from "./reference.ts";

/** Checks a composition origin in the original record's lookup scope. */
export function compositionOriginIsPublic(
  target: CssSelectorContext["target"],
  entry: CssDocEntry,
  options: PublicModelOptions,
): boolean {
  return (
    isPortableSourceKey(target.sourceKey) &&
    identityIsPublic(
      target.name,
      target.kind,
      target.providerId,
      target.sourceKey,
      entry,
      "cssPropertiesDeclared",
      options,
      options.includeInternal,
    )
  );
}

/** Removes references whose target is internal or cannot be safely resolved. */
export function projectPublicRelationships(
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
): CssDocEntry {
  const selectorContexts = original.selectorContexts?.filter(({ target }) =>
    isPortableSourceKey(target.sourceKey)
      ? identityIsPublic(
          target.name,
          target.kind,
          target.providerId,
          target.sourceKey,
          original,
          "selectorContexts",
          options,
          options.includeInternal,
        )
      : false,
  );
  const withContexts = selectorContexts?.length ? { ...entry, selectorContexts } : entry;
  if (options.includeInternal) return withContexts;
  const hiddenRelated = new Set<string>();
  const related = entry.related.filter((item, index) => {
    const visible = relationshipIsVisible(
      item.name,
      original,
      `related[${index}]`,
      options,
      item.inheritedFrom,
    );
    if (!visible) hiddenRelated.add(item.name);
    return visible;
  });
  const result = { ...withContexts, ...projectEffectTargets(entry, original, options), related };
  const hiddenMembership = projectMembership(result, entry, original, options);
  if (
    result.membership?.status === "resolved" &&
    !membershipParentIsPublic(result.membership.parent, original, options)
  ) {
    delete result.membership;
  }
  const extendsVisible =
    entry.extends === undefined || referenceIsPublic(entry.extends, original, "extends", options);
  const replacementVisible = replacementIsVisible(entry, original, options);
  const prose = filterRelationshipProse(
    entry,
    original,
    options,
    extendsVisible,
    replacementVisible,
    hiddenRelated,
    hiddenMembership,
  );
  redactInheritance(result, original, options, extendsVisible);
  redactReplacement(result, replacementVisible);
  if (prose) result.prose = prose;
  return redactSurfaceOrigins(result, (origin) => originIsPublic(origin, original, options));
}

/** Checks whether a resolved membership parent is publicly visible. */
function membershipParentIsPublic(
  parent: Extract<NonNullable<CssDocEntry["membership"]>, { status: "resolved" }>["parent"],
  entry: CssDocEntry,
  options: PublicModelOptions,
): boolean {
  return identityIsPublic(
    parent.name,
    parent.kind,
    parent.providerId,
    parent.sourceKey,
    entry,
    "membership",
    options,
  );
}

/** Filters membership targets and reports whether authored headers need redaction. */
function projectMembership(
  result: CssDocEntry,
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
): { member: boolean; memberOf: boolean } {
  const members = entry.members?.filter((name) =>
    relationshipIsVisible(name, original, "members", options),
  );
  const declarations = entry.memberDeclarations?.filter(({ name }) =>
    relationshipIsVisible(name, original, "memberDeclarations", options),
  );
  const parentDeclarations = entry.memberOfDeclarations?.filter(({ component }) =>
    relationshipIsVisible(component, original, "memberOfDeclarations", options),
  );
  const parentVisible =
    !entry.memberOf ||
    relationshipIsVisible(entry.memberOf.component, original, "memberOf", options);
  if (members) result.members = members;
  if (declarations) result.memberDeclarations = declarations;
  if (parentDeclarations) result.memberOfDeclarations = parentDeclarations;
  if (!parentVisible) delete result.memberOf;
  return {
    member:
      hasFilteredItems(entry.members, members) ||
      hasFilteredItems(entry.memberDeclarations, declarations),
    memberOf: !parentVisible || hasFilteredItems(entry.memberOfDeclarations, parentDeclarations),
  };
}

/** Whether a projection dropped one or more items. */
function hasFilteredItems(before?: readonly unknown[], after?: readonly unknown[]): boolean {
  return (before?.length ?? 0) !== (after?.length ?? 0);
}

/** Keeps a replacement only when its referenced record is public and available. */
function replacementIsVisible(
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
): boolean {
  return (
    !entry.deprecatedReplacement ||
    referenceIsPublic(entry.deprecatedReplacement, original, "deprecatedReplacement", options)
  );
}

/** Removes a hidden replacement without discarding independent guidance. */
function redactReplacement(result: CssDocEntry, visible: boolean): void {
  if (visible) return;
  if (result.deprecated === result.deprecatedReplacement) result.deprecated = "";
  delete result.deprecatedReplacement;
}

/** Removes private inheritance identity and unavailable provenance. */
function redactInheritance(
  result: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
  extendsVisible: boolean,
): void {
  if (!extendsVisible) delete result.extends;
  if (result.inheritedFrom && !originIsPublic(result.inheritedFrom, original, options)) {
    delete result.inheritedFrom;
  }
}

/** Removes source headers that would reveal hidden relationship targets. */
function filterRelationshipProse(
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
  extendsVisible: boolean,
  replacementVisible: boolean,
  hiddenRelated: ReadonlySet<string>,
  hiddenMembership: { member: boolean; memberOf: boolean },
): CssDocEntry["prose"] {
  return entry.prose?.flatMap((body) => {
    if (body.tag === "deprecated" && !replacementVisible) {
      return [{ ...body, header: "@deprecated" }];
    }
    if (isHiddenRelationshipBody(body.tag, extendsVisible, hiddenMembership)) return [];
    if (body.tag === "affects") {
      return effectHeaderIsPublic(body.header, original, options) ? [body] : [];
    }
    if (body.tag !== "related") return [body];
    return relatedHeaderIsHidden(body.header, hiddenRelated) ? [] : [body];
  });
}

/** Checks whether a related-record header names a hidden target. */
function relatedHeaderIsHidden(header: string, hidden: ReadonlySet<string>): boolean {
  const name = header.slice("@related".length).trim();
  return hidden.has(name.startsWith(".") ? name.slice(1) : name);
}

/** Selects relationship prose that would reveal an inaccessible target. */
function isHiddenRelationshipBody(
  tag: string,
  extendsVisible: boolean,
  hidden: { member: boolean; memberOf: boolean },
): boolean {
  return (
    (tag === "extends" && !extendsVisible) ||
    (tag === "member" && hidden.member) ||
    (tag === "memberOf" && hidden.memberOf)
  );
}

/** Keeps an effect header only when all referenced targets are public. */
function effectHeaderIsPublic(header: string, original: CssDocEntry, options: PublicModelOptions) {
  const parsed = parseAffectsHeader(header.slice("@affects".length));
  return (
    parsed !== undefined &&
    parsed.targets.every((target) => referenceIsPublic(target, original, "prose", options))
  );
}

/** Removes inaccessible targets from record and part modifier effects. */
function projectEffectTargets(
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
): Pick<CssDocEntry, "modifiers" | "parts"> {
  const modifier = (item: CssModifier, path: string): CssModifier => ({
    ...item,
    ...(item.affects
      ? {
          affects: item.affects.filter((affect, index) =>
            referenceIsPublic(affect.target, original, `${path}.affects[${index}]`, options),
          ),
        }
      : {}),
  });
  return {
    modifiers: entry.modifiers.map((item, index) => modifier(item, `modifiers[${index}]`)),
    parts: entry.parts.map((part, index) => ({
      ...part,
      ...(part.modifiers
        ? {
            modifiers: part.modifiers.map((item, child) =>
              modifier(item, `parts[${index}].modifiers[${child}]`),
            ),
          }
        : {}),
    })),
  };
}

/** Resolves inheritance provenance in its declared source or provider scope. */
function originIsPublic(
  origin: NonNullable<CssDocEntry["inheritedFrom"]>,
  entry: CssDocEntry,
  options: PublicModelOptions,
): boolean {
  return identityIsPublic(
    origin.name,
    undefined,
    origin.providerId,
    origin.file,
    entry,
    "inheritedFrom",
    options,
  );
}

/** Resolves a source-qualified identity and checks its visibility. */
function identityIsPublic(
  name: string,
  kind: CssDocReference["kind"],
  providerId: string | undefined,
  sourceKey: string | undefined,
  entry: CssDocEntry,
  path: string,
  options: PublicModelOptions,
  includeInternal = false,
): boolean {
  const scope: CssDocReference["scope"] =
    providerId === undefined
      ? sourceKey
        ? { kind: "source", sourceKey }
        : { kind: "workspace" }
      : {
          kind: "provider",
          providerId,
          ...(sourceKey ? { sourceKey } : {}),
        };
  const result = resolveRecordReference({ name, kind, scope }, options.lookupFor({ entry, path }));
  return result.status === "resolved" && (includeInternal || candidateIsPublic(result.candidate));
}

/** Checks a resolved record candidate's publication visibility. */
function candidateIsPublic(candidate: ReferenceCandidate): boolean {
  return candidate.record.entry.visibility !== "internal";
}

/** Keeps a reference only when its owning record is uniquely known and public. */
function referenceIsPublic(
  text: string,
  entry: CssDocEntry,
  path: string,
  options: PublicModelOptions,
): boolean {
  const parsed = parseReference(text);
  if (!parsed.ok) return false;
  const lookup = options.lookupFor({ entry, path });
  const result = resolveRecordReference(parsed.reference, lookup);
  return result.status === "resolved" && candidateIsPublic(result.candidate);
}

/** Resolves relationship names in their author's workspace or inherited provider scope. */
function relationshipIsVisible(
  name: string,
  entry: CssDocEntry,
  path: string,
  options: PublicModelOptions,
  origin?: CssDocEntry["inheritedFrom"],
): boolean {
  const lookup = options.lookupFor({
    entry,
    path,
    inheritedFrom: origin?.name,
    inheritedFromFile: origin?.file,
    ...(origin?.providerId ? { inheritedFromProvider: origin.providerId } : {}),
  });
  const parsed = parseReference(name);
  if (!parsed.ok || parsed.reference.member) return false;
  const result = resolveRecordReference(parsed.reference, lookup);
  if (result.status === "resolved") return candidateIsPublic(result.candidate);
  if (result.status === "ambiguous") return result.candidates.every(candidateIsPublic);
  const status: "missing" | "unavailable" = result.status;
  return status === "missing";
}
