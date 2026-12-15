/**
 * The editor-agnostic language service: given document text and a position, it answers completion,
 * hover, definition, diagnostics, and code-action requests over the documented CSS surface, using
 * `@cssdoc/providers` and a prebuilt `@cssdoc/index`. It uses plain LSP-shaped types (no
 * `vscode-languageserver` import), so it is fully unit-testable; `server.ts` wires it to a connection.
 *
 * @module
 */
import { isAbsolute, relative, sep } from "node:path";

import { CssDocConfiguration, type CssInterpolationRange, type ExampleFilter } from "@cssdoc/core";
import {
  type CssDialect,
  type CssParse,
  dialectForFilename,
  resolveParser,
} from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCss,
  projectCssWithInterpolations,
  projectionDialect,
  projectionParser,
  projectionParserKey,
} from "@cssdoc/embedded";
import { type CssDocIndex, type CssValueSites, createIndex, cssValueSites } from "@cssdoc/index";
import {
  DEFAULT_RULE_SEVERITIES,
  type HoverDetail,
  type HoverPresentation,
  type HoverReferenceContext,
  type HoverSectionOrder,
  type HoverSections,
  type NamingRules,
  type RuleSeverities,
  completeClasses,
  completeCustomProperties,
  hoverForClass,
  hoverForCustomProperty,
  resolveNaming,
} from "@cssdoc/providers";
import type { NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { directiveTagCompletions, docTagCompletions } from "./service/completions.ts";
import { authoringDefinition, classDefinition, propertyDefinition } from "./service/definition.ts";
import { cssDiagnostics, severitiesForPath } from "./service/diagnostics.ts";
import {
  CSS_LANGUAGES,
  embeddedAuthoring,
  hostForLanguageId,
  stylesheetDialect,
} from "./service/embedded-authoring.ts";
import { EmbeddedIndexCache, safeCreateIndex } from "./service/embedded-index.ts";
import { attributeFamilyHover, refHoverAt, unmaskContent } from "./service/hover.ts";
import { propertyInlayHints } from "./service/inlay.ts";
import { offsetAt, positionMapper } from "./service/position.ts";
import {
  propertyAt,
  cssClassTokenAt,
  resolveCssClass,
  siblingComponentClass,
} from "./service/selectors.ts";
import {
  semanticDirectiveTokens,
  semanticDocCommentTokens,
  type LspSemanticToken,
} from "./service/semantic.ts";
import type {
  ConfigScope,
  LspPosition,
  LspCompletion,
  LspHover,
  LspLocation,
  LspDiagnostic,
  LspCodeAction,
  LspInlayHint,
  LspRange,
} from "./service/types.ts";
import {
  classAttrAt,
  usageDiagnostics,
  usageSiteAt,
  usageTokenAt,
  type UsageToken,
} from "./service/usage.ts";

export type {
  ConfigScope,
  LspPosition,
  LspRange,
  LspCompletion,
  LspHover,
  LspLocation,
  LspDiagnostic,
  LspCodeAction,
} from "./service/types.ts";

/** Checks whether a path resolves within a workspace root. */
const containsPath = (root: string, path: string): boolean => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures a partially typed custom property inside var(). */
const COMPLETION_VAR = /var\(\s*(?<name>--[\w-]*)$/u as NamedRegExp<
  LocalCaptureNames["service.COMPLETION_VAR"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Editor service over shared providers. Pair openDocument/closeDocument to release live caches. */
export class CssDocLanguageService {
  private scopes: ConfigScope[];
  private readonly embeddedIndexes = new EmbeddedIndexCache(safeCreateIndex);
  private readonly documentIndexes = new Map<
    string,
    | {
        key: string;
        configuration: CssDocConfiguration | undefined;
        index: CssDocIndex;
        valueSites: CssValueSites;
      }
    | undefined
  >();
  private readonly outsideWorkspace: ConfigScope = {
    dir: "",
    perFileOnly: true,
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  /** How much a component hover card shows (`cssdoc.hover.detail`). */
  private hoverDetail: HoverDetail = "full";
  /** Per-section visibility for the `custom` hover detail (`cssdoc.hover.sections`). */
  private hoverSections: HoverSections = {};
  /** Section render order for the component hover card (`cssdoc.hover.sectionOrder`). */
  private hoverSectionOrder: HoverSectionOrder | undefined;
  private hoverPresentation: HoverPresentation = "vscode";
  /** Initialize the current index and severity policy; project scope discovery belongs to the host. */
  constructor(index: CssDocIndex, severities: RuleSeverities = DEFAULT_RULE_SEVERITIES) {
    this.scopes = [{ dir: "", index, severities, naming: {}, ruleOptions: undefined }];
  }

  /** Enables document-index reuse while a document is open. */
  openDocument(path: string): void {
    this.documentIndexes.set(path, undefined);
    this.embeddedIndexes.open(path);
  }

  /** Releases a closed document's index. */
  closeDocument(path: string): void {
    this.documentIndexes.delete(path);
    this.embeddedIndexes.close(path);
  }

  /** Reuses an open document's index only for the same source, dialect, and configuration. */
  private documentIndex(
    text: string,
    path: string | undefined,
    dialect: CssDialect,
    configuration: CssDocConfiguration | undefined,
    parse: CssParse,
    cacheKey: string,
    interpolations?: readonly CssInterpolationRange[],
  ): { index: CssDocIndex; valueSites: CssValueSites } {
    const cached = path === undefined ? undefined : this.documentIndexes.get(path);
    const key = JSON.stringify([text, dialect, cacheKey, interpolations]);
    if (cached?.key === key && cached.configuration === configuration) {
      return cached;
    }
    let root: ReturnType<CssParse> | undefined;
    const parseOnce: CssParse = (input) =>
      input === text ? (root ??= parse(input)) : parse(input);
    const index = createIndex(text, { configuration, parse: parseOnce, interpolations });
    const valueSites = cssValueSites(text, { parse: parseOnce, interpolations });
    if (path !== undefined && this.documentIndexes.has(path)) {
      this.documentIndexes.set(path, { key, configuration, index, valueSites });
    }
    return { index, valueSites };
  }

  /** Set the component-hover detail level (`compact` | `full` | `custom`), section map, and order. */
  setHoverDetail(
    detail: HoverDetail,
    sections: HoverSections = {},
    sectionOrder?: HoverSectionOrder,
  ): void {
    this.hoverDetail = detail;
    this.hoverSections = sections;
    this.hoverSectionOrder = sectionOrder;
  }

  /** Select the presentation used for hovers. */
  setHoverPresentation(presentation: HoverPresentation): void {
    this.hoverPresentation = presentation;
  }

  /** Replace the component index (single-scope path; e.g. after the CSS files change). */
  setIndex(index: CssDocIndex): void {
    this.scopes = [{ ...this.scopes[0], index }];
  }

  /** Set the per-rule severities (single-scope path). */
  setRuleSeverities(severities: RuleSeverities): void {
    this.scopes[0] = { ...this.scopes[0], severities };
  }

  /** Set the name-case conventions (single-scope path). */
  setNaming(naming: NamingRules): void {
    this.scopes[0] = { ...this.scopes[0], naming: resolveNaming(naming) };
  }

  /** Replace all config scopes (multi-config path; one per governing `cssdoc.json`). */
  setScopes(scopes: ConfigScope[]): void {
    if (scopes.length > 0) this.scopes = scopes;
  }

  private workspaceScopes(path?: string): ConfigScope[] {
    if (!path) return this.scopes;
    const roots = this.scopes
      .map((scope) => scope.workspaceRoot)
      .filter(
        (root): root is string => root !== undefined && root !== "" && containsPath(root, path),
      )
      .toSorted((a, b) => b.length - a.length);
    const scopes =
      roots.length > 0
        ? this.scopes.filter((scope) => !scope.workspaceRoot || scope.workspaceRoot === roots[0])
        : this.scopes.filter((scope) => !scope.workspaceRoot);
    const governing = scopes
      .filter((scope) => scope.dir !== "" && containsPath(scope.dir, path))
      .toSorted((a, b) => b.dir.length - a.dir.length)
      .at(0);
    if (governing !== undefined) return [governing];
    const shared = scopes.filter((scope) => !scope.dir);
    return shared.length > 0 ? shared : [this.outsideWorkspace];
  }

  /** The scope governing `path` — the deepest `cssdoc.json` dir containing it, else the default. */
  private scopeForPath(path?: string): ConfigScope {
    let best: ConfigScope | undefined;
    const scopes = this.workspaceScopes(path);
    if (path) {
      for (const s of scopes) {
        if (s.dir && containsPath(s.dir, path) && (!best || s.dir.length > best.dir.length)) {
          best = s;
        }
      }
    }
    return best ?? scopes.find((s) => !s.dir) ?? scopes[0];
  }

  /**
   * The scopes to resolve `text` against: the workspace scopes, plus — for a host document — an in-file
   * scope built from its own embedded CSS. So a component defined in a document's `<style>` block (or a
   * Vue SFC) is available to that same document's markup for hover, completion, definition, and usage
   * checks, not just components from the workspace's `.css` files.
   */
  private scopesFor(text: string, path?: string, languageId?: string): ConfigScope[] {
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const scopes = this.workspaceScopes(path);
    if (!host) return scopes;
    const govern = this.scopeForPath(path);
    return [
      ...scopes,
      {
        ...govern,
        index: this.embeddedIndexes.index(text, path, host, govern.configuration),
      },
    ];
  }

  /** The scope whose index defines one of `tokens` as a component (which owns the referenced class). */
  private scopeForBase(
    tokens: string[],
    scopes: ConfigScope[] = this.scopes,
  ): ConfigScope | undefined {
    return scopes.find((s) => tokens.some((t) => s.index.componentForClass(t)));
  }

  /**
   * Completions at a position: cssdoc `@tags` inside a doc comment (while authoring a stylesheet),
   * `var(--…)` custom properties, or classes/modifiers in a `class`/`className` attribute.
   */
  completions(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
  ): LspCompletion[] {
    const offset = offsetAt(text, position);
    const before = text.slice(0, offset);
    const directiveTags = directiveTagCompletions(
      text,
      offset,
      path,
      languageId,
      () => this.scopeForPath(path).configuration ?? new CssDocConfiguration(),
    );
    if (directiveTags !== undefined) return directiveTags;
    const tags = docTagCompletions(
      text,
      offset,
      path,
      languageId,
      () => this.scopeForPath(path).configuration ?? new CssDocConfiguration(),
    );
    if (tags !== undefined) return tags;

    const isCustomProperty = COMPLETION_VAR.exec(before) !== null;
    // Class completion — in a `class`/`className` attribute, or a usage helper (`clsx(…)`, Vue
    // `:class`, Svelte `class:name`). Offer the component's modifiers when a base is already present,
    // else the components.
    const tokens = classAttrAt(text, offset)?.tokens ?? usageSiteAt(text, offset);
    if (!isCustomProperty && !tokens) return [];
    const scopes = this.scopesFor(text, path, languageId);
    if (isCustomProperty) return this.customPropertyCompletions(scopes, path);
    return tokens ? this.classCompletions(tokens, scopes, path) : [];
  }

  private classCompletions(
    tokens: string[],
    scopes: ConfigScope[],
    path: string | undefined,
  ): LspCompletion[] {
    const governing = this.scopeForPath(path);
    const scope =
      this.scopeForBase(tokens, scopes) ??
      (tokens.some((token) => governing.siblingIndex?.componentForClass(token))
        ? governing
        : undefined) ??
      governing;
    const index = scope.siblingIndex ?? scope.index;
    const base = tokens.find((token) => index.componentForClass(token));
    const references = this.completionReferences(scope, scopes);
    return completeClasses(base, index, references).map((completion) => toCompletion(completion));
  }

  private customPropertyCompletions(scopes: ConfigScope[], path?: string): LspCompletion[] {
    const seen = new Set<string>();
    const governing = this.scopeForPath(path);
    const indexes = [
      ...scopes.map((scope) => ({ scope, index: scope.index })),
      ...(governing.siblingIndex ? [{ scope: governing, index: governing.siblingIndex }] : []),
    ];
    return indexes
      .flatMap(({ scope, index }) =>
        completeCustomProperties(index, this.completionReferences(scope, scopes)),
      )
      .filter((completion) => {
        if (seen.has(completion.label)) return false;
        seen.add(completion.label);
        return true;
      })
      .map((completion) => toCompletion(completion));
  }

  private completionReferences(scope: ConfigScope, scopes: ConfigScope[]): HoverReferenceContext {
    const projectEntries = new Set(scopes.flatMap((item) => item.index.entries));
    const references = this.authorHoverReferences(scope);
    return {
      ...references,
      viewForEntry: (entry) => (projectEntries.has(entry) ? "author" : "public"),
      lookupFor: (context) => {
        if (!projectEntries.has(context.entry)) {
          return { workspace: { complete: false, sources: [] } };
        }
        return (
          references.lookupFor?.(context) ?? {
            workspace: { complete: true, sources: [{ index: scope.index }] },
          }
        );
      },
    };
  }

  /**
   * Hover at a position. Resolves to a documentation card in three places: while authoring a stylesheet
   * (a selector/property in a `.css` file), while authoring embedded CSS (inside a `<style>` block, a
   * `css` template, or a Markdown CSS code fence — resolved against the projected CSS, which shares the
   * source's offsets), and over a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte
   * `class:name`).
   */
  hover(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const offset = offsetAt(text, position);
    const refHover = refHoverAt(
      text,
      offset,
      this.scopeForPath(path).configuration,
      this.hoverPresentation,
    );
    if (refHover) return refHover;

    // The governing scope supplies two indexes: `project` (the value graph for `var()` resolution and
    // this scope's own components) and `siblings` (that plus any declared providers' components, for
    // cross-component resolution).
    const governing = this.scopeForPath(path);
    const project = governing.index;
    const siblings = governing.siblingIndex ?? governing.index;

    // Authoring a stylesheet directly.
    if (languageId && CSS_LANGUAGES.has(languageId)) {
      return this.authoringHover(
        text,
        offset,
        path,
        resolveParser(stylesheetDialect(path, languageId)),
        text,
        project,
        siblings,
        exampleFilter,
      );
    }
    // Authoring embedded CSS in a host document — run the same resolution over the projected CSS,
    // passing the original text so masked `${…}` interpolations are restored in the card.
    const embedded = embeddedAuthoring(text, path, languageId);
    if (embedded) {
      const h = this.authoringHover(
        embedded.text,
        offset,
        path,
        embedded.parse,
        text,
        project,
        siblings,
        exampleFilter,
      );
      if (h) return h;
    }

    return this.usageHover(text, offset, path, governing, exampleFilter);
  }

  private usageHover(
    text: string,
    offset: number,
    path: string | undefined,
    governing: ConfigScope,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const scopes = this.scopesFor(text, path);
    const prop = propertyAt(text, offset);
    if (prop) {
      const propertyHover = this.customPropertyUsageHover(prop.name, scopes);
      if (propertyHover) return propertyHover;
    }
    const classScopes = governing.siblingIndex
      ? [...scopes, { ...governing, index: governing.siblingIndex }]
      : scopes;
    const token = usageTokenAt(text, offset, classScopes);
    return token ? this.classUsageHover(token, classScopes, governing, exampleFilter) : undefined;
  }

  private customPropertyUsageHover(
    propertyName: string,
    scopes: ConfigScope[],
  ): LspHover | undefined {
    for (const scope of scopes) {
      const hover = hoverForCustomProperty(
        propertyName,
        scope.index,
        scope.index,
        this.authorHoverReferences(scope),
      );
      if (hover) return { contents: hover.contents };
    }
    return undefined;
  }

  private classUsageHover(
    token: UsageToken,
    scopes: ConfigScope[],
    governing: ConfigScope,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const base = token.base ?? token.token;
    const scope = this.scopeForBase([base], scopes) ?? governing;
    const providerOnly =
      scope.index === governing.siblingIndex && !governing.index.componentForClass(base);
    const hover = hoverForClass(
      base,
      token.token,
      scope.index,
      this.hoverDetail,
      this.hoverSections,
      this.hoverSectionOrder,
      exampleFilter,
      this.hoverPresentation,
      providerOnly ? undefined : this.authorHoverReferences(scope),
    );
    return hover ? { contents: hover.contents } : undefined;
  }

  private authorHoverReferences(scope: ConfigScope): HoverReferenceContext {
    return scope.hoverReferences?.() ?? { baseHref: "/", extension: ".md", view: "author" };
  }

  /**
   * An authoring hover over CSS `text`: the custom property or selector under `offset`, resolved against
   * a fresh index of that CSS (the file's own model, so unsaved edits are reflected). `project` is the
   * governing scope index — it supplies the value graph for `var()` resolution and the sibling
   * components a reference may point at (both live in other sheets the per-file index can't see).
   */
  private authoringHover(
    text: string,
    offset: number,
    path?: string,
    parse?: CssParse,
    source: string = text,
    project?: CssDocIndex,
    siblings?: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    let index: CssDocIndex;
    try {
      const scope = this.scopeForPath(path);
      index = createIndex(text, {
        configuration: scope.configuration,
        modifierConvention:
          scope.configuration?.modifierConvention ?? scope.index.matcher.convention,
        parse: parse ?? resolveParser(dialectForFilename(path)),
      });
    } catch {
      return undefined;
    }
    // Restore any `${…}` the projection masked (a no-op for a real stylesheet, where source === text).
    const card = (contents: string): LspHover => ({
      contents: unmaskContent(contents, text, source),
    });
    const clsCard = (base: string, token: string, idx: CssDocIndex): LspHover | undefined => {
      const h = hoverForClass(
        base,
        token,
        idx,
        this.hoverDetail,
        this.hoverSections,
        this.hoverSectionOrder,
        exampleFilter,
        this.hoverPresentation,
        this.authorHoverReferences(this.scopeForPath(path)),
      );
      return h ? card(h.contents) : undefined;
    };

    // A custom property (`var(--…)` or a `--x:` declaration): the card resolves the value chain against
    // the project index, so `var(--a)` → `--a: var(--b)` → … reads through to a literal.
    const prop = propertyAt(text, offset);
    if (prop) {
      const h = hoverForCustomProperty(
        prop.name,
        index,
        project ?? index,
        this.authorHoverReferences(this.scopeForPath(path)),
      );
      if (h) return card(h.contents);
    }

    const family = attributeFamilyHover(text, offset, index, clsCard);
    if (family) return family;
    const cls = cssClassTokenAt(text, offset);
    if (!cls) return undefined;
    const resolved = resolveCssClass(cls, index);
    if (resolved) return clsCard(resolved.base, resolved.token, index);
    return this.externalClassHover(cls, index, siblings, project, exampleFilter, () =>
      this.authorHoverReferences(this.scopeForPath(path)),
    );
  }

  private externalClassHover(
    cls: string,
    index: CssDocIndex,
    siblings?: CssDocIndex,
    project?: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
    references?: () => HoverReferenceContext,
  ): LspHover | undefined {
    const external = siblings && resolveCssClass(cls, siblings);
    if (external) {
      const hover = this.classHover(
        external.base,
        external.token,
        siblings,
        exampleFilter,
        project?.componentForClass(external.base) ? references?.() : undefined,
      );
      if (hover) return hover;
    }
    const sibling = project && siblingComponentClass(cls, index, project);
    if (sibling) {
      const hover = this.classHover(sibling, sibling, project, exampleFilter, references?.());
      if (hover) return hover;
    }
    return undefined;
  }

  private classHover(
    base: string,
    token: string,
    index: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
    references?: HoverReferenceContext,
  ): LspHover | undefined {
    const hover = hoverForClass(
      base,
      token,
      index,
      this.hoverDetail,
      this.hoverSections,
      this.hoverSectionOrder,
      exampleFilter,
      this.hoverPresentation,
      references,
    );
    return hover ? { contents: hover.contents } : undefined;
  }

  /**
   * Definition at a position — the CSS rule for the thing under the cursor. Mirrors {@link hover}: it
   * jumps from a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte `class:name`) to the
   * rule, and from a selector/property authored in a stylesheet or embedded CSS to its own rule.
   */
  definition(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
  ): LspLocation | undefined {
    const offset = offsetAt(text, position);

    if (languageId && CSS_LANGUAGES.has(languageId)) {
      return authoringDefinition(
        text,
        offset,
        path,
        resolveParser(stylesheetDialect(path, languageId)),
        (file) => this.scopeForPath(file),
      );
    }
    const embedded = embeddedAuthoring(text, path, languageId);
    if (embedded) {
      const d = authoringDefinition(embedded.text, offset, path, embedded.parse, (file) =>
        this.scopeForPath(file),
      );
      if (d) return d;
    }

    const scopes = this.scopesFor(text, path);
    const prop = propertyAt(text, offset);
    if (prop) return propertyDefinition(prop.name, scopes);
    const token = usageTokenAt(text, offset, scopes);
    if (token) {
      return classDefinition(
        token,
        this.scopeForBase([token.base ?? token.token], scopes) ?? this.scopeForPath(path),
      );
    }
    return undefined;
  }

  /**
   * Diagnostics for a document. For CSS the stylesheet is linted in place (doc-comment hygiene plus the
   * registered-property value checks); for other languages, class-attribute usage is checked against
   * the configured index.
   */
  diagnostics(text: string, languageId?: string, path?: string): LspDiagnostic[] {
    if (languageId && CSS_LANGUAGES.has(languageId)) {
      // Direct stylesheet: pick the parser from the extension (`.scss`/`.less` → dialect parser).
      return cssDiagnostics(
        text,
        path,
        stylesheetDialect(path, languageId),
        text,
        (file) => this.scopeForPath(file),
        (...args) => this.documentIndex(...args),
      );
    }
    const out: LspDiagnostic[] = [];
    // Host documents (`.vue`/`.ts`/`.md` …) carry embedded CSS: lint the doc comments in place by
    // projecting to CSS first. The projection shares the source's offsets, so ranges land correctly.
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    if (host) {
      const dialect = projectionDialect(text, { host });
      const projection = projectCssWithInterpolations(text, { host });
      // Pass the original text as `source` so masked interpolations are restored in messages.
      out.push(
        ...cssDiagnostics(
          projection.css,
          path,
          dialect,
          text,
          (file) => this.scopeForPath(file),
          (...args) => this.documentIndex(...args),
          () => projectionParser(text, { host }),
          projectionParserKey(text, { host }),
          projection.interpolations,
        ),
      );
    }
    // Consumer usage: check against every scope's index — the workspace scopes plus the document's own
    // embedded components (see `scopesFor`) — deduping identical diagnostics from any overlap. Use
    // `siblingIndex` (providers merged in) so a `@global` modifier documented on a provider's record
    // (e.g. a spacing utility) resolves against a component from this scope's own files.
    const seen = new Set<string>();
    for (const scope of this.scopesFor(text, path, languageId)) {
      out.push(...usageDiagnostics(text, scope, seen, severitiesForPath(scope, path)));
    }
    return out;
  }

  /** Quick fixes for the given diagnostics (replace a deprecated modifier with its canonical). */
  codeActions(diagnostics: LspDiagnostic[], path?: string): LspCodeAction[] {
    const { matcher } = this.scopeForPath(path).index;
    const actions: LspCodeAction[] = [];
    for (const d of diagnostics) {
      if (d.data?.replace) {
        actions.push({
          title: `Replace with ${matcher.selectorFor(d.data.replace)}`,
          edit: { range: d.range, newText: d.data.replace },
        });
      }
    }
    return actions;
  }

  /**
   * Semantic tokens for syntax highlighting in doc comments (`@component`, `@modifier`, `@deprecated`, etc).
   * Returns encoded tokens in LSP format: each token is [line, startChar, length, tokenType, modifiers].
   */
  semanticTokens(text: string, path?: string, languageId?: string): LspSemanticToken[] {
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const projected = host ? projectCss(text, { host }) : text;
    const { configuration } = this.scopeForPath(path);
    const position = positionMapper(text);
    return [
      ...semanticDirectiveTokens(text, projected, position),
      ...semanticDocCommentTokens(position, projected, configuration),
    ];
  }
  /**
   * Inlay hints for custom property metadata inline in CSS rules.
   * Shows property syntax, default values, and other metadata.
   */
  inlayHints(text: string, path?: string, range?: LspRange, languageId?: string): LspInlayHint[] {
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const projected = host ? projectCss(text, { host }) : text;
    const dialect = host
      ? projectionDialect(text, { host })
      : languageId === "scss" || languageId === "sass" || languageId === "less"
        ? languageId
        : stylesheetDialect(path, languageId);
    return propertyInlayHints(
      text,
      projected,
      this.indexForInlayHints(text, path, languageId),
      range,
      dialect !== "css",
    );
  }

  private indexForInlayHints(text: string, path?: string, languageId?: string): CssDocIndex {
    const scope = this.scopeForPath(path);
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const projection = host ? projectCssWithInterpolations(text, { host }) : undefined;
    return scope.perFileOnly
      ? safeCreateIndex(projection?.css ?? text, {
          file: path,
          configuration: scope.configuration,
          interpolations: projection?.interpolations,
          parse: host
            ? projectionParser(text, { host })
            : resolveParser(stylesheetDialect(path, languageId)),
        })
      : scope.index;
  }
}

/** Copies provider completion data into the LSP completion shape. */
function toCompletion(c: {
  label: string;
  detail?: string;
  documentation?: string;
  deprecated?: boolean;
  sortText?: string;
}): LspCompletion {
  return {
    label: c.label,
    detail: c.detail,
    documentation: c.documentation,
    deprecated: c.deprecated,
    sortText: c.sortText,
  };
}
