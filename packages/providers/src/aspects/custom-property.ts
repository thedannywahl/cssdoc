import type { CssPropertyDeclared } from "@cssdoc/core";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import {
  memberKey,
  type CssDocIndex,
  type Location,
  type PropertyAssignment,
  type PropertyUsage,
  type RecordInfo,
} from "@cssdoc/index";
import { PAREN_CLOSE_CHAR, PAREN_OPEN_CHAR } from "@cssdoc/regex";

import { matchesPropertyNamespace } from "../property-namespace.ts";
import { registrationSyntax } from "../property-syntax.ts";
import { matchesSyntax } from "../syntax.ts";
import type { Completion, Diagnostic, Hover, UsageOptions } from "../types.ts";
import { warn } from "./diagnostics.ts";
import { codeSpan, linkedSyntax } from "./hover-format.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  editorViewEntry,
  hoverDescription,
  referencesForEntry,
  type HoverReferenceContext,
  type RecordHoverEntry,
} from "./record-hover.ts";

/** Finds a declared custom property and its index in the owning record. */
function findProperty(
  index: CssDocIndex,
  name: string,
): { record: RecordInfo; index: number } | undefined {
  for (const rec of index.records) {
    const i = rec.entry.cssPropertiesDeclared.findIndex((p) => p.name === name);
    if (i !== -1) return { record: rec, index: i };
  }
  return undefined;
}

/** Uses the original CSS string when the syntax comes from a registration. */
function propertySyntax(property: CssPropertyDeclared, record: RecordInfo): string | undefined {
  const raw = record.cssPropertyRegistrations?.get(property.name)?.syntax;
  return raw === undefined ? property.syntax : registrationSyntax(raw);
}

/** Adds a resolved custom-property value to the hover when available. */
function appendPropertyHoverValue(lines: string[], label: string, value: string | undefined): void {
  if (value) lines.push("", `${label}: ${codeSpan(value)}`);
}

/** Appends the registered or current value. */
function appendDocumentedPropertyValues(
  lines: string[],
  declared: string | undefined,
  initialValue: string | undefined,
): void {
  appendPropertyHoverValue(lines, "Value", declared ?? initialValue);
}

/** Builds the property card from projected documentation and resolved values. */
function propertyHoverCard(
  name: string,
  declared: string | undefined,
  resolved: string | undefined,
  property: CssPropertyDeclared | undefined,
  entry: RecordHoverEntry | undefined,
  references: HoverReferenceContext,
): Hover {
  const lines = [
    `${codeSpan(name)}${property?.syntax ? ` — ${linkedSyntax(property.syntax)}` : ""}`,
  ];
  appendDocumentedPropertyValues(lines, declared, property?.initialValue);
  appendPropertyHoverValue(lines, "Resolves to", resolved);
  if (property?.description && entry) {
    lines.push("", hoverDescription(entry, property.description, references));
  }
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
}

/** Validates one registered initial value. */
function propertyValueDiagnostic(
  property: CssPropertyDeclared,
  recordName: string,
  label: string,
  value: string,
  span: Diagnostic["span"],
  syntax: string | undefined,
): Diagnostic | undefined {
  if (!syntax) return undefined;
  const match = matchesSyntax(syntax, value);
  if (match.skipped || match.ok) return undefined;
  return warn({
    aspect: "custom-property",
    rule: "invalid-default-value",
    message: `${label} ${codeSpan(value)} of ${codeSpan(property.name)} doesn't match its syntax ${codeSpan(syntax)}.`,
    record: recordName,
    span,
  });
}

/** Validates a custom property's fallback against its declared syntax. */
function fallbackDiagnostic(usage: PropertyUsage, index: CssDocIndex): Diagnostic | undefined {
  if (!usage.fallback) return undefined;
  const found = findProperty(index, usage.name);
  if (!found) return undefined;
  const property = found.record.entry.cssPropertiesDeclared.at(found.index);
  if (!property) return undefined;
  const syntax = propertySyntax(property, found.record);
  if (!syntax) return undefined;
  const match = matchesSyntax(syntax, usage.fallback);
  if (match.skipped || match.ok) return undefined;
  return warn({
    aspect: "custom-property",
    rule: "invalid-fallback-value",
    message: `${codeSpan(`var${PAREN_OPEN_CHAR}${usage.name}, …${PAREN_CLOSE_CHAR}`)} fallback ${codeSpan(usage.fallback)} doesn't match the declared syntax ${codeSpan(syntax)}.`,
    span: usage.loc,
  });
}

