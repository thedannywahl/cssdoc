/**
 * The tag-definition registry — cssdoc's analog to `@microsoft/tsdoc`'s `TSDocConfiguration` /
 * `TSDocTagDefinition`. It names the vocabulary a parse understands: the built-in **standard** tags
 * (seeded automatically) plus any **custom** tags registered on top (typically loaded from a
 * `cssdoc.json` by `@cssdoc/config`). The parser consults the configuration to decide which record
 * tags open a boundary, which standard tags are active, and which unknown tags to capture as custom
 * blocks rather than ignore.
 *
 * The vocabulary is expansive and modeled on TSDoc's kind taxonomy — `record` / `block` / `modifier` /
 * `inline` — and covers the modern CSSOM surface. See `@cssdoc/spec`'s `grammar/CssDoc.grammarkdown`
 * for the formal shape of each tag.
 *
 * @module
 */
import { LOWERCASE_HYPHENATED_NAME, AT_CHAR } from "@cssdoc/regex";
import { CSSDOC_TAGS, CSSDOC_TAG_NAMES } from "@cssdoc/spec";

import {
  copyCustomBlockContract,
  type CssDocCustomBlockContract,
} from "./custom-block-contract.ts";
import type { CssRecordKind } from "./model.ts";
import {
  DEFAULT_MODIFIER_CONVENTION,
  resolveModifierConvention,
  type ModifierConvention,
  type ModifierConventionInput,
} from "./modifier.ts";

/** Matches lowercase, hyphenated remark-kind identifiers. */
const KIND: RegExp = LOWERCASE_HYPHENATED_NAME;

/** Default release-stage vocabulary. */
export const DEFAULT_RELEASE_STAGES = ["alpha", "beta", "experimental", "stable"] as const;

/**
 * The syntactic kind of a tag, mirroring TSDoc's Block/Modifier/Inline split, plus cssdoc's own
 * `record` kind for the tags that open a documentation record (`@component`, `@utility`, …).
 */
export type CssDocSyntaxKind = "record" | "block" | "modifier" | "inline";

/** Argument constraints for an inline tag when it is used as header metadata. */
export type CssDocInlineMetadataArgument = "none" | "optional" | "required";

/** Header-metadata behavior for a custom inline tag. */
export interface CssDocInlineMetadataOptions {
  /** Canonical parent block tags that may contain this inline tag as metadata. */
  parents: readonly string[];
  /** Whether header metadata accepts no argument, any optional argument, or requires one. */
  argument: CssDocInlineMetadataArgument;
}

/** Built-in block tags whose headers support scoped inline metadata. */
export const CSSDOC_HEADER_METADATA_PARENTS: ReadonlySet<string> = new Set([
  "component",
  "utility",
  "declaration",
  "modifier",
  "part",
  "wrapper",
  "property",
  "element",
  "member",
  "memberOf",
  "example",
  "annotation",
  "ref",
]);

/** Options for constructing a {@link CssDocTagDefinition}. */
export interface CssDocTagDefinitionOptions {
  /** The tag name, with or without a leading `@` (e.g. `@modifier` or `modifier`). */
  tagName: string;
  /** The tag's syntactic kind. */
  syntaxKind: CssDocSyntaxKind;
  /** Whether the tag may appear more than once in a comment (defaults to `false`). */
  allowMultiple?: boolean;
  /** For `record` tags, the {@link CssRecordKind} the tag selects. */
  recordKind?: CssRecordKind;
  /** The canonical tag (without `@`) this tag is an alias of, e.g. `@name` aliases `component`. */
  aliasFor?: string;
  /** A one-line description of the tag's purpose, surfaced in editor completions/hover. */
  description?: string;
  /** Optional header-metadata behavior for custom inline tags. */
  metadata?: CssDocInlineMetadataOptions;
  /** Optional explicit value contract for a custom block tag. */
  customBlock?: CssDocCustomBlockContract;
}

