import {
  isValidOutputDestination,
  parseReference,
  resolveEntryDestination,
  safeProseUrl,
  type CssDocProseLink,
  type CssDocEntry,
  type CssDocReference,
  type DocCommentProse,
} from "@cssdoc/core";
import { literalMarkdownText } from "@cssdoc/core/lite";

import { matchingProseBodies } from "./prose-origin.ts";
import type { ReferenceLookup } from "./reference.ts";

/** Output-specific destinations for a structured prose link. */
export interface ReferenceRenderContext {
  /** Prefix for pages emitted from the workspace. */
  baseHref: string;
  /** Page suffix for the output format, including its leading dot. */
  extension: string;
  /** Explicit output destinations keyed by portable reference. */
  destinations?: Readonly<Record<string, string>>;
  /** Consumer-side provider scopes and their configured page prefixes. */
  providers?: ReferenceLookup["providers"];
}

/** A display label and, when available, a safe output destination. */
export interface RenderedReference {
  /** Plain display text. Renderers must escape it for their output format. */
  label: string;
  /** Safe resolved destination; absent when the reference must remain unlinked. */
  href?: string;
}

/** Finds a source body when matching prose has one unambiguous rendered interpretation. */
export function linkedProseBody(
  entry: CssDocEntry,
  text: string | undefined,
  origin?: CssDocEntry["inheritedFrom"] | null,
): DocCommentProse | undefined {
  if (!text) return undefined;
  const bodies = matchingProseBodies(entry, text, origin);
  const first = bodies[0];
  if (!first?.links?.length) return undefined;
  const links = JSON.stringify(first.links);
  return bodies.every((body) => body.mode === first.mode && JSON.stringify(body.links) === links)
    ? first
    : undefined;
}

/** Derives a record page URL from a portable resolved identity. */
function recordDestination(
  target: CssDocReference,
  context: ReferenceRenderContext,
): string | undefined {
  if (!target.kind) return undefined;
  const parsed = parseReference(`${target.kind}:${target.name}`);
  if (!parsed.ok || parsed.reference.name !== target.name) return undefined;
  const { scope } = target;
  const providerId = scope.kind === "provider" ? scope.providerId : undefined;
  const sourceKey = scope.kind === "workspace" ? undefined : scope.sourceKey;
  const destination = resolveEntryDestination(
    { kind: target.kind, name: target.name, ...(sourceKey ? { source: { file: sourceKey } } : {}) },
    context.destinations,
    { providerId },
  );
  if (destination !== target.name && !isValidOutputDestination(destination)) return undefined;
  return destination;
}

/** Joins an output-specific prefix with a validated record destination. */
function recordHref(target: CssDocReference, context: ReferenceRenderContext): string | undefined {
  const { scope } = target;
  const baseHref =
    scope.kind === "provider"
      ? context.providers?.get(scope.providerId)?.baseHref
      : context.baseHref;
  if (baseHref === undefined || !safeProseUrl(baseHref)) return undefined;
  const destination = recordDestination(target, context);
  if (destination === undefined) return undefined;
  const href = `${baseHref.endsWith("/") ? baseHref : `${baseHref}/`}${destination}${context.extension}`;
  return safeProseUrl(href) ? href : undefined;
}

/**
 * Resolve a structured link for a particular output without storing output-specific hrefs.
 *
 * Unresolved or unsafe targets retain only their display label.
 */
export function renderReference(
  link: CssDocProseLink,
  context: ReferenceRenderContext,
): RenderedReference {
  if (link.status !== "resolved") return { label: link.label };
  const href =
    "url" in link.target
      ? safeProseUrl(link.target.url)
        ? link.target.url
        : undefined
      : recordHref(link.target, context);
  return href ? { label: link.label, href } : { label: link.label };
}

/** Formats a resolved reference as Markdown with a literal, escaped label. */
export function markdownReference(link: CssDocProseLink, context: ReferenceRenderContext): string {
  const { label, href } = renderReference(link, context);
  const safeLabel = literalMarkdownText(label);
  const safeHref = href
    ?.replaceAll("&", "&amp;")
    .replaceAll("(", "%28")
    .replaceAll(")", "%29")
    .replaceAll("<", "%3C")
    .replaceAll(">", "%3E")
    .replaceAll(" ", "%20");
  return safeHref ? `[${safeLabel}](${safeHref})` : safeLabel;
}

/** Renders source-mapped links in one description as Markdown. */
export function linkedMarkdownDescription(
  entry: CssDocEntry,
  text: string | undefined,
  context: ReferenceRenderContext,
): string | undefined {
  const body = linkedProseBody(entry, text);
  if (!body?.links) return text;
  return mapProseReferences(
    body.text,
    body.links,
    (fragment) => fragment,
    (link) => markdownReference(link, context),
  );
}

/** Replaces source-mapped links while preserving text between their UTF-16 ranges. */
export function mapProseReferences(
  text: string,
  links: readonly CssDocProseLink[],
  renderText: (text: string) => string,
  renderLink: (link: CssDocProseLink) => string,
): string {
  let result = "";
  let cursor = 0;
  for (const link of links) {
    if (
      !Number.isSafeInteger(link.start) ||
      !Number.isSafeInteger(link.end) ||
      link.start < cursor ||
      link.end <= link.start ||
      link.end > text.length
    ) {
      throw new Error("Invalid structured prose link range.");
    }
    result += renderText(text.slice(cursor, link.start)) + renderLink(link);
    cursor = link.end;
  }
  return result + renderText(text.slice(cursor));
}
