import { isPortableSourceKey, type CssDocConfiguration, type CssDocEntry } from "@cssdoc/core";
import type { CssDialect } from "@cssdoc/dialects";

import type { EmbeddedHost } from "./host-types.ts";
import type { InterpolationResolver } from "./interpolation-ranges.ts";
import type { JavaScriptCssScanner } from "./javascript-scanner.ts";
import type { RecordMetadataResolver } from "./record-metadata.ts";

/** A parsed model or source input shared by the output adapters. */
export interface ModelInput {
  /** Source strings to concatenate with newlines and parse; defaults to an empty string. */
  css?: string | string[];
  /** Parsed entries; when supplied, they take precedence over source and parser options. */
  entries?: CssDocEntry[];
  /** Tag configuration used when parsing CSS. */
  configuration?: CssDocConfiguration;
  /** Portable source key recorded on parsed entries. */
  sourceKey?: string;
  /** Non-CSS hosts extract embedded CSS first. Defaults to CSS. */
  lang?: EmbeddedHost | "css";
  /** Stylesheet dialect used to select the parser. Defaults to CSS. */
  dialect?: CssDialect;
  /** Resolve scanner-detected interpolations when parsing embedded source. */
  resolveInterpolations?: InterpolationResolver;
  /** Discover CSS templates using an injected JavaScript parser. */
  scanJavaScript?: JavaScriptCssScanner;
  /** Attach host binding metadata to parsed JavaScript records. */
  applyTemplateMetadata?: RecordMetadataResolver;
}

/** Validates the identity of a source input before parsing. */
export function validateModelSource(input: ModelInput): void {
  if (input.sourceKey !== undefined && !isPortableSourceKey(input.sourceKey)) {
    throw new TypeError("sourceKey must be a portable source key.");
  }
  if (input.sourceKey !== undefined && Array.isArray(input.css)) {
    throw new TypeError("A sourceKey identifies one CSS source, not an array.");
  }
}

/** Validates the single-source input accepted by output adapters. */
export function validateSingleModelInput(input: Omit<ModelInput, "css"> & { css?: string }): void {
  if (input.entries !== undefined && (input.css !== undefined || input.sourceKey !== undefined)) {
    throw new TypeError("Pass either entries or a CSS source, not both.");
  }
  if (input.entries === undefined && input.css === undefined) {
    throw new TypeError("A project, entries, or CSS source is required.");
  }
  if (input.css !== undefined) {
    if (typeof input.css !== "string") throw new TypeError("CSS must be a single source string.");
    if (!isPortableSourceKey(input.sourceKey)) {
      throw new TypeError("A portable sourceKey is required with CSS.");
    }
  }
}

/** Ensures a resolver has embedded source to operate on. */
export function validateInterpolationResolverInput(input: ModelInput): void {
  if (input.scanJavaScript && (input.entries || input.lang !== "js")) {
    throw new TypeError("JavaScript scanning requires a JavaScript source, not parsed entries.");
  }
  if (input.applyTemplateMetadata && (input.entries || input.lang !== "js")) {
    throw new TypeError("Template metadata requires a JavaScript source, not parsed entries.");
  }
  if (!input.resolveInterpolations) return;
  if (input.entries) {
    throw new TypeError("Interpolation resolution cannot be applied to parsed entries.");
  }
  if (!input.lang || input.lang === "css") {
    throw new TypeError("Interpolation resolution requires an embedded source language.");
  }
}

/** Reports source and parser options that cannot be applied to a prebuilt model. */
export function hasModelSourceOptions(input: ModelInput): boolean {
  return (
    input.css !== undefined ||
    input.sourceKey !== undefined ||
    input.lang !== undefined ||
    input.dialect !== undefined ||
    input.resolveInterpolations !== undefined ||
    input.scanJavaScript !== undefined ||
    input.applyTemplateMetadata !== undefined
  );
}

/** Rejects source, index, and lookup options that a resolved project would ignore. */
export function validateProjectModelInput(
  input: ModelInput & { index?: unknown; lookupFor?: unknown },
): void {
  if (
    hasModelSourceOptions(input) ||
    input.index !== undefined ||
    input.entries !== undefined ||
    input.lookupFor !== undefined ||
    input.configuration !== undefined
  ) {
    throw new TypeError("Pass either a project or source entries and parser options, not both.");
  }
}