/** Validates tag names with an optional leading at sign. */
const TAG_NAME: RegExp = /^@?[A-Za-z][0-9A-Za-z-]*$/u;

/** Removes one leading at sign from a validated tag name. */
const LEADING_AT: RegExp = /^@/u;

/** One tag in the vocabulary: its name, kind, and how it may be used. */
export class CssDocTagDefinition {
  /** The normalized tag name, always with a leading `@` (e.g. `@modifier`). */
  readonly tagName: string;
  /** The tag name without its leading `@` (e.g. `modifier`). */
  readonly tagNameWithoutAt: string;
  /** The tag's syntactic kind, including `record` for record-opening tags. */
  readonly syntaxKind: CssDocSyntaxKind;
  /** Whether the tag may appear multiple times in one comment. */
  readonly allowMultiple: boolean;
  /** The kind selected by a record-opening tag, when specified. */
  readonly recordKind?: CssRecordKind;
  /** The canonical tag name (without `@`) this aliases, if any; otherwise its own name. */
  readonly aliasFor?: string;
  /** A one-line description of the tag's purpose, surfaced in editor completions/hover. */
  readonly description?: string;
  /** Header-metadata behavior for a custom inline tag, when configured. */
  readonly metadata?: CssDocInlineMetadataOptions;
  /** Explicit value contract for a custom block tag, when configured. */
  readonly customBlock?: CssDocCustomBlockContract;

  /**
   * Normalize and validate a tag definition.
   *
   * @param options - The tag name and metadata.
   * @throws If the trimmed name is not a valid tag name.
   */
  constructor(options: CssDocTagDefinitionOptions) {
    const raw = options.tagName.trim();
    if (!TAG_NAME.test(raw)) {
      throw new Error(`Invalid CSS-doc tag name: ${JSON.stringify(options.tagName)}`);
    }
    this.tagNameWithoutAt = raw.replace(LEADING_AT, "");
    this.tagName = `${AT_CHAR}${this.tagNameWithoutAt}`;
    this.syntaxKind = options.syntaxKind;
    this.allowMultiple = options.allowMultiple ?? false;
    this.recordKind = options.recordKind;
    this.aliasFor = options.aliasFor;
    this.description = options.description;
    if (options.metadata !== undefined) this.metadata = validateTagMetadata(options, this.tagName);
    if (options.customBlock !== undefined) {
      if (
        options.syntaxKind !== "block" ||
        options.aliasFor !== undefined ||
        CSSDOC_TAG_NAMES.some((name) => name === this.tagNameWithoutAt)
      ) {
        throw new Error("Custom block contracts must be declared on canonical block tags.");
      }
      this.customBlock = copyCustomBlockContract(options.customBlock);
    }
  }

  /** The tag this definition resolves to when handled — its alias target, or itself. */
  get canonicalName(): string {
    return this.aliasFor ?? this.tagNameWithoutAt;
  }
}

/** Validates and copies inline tag metadata. */
function validateTagMetadata(
  options: CssDocTagDefinitionOptions,
  tagName: string,
): CssDocInlineMetadataOptions {
  const metadata = options.metadata!;
  if (options.syntaxKind !== "inline") {
    throw new Error(`Metadata is only valid for inline tag ${JSON.stringify(tagName)}.`);
  }
  if (metadata.parents.length === 0) {
    throw new Error(`Metadata for ${JSON.stringify(tagName)} must list at least one parent.`);
  }
  if (new Set(metadata.parents).size !== metadata.parents.length) {
    throw new Error(`Metadata for ${JSON.stringify(tagName)} contains duplicate parents.`);
  }
  if (metadata.parents.some((parent) => !TAG_NAME.test(parent))) {
    throw new Error(`Metadata for ${JSON.stringify(tagName)} contains an invalid parent.`);
  }
  if (!["none", "optional", "required"].includes(metadata.argument)) {
    throw new Error(`Metadata for ${JSON.stringify(tagName)} has an invalid argument rule.`);
  }
  return { parents: [...metadata.parents], argument: metadata.argument };
}