/** Providers for custom property documentation and usage. */
export const customProperty = {
  /** Author-side: registered initial values must match their syntax. */
  model(index: CssDocIndex): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const record of index.records) {
      for (const property of record.entry.cssPropertiesDeclared) {
        const propertyRecord = record.entry.name;
        const span = index.location(propertyRecord, memberKey("property", property.name))?.span;
        if (property.initialValue === undefined) continue;
        const diagnostic = propertyValueDiagnostic(
          property,
          propertyRecord,
          "Initial value",
          property.initialValue,
          span,
          propertySyntax(property, record),
        );
        if (diagnostic) out.push(diagnostic);
      }
    }
    return out;
  },

  /** Consumer-side: an assignment `--name: value` must match the property's declared syntax. */
  assignment(a: PropertyAssignment, index: CssDocIndex): Diagnostic[] {
    const found = findProperty(index, a.name);
    if (!found) return [];
    const property = found.record.entry.cssPropertiesDeclared[found.index];
    const syntax = propertySyntax(property, found.record);
    if (!syntax) return [];
    const m = matchesSyntax(syntax, a.value);
    if (m.skipped || m.ok) return [];
    return [
      warn({
        aspect: "custom-property",
        rule: "invalid-property-value",
        message: `${codeSpan(a.value)} doesn't match the declared syntax ${codeSpan(syntax)} of ${codeSpan(a.name)}.`,
        record: found.record.entry.name,
        span: a.loc,
      }),
    ];
  },

  /** Check a property reference's fallback and, when configured, whether its name is known. */
  propertyUsage(usage: PropertyUsage, index: CssDocIndex, options: UsageOptions): Diagnostic[] {
    const out: Diagnostic[] = [];
    const fallback = fallbackDiagnostic(usage, index);
    if (fallback) out.push(fallback);
    // Unknown custom property, checked only inside the project's own namespaces.
    if (
      options.propertyNamespaces?.some((namespace) =>
        matchesPropertyNamespace(usage.name, namespace),
      ) &&
      !findProperty(index, usage.name)
    ) {
      out.push(
        warn({
          aspect: "custom-property",
          rule: "unknown-custom-property",
          message: `${codeSpan(usage.name)} is not a documented custom property.`,
          span: usage.loc,
        }),
      );
    }
    return out;
  },

  /** Suggest declared custom properties from the index. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.records.flatMap(({ entry: original }) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry) return [];
      const ownerReferences = referencesForEntry(references, original);
      return entry.cssPropertiesDeclared.map((property) => ({
        label: property.name,
        kind: "property" as const,
        detail: property.syntax,
        documentation: property.description
          ? sanitizeMarkdownLinks(hoverDescription(entry, property.description, ownerReferences))
          : undefined,
      }));
    });
  },

  /** Render property documentation and resolved values, when available. */
  hover(
    name: string,
    index: CssDocIndex,
    valueIndex: CssDocIndex = index,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const found = findProperty(index, name);
    const { declared, resolved } = valueIndex.resolveCustomProperty(name);
    // Hover a documented `@property`, or any custom property the value graph knows.
    if (!found && declared === undefined) return undefined;
    const entry = found && editorViewEntry(found.record.entry, index, references);
    if (found && !entry) return undefined;
    const property = found && entry ? entry.cssPropertiesDeclared[found.index] : undefined;
    return propertyHoverCard(
      name,
      declared,
      resolved,
      property,
      entry,
      referencesForEntry(references, found?.record.entry),
    );
  },

  /** Find a custom property's source location, when indexed. */
  definition(name: string, index: CssDocIndex): Location | undefined {
    const found = findProperty(index, name);
    return found ? index.location(found.record.entry.name, memberKey("property", name)) : undefined;
  },
};