/** Constructs a built-in tag definition from its metadata. */
function def(options: CssDocTagDefinitionOptions): CssDocTagDefinition {
  return new CssDocTagDefinition(options);
}

/**
 * How a `/* … *\/` comment on a member's rule combines with the member's authored tag prose:
 * `append` (tag then comment, the default), `prepend` (comment then tag), `replace` (comment wins when
 * present), or `ignore` (comments are never used as descriptions).
 */
export type InlineCommentMode = "append" | "prepend" | "replace" | "ignore";

/** How authored prose is interpreted. */
export type ProseMode = "plain" | "markdown" | "auto";

/** Global and scoped prose-mode overrides. Null clears an inherited setting. */
export interface ProseSettings {
  /** The default prose mode. */
  mode?: ProseMode | null;
  /** Per-tag modes, keyed by tag name with or without `@`. */
  tags?: Readonly<Record<string, ProseMode | null>> | null;
  /** Per-kind modes for `@remarks`. */
  remarkKinds?: Readonly<Record<string, ProseMode | null>> | null;
}

/** Visibility applied to authored remarks before output projection. */
export type RemarkVisibility = "public" | "private";

/** Enabled state and visibility for one remark kind. */
export interface RemarkKindSettings {
  /** Whether this kind is accepted; null restores its default state. */
  enabled?: boolean | null;
  /** Visibility for this kind; null restores its default visibility. */
  visibility?: RemarkVisibility | null;
}

/** Configurable remark-kind policies. Null clears inherited kind definitions. */
export interface RemarksSettings {
  /** Built-in or custom kinds, keyed by their case-sensitive identifier. */
  kinds?: Readonly<Record<string, RemarkKindSettings | null>> | null;
}

/** Merge policies for documentation inheritance. */
export type InheritancePolicy = "fill" | "append" | "prepend" | "local-if-present" | "local-only";

/** Record-level documentation inheritance policies. */
export interface DocumentationInheritanceSettings {
  /** Per-field policies, keyed by model field name. */
  fields?: Readonly<Record<string, InheritancePolicy | null>>;
  /** Per-remark-kind repeat policies. */
  remarkKinds?: Readonly<Record<string, Exclude<InheritancePolicy, "fill"> | null>>;
}

/** Built-in remark kinds accepted without explicit configuration. */
const BUILT_IN_REMARK_KINDS = new Set([
  "usage",
  "compat",
  "a11y",
  "see",
  "todo",
  "deprecation",
  "alias",
]);

/** Throws when a remark-kind policy is malformed. */
function collectRemarkKindSettings(
  kinds: RemarksSettings["kinds"],
): Array<[string, RemarkKindSettings | null]> {
  const entries = Object.entries(kinds ?? {});
  for (const [kind, settings] of entries) {
    if (!KIND.test(kind)) throw new Error(`Invalid remark kind: ${JSON.stringify(kind)}`);
    if (settings !== null) validateRemarkKindSettings(kind, settings);
  }
  return entries;
}

/** Validates one remark kind's enabled and visibility settings. */
function validateRemarkKindSettings(kind: string, settings: RemarkKindSettings): void {
  if (
    settings.enabled !== undefined &&
    settings.enabled !== null &&
    typeof settings.enabled !== "boolean"
  ) {
    throw new Error(`Invalid enabled state for remark kind ${JSON.stringify(kind)}`);
  }
  if (
    settings.visibility !== undefined &&
    settings.visibility !== null &&
    settings.visibility !== "public" &&
    settings.visibility !== "private"
  ) {
    throw new Error(`Invalid visibility for remark kind ${JSON.stringify(kind)}`);
  }
}

/** Applies one remark kind's overrides, removing fields cleared by null. */
function mergeRemarkKindSettings(
  current: RemarkKindSettings,
  next: RemarkKindSettings,
): RemarkKindSettings {
  const merged = { ...current };
  if (next.enabled === null) delete merged.enabled;
  else if (next.enabled !== undefined) merged.enabled = next.enabled;
  if (next.visibility === null) delete merged.visibility;
  else if (next.visibility !== undefined) merged.visibility = next.visibility;
  return merged;
}

/** Throws when a prose-mode value is outside the supported union. */
function validProseMode(mode: ProseMode | null | undefined): void {
  if (
    mode !== null &&
    mode !== undefined &&
    mode !== "plain" &&
    mode !== "markdown" &&
    mode !== "auto"
  ) {
    throw new Error(`Invalid prose mode: ${JSON.stringify(mode)}`);
  }
}

/** Applies prose-mode overrides, deleting inherited entries for null values. */
function applyProseModes(
  target: Map<string, ProseMode>,
  entries: Iterable<[string, ProseMode | null]>,
): void {
  for (const [key, mode] of entries) {
    if (mode === null) target.delete(key);
    else target.set(key, mode);
  }
}

/** Validates configured tag prose modes and resolves aliases to canonical names. */
function collectTagProseModes(
  tags: ProseSettings["tags"],
  findDefinition: (name: string) => CssDocTagDefinition | undefined,
): Array<[string, ProseMode | null]> {
  const modes: Array<[string, ProseMode | null]> = [];
  for (const [name, mode] of Object.entries(tags ?? {})) {
    validProseMode(mode);
    const definition = findDefinition(name);
    if (!definition || definition.syntaxKind === "inline") {
      throw new Error(`Unknown prose block tag: ${JSON.stringify(name)}`);
    }
    modes.push([definition.canonicalName, mode]);
  }
  return modes;
}

/** Validates and returns prose-mode overrides keyed by remark kind. */
function collectRemarkProseModes(
  remarkKinds: ProseSettings["remarkKinds"],
): Array<[string, ProseMode | null]> {
  const modes = Object.entries(remarkKinds ?? {});
  for (const [kind, mode] of modes) {
    validProseMode(mode);
    if (!KIND.test(kind)) throw new Error(`Invalid remark kind: ${JSON.stringify(kind)}`);
  }
  return modes;
}

/**
 * A parse configuration: the set of tag definitions plus which are supported. Construct one to get the
 * full standard vocabulary, then add custom tags or disable standard ones.
 *
 * @example
 * ```ts
 * import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
 *
 * const config = new CssDocConfiguration();
 * config.addTagDefinition(new CssDocTagDefinition({ tagName: "@fixture-token", syntaxKind: "block" }), true);
 * const model = parseCssDocs(css, { configuration: config });
 * ```
 */
export class CssDocConfiguration {
  private readonly registeredTags: CssDocTagDefinition[] = [];
  private readonly tagsByName = new Map<string, CssDocTagDefinition>();
  private readonly defaultSupportedTags = new Set<CssDocTagDefinition>();
  private readonly supportedTags = new Set<CssDocTagDefinition>();
  private readonly releaseStages = new Set<string>(DEFAULT_RELEASE_STAGES);
  private configuredModifierConvention: ModifierConvention = DEFAULT_MODIFIER_CONVENTION;
  private configuredInlineComments: InlineCommentMode = "append";
  private configuredGlobalPrecedence: "base" | "global" = "base";
  private configuredProseMode?: ProseMode;
  private readonly proseTagModes = new Map<string, ProseMode>();
  private readonly proseRemarkModes = new Map<string, ProseMode>();
  private readonly remarkKindSettings = new Map<string, RemarkKindSettings>();
  private readonly inheritanceFields = new Map<string, InheritancePolicy>();
  private readonly inheritanceRemarkKinds = new Map<string, Exclude<InheritancePolicy, "fill">>();

  /** Create an independent standard vocabulary with built-in stages and default parser policies. */
  constructor() {
    this.addTagDefinitions(CssDocConfiguration.standardTags(), true);
  }

  /** The resolved modifier convention this configuration parses with (defaults to BEM). */
  get modifierConvention(): ModifierConvention {
    return this.configuredModifierConvention;
  }

  /** Set the modifier convention from a preset name or a custom {@link ModifierConvention}. */
  setModifierConvention(input: ModifierConventionInput): void {
    this.configuredModifierConvention = resolveModifierConvention(input);
  }

  /** How inline `/* … *\/` comments combine with tag prose (defaults to `append`). */
  get inlineComments(): InlineCommentMode {
    return this.configuredInlineComments;
  }

  /** Set the inline-comment combine mode. */
  setInlineComments(mode: InlineCommentMode): void {
    this.configuredInlineComments = mode;
  }

  /** Add custom release-stage names. */
  addReleaseStages(stages: readonly string[]): void {
    this.updateReleaseStages(stages, true);
  }

  /** Remove release-stage names from the effective vocabulary. */
  removeReleaseStages(stages: readonly string[]): void {
    this.updateReleaseStages(stages, false);
  }

  private updateReleaseStages(stages: readonly string[], add: boolean): void {
    for (const stage of stages) {
      if (!LOWERCASE_HYPHENATED_NAME.test(stage)) {
        throw new Error(`Invalid release stage: ${JSON.stringify(stage)}`);
      }
      if (add) this.releaseStages.add(stage);
      else this.releaseStages.delete(stage);
    }
  }

  /** The active release-stage names, in stable insertion order. */
  get releaseStageNames(): readonly string[] {
    return [...this.releaseStages];
  }

  /** Check whether a release-stage name is in the effective vocabulary. */
  isReleaseStage(stage: string): boolean {
    return this.releaseStages.has(stage);
  }

  /**
   * Precedence when a base record and a `@global` record both define the same modifier name:
   * `"base"` (explicit modifiers win; default) or `"global"` (the global one wins).
   */
  get globalPrecedence(): "base" | "global" {
    return this.configuredGlobalPrecedence;
  }

  /** Set the global-modifier precedence (see {@link globalPrecedence}). */
  setGlobalPrecedence(mode: "base" | "global"): void {
    this.configuredGlobalPrecedence = mode;
  }

  /**
   * Apply prose settings over previously configured values.
   *
   * @param settings - Global and scoped overrides; null clears an override.
   * @throws If a mode, tag, or remark kind is invalid.
   */
  setProseSettings(settings: ProseSettings): void {
    validProseMode(settings.mode);
    const tags = collectTagProseModes(settings.tags, (name) => this.tryGetTagDefinition(name));
    const remarkKinds = collectRemarkProseModes(settings.remarkKinds);
    if (settings.mode !== undefined) this.configuredProseMode = settings.mode ?? undefined;
    if (settings.tags === null) this.proseTagModes.clear();
    applyProseModes(this.proseTagModes, tags);
    if (settings.remarkKinds === null) this.proseRemarkModes.clear();
    applyProseModes(this.proseRemarkModes, remarkKinds);
  }

  /** Apply remark-kind definitions and policy overrides over previously configured values. */
  setRemarksSettings(settings: RemarksSettings): void {
    const kinds = collectRemarkKindSettings(settings.kinds);
    if (settings.kinds === null) this.remarkKindSettings.clear();
    for (const [kind, next] of kinds) {
      if (next === null) {
        this.remarkKindSettings.delete(kind);
        continue;
      }
      const merged = mergeRemarkKindSettings(this.remarkKindSettings.get(kind) ?? {}, next);
      if (Object.keys(merged).length === 0) this.remarkKindSettings.delete(kind);
      else this.remarkKindSettings.set(kind, merged);
    }
  }

  /** Apply record-level documentation inheritance policies. */
  setInheritanceSettings(settings: DocumentationInheritanceSettings): void {
    for (const [field, policy] of Object.entries(settings.fields ?? {})) {
      if (policy === null) this.inheritanceFields.delete(field);
      else this.inheritanceFields.set(field, policy);
    }
    for (const [kind, policy] of Object.entries(settings.remarkKinds ?? {})) {
      if (policy === null) this.inheritanceRemarkKinds.delete(kind);
      else this.inheritanceRemarkKinds.set(kind, policy);
    }
  }

  /** Resolve the inheritance policy for a prose field or a remark kind. */
  inheritancePolicy(field: string, repeat: boolean, remarkKind?: string): InheritancePolicy {
    if (remarkKind) {
      return this.inheritanceRemarkKinds.get(remarkKind) ?? (repeat ? "append" : "fill");
    }
    return this.inheritanceFields.get(field) ?? (repeat ? "append" : "fill");
  }

  /** Whether a remark kind is built in or explicitly configured. */
  isRemarkKindKnown(kind: string): boolean {
    return (
      BUILT_IN_REMARK_KINDS.has(kind) || this.remarkKindSettings.get(kind)?.enabled !== undefined
    );
  }

  /** Whether a known remark kind is enabled. Unknown and disabled kinds return false. */
  isRemarkKindEnabled(kind: string): boolean {
    if (!this.isRemarkKindKnown(kind)) return false;
    return this.remarkKindSettings.get(kind)?.enabled ?? BUILT_IN_REMARK_KINDS.has(kind);
  }

  /** Resolve a remark kind's output visibility; unmarked `todo` remarks remain private. */
  remarkVisibilityFor(kind: string): RemarkVisibility {
    return (
      this.remarkKindSettings.get(kind)?.visibility ?? (kind === "todo" ? "private" : "public")
    );
  }

  /**
   * Resolve prose mode by remark kind, canonical tag, then global setting.
   *
   * @param tagName - A registered block tag or its alias.
   * @param remarkKind - An optional `@remarks` kind.
   * @returns The selected mode, defaulting to `markdown`.
   * @throws If the tag isn't registered as a block or record tag.
   */
  proseModeFor(tagName: string, remarkKind?: string): ProseMode {
    const definition =
      this.tryGetTagDefinition(tagName) ??
      this.registeredTags.find((candidate) => candidate.canonicalName === tagName);
    if (!definition || definition.syntaxKind === "inline") {
      throw new Error(`Unknown prose block tag: ${JSON.stringify(tagName)}`);
    }
    return (
      (definition.canonicalName === "remarks" && remarkKind
        ? this.proseRemarkModes.get(remarkKind)
        : undefined) ??
      this.proseTagModes.get(definition.canonicalName) ??
      this.configuredProseMode ??
      "markdown"
    );
  }

  /** Every registered tag definition, in registration order. */
  get tagDefinitions(): readonly CssDocTagDefinition[] {
    return this.registeredTags;
  }

  /** Only the tag definitions that are currently supported. */
  get supportedTagDefinitions(): readonly CssDocTagDefinition[] {
    return this.registeredTags.filter((d) => this.supportedTags.has(d));
  }

  /**
   * Register a tag definition. Re-registering a tag name replaces the earlier definition.
   *
   * @param definition - The tag to add.
   * @param supported - Whether it is supported (defaults to `true`).
   */
  addTagDefinition(definition: CssDocTagDefinition, supported = true): void {
    const existing = this.tagsByName.get(definition.tagNameWithoutAt);
    if (existing) {
      this.registeredTags.splice(this.registeredTags.indexOf(existing), 1);
      this.supportedTags.delete(existing);
      this.defaultSupportedTags.delete(existing);
    }
    this.registeredTags.push(definition);
    this.tagsByName.set(definition.tagNameWithoutAt, definition);
    if (supported) {
      this.supportedTags.add(definition);
      this.defaultSupportedTags.add(definition);
    }
  }

  /**
   * Register definitions in order, replacing any existing definitions with the same names.
   *
   * @param definitions - Definitions to register.
   * @param supported - Whether to enable each definition; defaults to `true`.
   */
  addTagDefinitions(definitions: readonly CssDocTagDefinition[], supported = true): void {
    for (const definition of definitions) this.addTagDefinition(definition, supported);
  }

  /**
   * Look up a tag definition, whether or not it is supported.
   *
   * @param tagName - The name with or without a leading `@`.
   * @returns The registered definition, or `undefined` if none exists.
   */
  tryGetTagDefinition(tagName: string): CssDocTagDefinition | undefined {
    return this.tagsByName.get(tagName.replace(LEADING_AT, ""));
  }

  /**
   * Resolve a registered tag through its aliases.
   *
   * @param tagName - The authored name, with or without a leading `@`.
   * @returns The canonical definition, or `undefined` for an unresolved or cyclic alias.
   */
  tryResolveTagDefinition(tagName: string): CssDocTagDefinition | undefined {
    let definition = this.tryGetTagDefinition(tagName);
    if (!definition) return undefined;
    const seen = new Set<string>();
    while (definition.aliasFor !== undefined) {
      if (seen.has(definition.tagNameWithoutAt)) return undefined;
      seen.add(definition.tagNameWithoutAt);
      const target = this.tryGetTagDefinition(definition.aliasFor);
      if (!target) return undefined;
      definition = target;
    }
    return definition;
  }

  /**
   * Test whether this exact definition is enabled.
   *
   * @param definition - The registered definition to check.
   * @returns Whether the definition is in the supported set.
   */
  isTagSupported(definition: CssDocTagDefinition): boolean {
    return this.supportedTags.has(definition);
  }

  /**
   * Enable or disable a tag definition without changing its registration.
   *
   * @param definition - The definition whose support state to change.
   * @param supported - Whether to enable the definition.
   */
  setSupportForTag(definition: CssDocTagDefinition, supported: boolean): void {
    if (supported) this.supportedTags.add(definition);
    else this.supportedTags.delete(definition);
  }

  /** Restore one tag's support state to its registered or vocabulary-level default. */
  resetSupportForTag(definition: CssDocTagDefinition): void {
    this.setSupportForTag(definition, this.defaultSupportedTags.has(definition));
  }

  /**
   * Enable or disable several definitions without changing their registration.
   *
   * @param definitions - The definitions whose support state to change.
   * @param supported - Whether to enable the definitions.
   */
  setSupportForTags(definitions: readonly CssDocTagDefinition[], supported: boolean): void {
    for (const definition of definitions) this.setSupportForTag(definition, supported);
  }

  /** Restore every registered tag's support state to its default. */
  resetSupportForTags(): void {
    for (const definition of this.registeredTags) this.resetSupportForTag(definition);
  }

  /** Enable or disable every standard tag (custom tags added later remain supported). */
  setNoStandardTags(disabled = true): void {
    for (const name of CssDocConfiguration.standardTagNames) {
      const definition = this.tagsByName.get(name)!;
      this.setSupportForTag(definition, !disabled);
      if (disabled) this.defaultSupportedTags.delete(definition);
      else this.defaultSupportedTags.add(definition);
    }
  }

  /** The names (without `@`) of every standard tag — the canonical vocabulary from `@cssdoc/spec`. */
  static readonly standardTagNames: readonly string[] = CSSDOC_TAG_NAMES;

  /** A fresh set of the standard tag definitions (new instances on each call), built from the spec. */
  static standardTags(): CssDocTagDefinition[] {
    return CSSDOC_TAGS.map((tag) =>
      def({
        tagName: tag.name,
        syntaxKind: tag.kind,
        ...(tag.recordKind ? { recordKind: tag.recordKind } : {}),
        ...(tag.aliasFor ? { aliasFor: tag.aliasFor } : {}),
        ...(tag.allowMultiple ? { allowMultiple: true } : {}),
        ...(tag.description ? { description: tag.description } : {}),
      }),
    );
  }
}
