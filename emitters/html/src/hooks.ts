import type { CssDocEntry } from "@cssdoc/core";
import type { SectionKey } from "@cssdoc/index";

/** Data exposed to trusted HTML customization callbacks. */
export interface HtmlHookContext {
  /** Whether the output is a record page or the index. */
  readonly kind: "record" | "index";
  /** Record name, or `index` for the index page. */
  readonly pageName: string;
  /** Title used for the page. */
  readonly title: string;
  /** Base path used to resolve links from this page. */
  readonly baseHref: string;
  /** Extension used for generated page links. */
  readonly extension: string;
  /** Validated BCP 47 document language. */
  readonly language: string;
  /** Identifier of the selected theme. */
  readonly themeId: string;
  /** Escapes text for inclusion in HTML text and attribute values. */
  readonly escapeHtml: (value: string) => string;
  /** Checks whether a URL is allowed in authored links. */
  readonly isSafeUrl: (value: string) => boolean;
}

/** A document-shell callback receives both the body and the default complete document. */
export interface HtmlDocumentHookContext extends HtmlHookContext {
  /** Rendered body, including any index or section hook changes. */
  readonly body: string;
  /** Complete default document containing the rendered body. */
  readonly defaultHtml: string;
}

/** An index callback receives a detached public projection and the default index body. */
export interface HtmlIndexHookContext extends HtmlHookContext {
  /** Detached, deeply frozen entries selected for the index. */
  readonly entries: ReadonlyArray<DeepReadonly<CssDocEntry>>;
  /** Default index body before the index hook runs. */
  readonly body: string;
  /** Alias for the default index body. */
  readonly defaultHtml: string;
}

/** Data exposed to a named record-section callback. */
export interface HtmlSectionHookContext extends HtmlHookContext {
  /** Detached, deeply frozen record selected for the page. */
  readonly entry: DeepReadonly<CssDocEntry>;
  /** Registered built-in or custom section key. */
  readonly key: HtmlSectionHookKey;
  /** Heading used for the section. */
  readonly sectionTitle: string;
  /** Default section content, or an empty string for a custom section. */
  readonly defaultContent: string;
}

/** Identifies a built-in section or a namespaced custom section. */
export type HtmlSectionHookKey = SectionKey | `custom:${string}`;

/** A callback that replaces one built-in section or adds a custom section. */
export type HtmlSectionHook =
  | {
      /** Built-in section to replace. */
      readonly key: SectionKey;
      /** Returns replacement section content; an empty string omits the section. */
      readonly render: (context: HtmlSectionHookContext) => string;
    }
  | {
      /** Namespaced identifier for the custom section. */
      readonly key: `custom:${string}`;
      /** Nonempty heading for the custom section. */
      readonly title: string;
      /** Returns custom section content; an empty string omits the section. */
      readonly render: (context: HtmlSectionHookContext) => string;
    };

/** Programmatic extensions for the standalone HTML renderer. Callback output is trusted HTML. */
export interface HtmlRenderHooks {
  /** Replaces the complete document after the other hooks run. */
  readonly document?: (context: HtmlDocumentHookContext) => string;
  /** Replaces the index body before the document hook runs. */
  readonly index?: (context: HtmlIndexHookContext) => string;
  /** Replaces built-in sections or adds custom record sections in registration order. */
  readonly sections?: readonly HtmlSectionHook[];
}

/** Deeply readonly view of serializable model data. */
export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends ReadonlyArray<infer Item>
    ? ReadonlyArray<DeepReadonly<Item>>
    : T extends object
      ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
      : T;

/** Built-in sections that the HTML emitter can replace. */
const BUILT_IN_SECTION_KEYS = new Set<string>([
  "annotations",
  "customBlocks",
  "examples",
  "modifiers",
  "parts",
  "shadowParts",
  "pseudoElements",
  "states",
  "slots",
  "structure",
  "subcomponents",
  "cssProperties",
  "tokensConsumed",
  "functions",
  "animations",
  "layers",
  "conditions",
  "scopes",
  "remarks",
  "related",
]);

/** Maps shared section-order aliases to their canonical remark section keys. */
const SECTION_ALIASES: Readonly<Record<string, string>> = {
  usage: "remarks:usage",
  compat: "remarks:compat",
  accessibility: "remarks:a11y",
  see: "remarks:see",
};

/** Restricts custom identifiers to a stable, anchor-friendly alphabet. */
const CUSTOM_SECTION_ID = /^[A-Za-z0-9][\w.-]*$/u;

/** Validates hook configuration before parsing, rendering, or writing output. */
export function resolveHtmlRenderHooks(value?: HtmlRenderHooks): HtmlRenderHooks {
  if (value === undefined) return { sections: [] };
  const source = readHooksObject(value);
  const document = readDocumentHook(source.document);
  const index = readIndexHook(source.index);
  return {
    ...(document === undefined ? {} : { document }),
    ...(index === undefined ? {} : { index }),
    sections: readSectionHooks(source.sections),
  };
}

/** Creates an isolated, deeply frozen record snapshot for consumer callbacks. */
export function frozenEntrySnapshot(value: CssDocEntry): DeepReadonly<CssDocEntry> {
  const copy = structuredClone(value);
  freezeDeep(copy, new WeakSet<object>());
  return copy;
}

/** Creates isolated, deeply frozen record snapshots for index callbacks. */
export function frozenEntriesSnapshot(
  entries: readonly CssDocEntry[],
): ReadonlyArray<DeepReadonly<CssDocEntry>> {
  return Object.freeze(entries.map((entry) => frozenEntrySnapshot(entry)));
}

/** Identifies the customization point and page when a trusted callback fails. */
export class HtmlRenderHookError extends Error {
  /** Wraps a callback or return-value error with the hook name and page context. */
  constructor(name: string, context: HtmlHookContext, cause: unknown) {
    super(`HTML ${name} failed for ${context.kind} page "${context.pageName}".`, { cause });
    this.name = "HtmlRenderHookError";
  }
}

/** Calls a trusted callback and adds page context to callback and return-value errors. */
export function runHtmlHook<TContext extends HtmlHookContext>(
  name: string,
  context: TContext,
  callback: (context: TContext) => string,
): string {
  try {
    return validateHtmlHookOutput(callback(context), name);
  } catch (error) {
    throw new HtmlRenderHookError(name, context, error);
  }
}

/** Narrows a runtime hook object without allowing untyped array members to escape. */
function readHooksObject(value: HtmlRenderHooks): Record<string, unknown> {
  const source: unknown = value;
  if (!isRecord(source)) throw new TypeError("HTML hooks must be an object.");
  return source;
}

/** Validates and narrows an optional document callback. */
function readDocumentHook(value: unknown): HtmlRenderHooks["document"] {
  if (value === undefined || isDocumentHook(value)) return value;
  throw new TypeError("The HTML document hook must be a function.");
}

/** Validates and narrows an optional index callback. */
function readIndexHook(value: unknown): HtmlRenderHooks["index"] {
  if (value === undefined || isIndexHook(value)) return value;
  throw new TypeError("The HTML index hook must be a function.");
}

/** Validates section registrations and rejects duplicate canonical keys. */
function readSectionHooks(value: unknown): HtmlSectionHook[] {
  if (value === undefined) return [];
  if (!isUnknownArray(value)) throw new TypeError("HTML section hooks must be an array.");
  const sections: HtmlSectionHook[] = [];
  const seen = new Set<string>();
  for (const candidate of value) {
    const parsed = readSectionHook(candidate);
    if (seen.has(parsed.canonicalKey)) {
      throw new TypeError(`Duplicate HTML section hook key "${parsed.canonicalKey}".`);
    }
    seen.add(parsed.canonicalKey);
    sections.push(parsed.hook);
  }
  return sections;
}

/** Parses one runtime section-hook registration and its canonical duplicate key. */
function readSectionHook(candidate: unknown): { hook: HtmlSectionHook; canonicalKey: string } {
  if (!isRecord(candidate)) {
    throw new TypeError("Each HTML section hook must be an object.");
  }
  const keyValue = candidate.key;
  const { render } = candidate;
  if (typeof keyValue !== "string") {
    throw new TypeError("Each HTML section hook must have a string key.");
  }
  if (!isSectionRenderer(render)) {
    throw new TypeError(`The HTML section hook "${keyValue}" must have a render function.`);
  }
  if (keyValue.startsWith("custom:")) {
    return readCustomSectionHook(keyValue, candidate, render);
  }
  if ("title" in candidate) {
    throw new TypeError(`Built-in HTML section hook "${keyValue}" cannot override its title.`);
  }
  const key = normalizeBuiltInKey(keyValue);
  return { hook: { key, render }, canonicalKey: key };
}

/** Validates a custom section registration and its required title. */
function readCustomSectionHook(
  key: string,
  candidate: Record<string, unknown>,
  render: HtmlSectionHook["render"],
): { hook: HtmlSectionHook; canonicalKey: string } {
  const id = key.slice("custom:".length);
  if (!CUSTOM_SECTION_ID.test(id)) {
    throw new TypeError(
      `Invalid custom HTML section key "${key}"; use custom:<letter, digit, dot, underscore, or hyphen ID>.`,
    );
  }
  const { title } = candidate;
  if (typeof title !== "string" || !title.trim()) {
    throw new TypeError(`The custom HTML section hook "${key}" needs a nonempty title.`);
  }
  const customKey = `custom:${id}` as const;
  return {
    hook: { key: customKey, title, render },
    canonicalKey: customKey,
  };
}

/** Resolves aliases and rejects section keys the HTML renderer cannot render. */
function normalizeBuiltInKey(key: string): SectionKey {
  if (isRemarkSectionKey(key)) return key;
  const canonicalKey = SECTION_ALIASES[key] ?? key;
  if (isRemarkSectionKey(canonicalKey)) return canonicalKey;
  if (!isBuiltInSectionKey(canonicalKey)) {
    throw new TypeError(`Unsupported HTML section hook key "${key}".`);
  }
  return canonicalKey;
}

/** Narrows static built-in section keys. */
function isBuiltInSectionKey(key: string): key is Exclude<SectionKey, `remarks:${string}`> {
  return BUILT_IN_SECTION_KEYS.has(key);
}

/** Narrows dynamic remark keys without asserting a template-literal type. */
function isRemarkSectionKey(key: string): key is `remarks:${string}` {
  return key.startsWith("remarks:") && key.length > "remarks:".length;
}

/** Checks a runtime object while excluding arrays. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Narrows arrays from unknown values without leaking `any[]`. */
function isUnknownArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/** Narrows document callback values received from JavaScript consumers. */
function isDocumentHook(value: unknown): value is NonNullable<HtmlRenderHooks["document"]> {
  return typeof value === "function";
}

/** Narrows index callback values received from JavaScript consumers. */
function isIndexHook(value: unknown): value is NonNullable<HtmlRenderHooks["index"]> {
  return typeof value === "function";
}

/** Narrows section renderer values received from JavaScript consumers. */
function isSectionRenderer(value: unknown): value is HtmlSectionHook["render"] {
  return typeof value === "function";
}

/** Validates that trusted callbacks return markup rather than a success-shaped fallback. */
function validateHtmlHookOutput(output: unknown, name: string): string {
  if (typeof output !== "string") {
    throw new TypeError(`The HTML ${name} must return a string.`);
  }
  return output;
}

/** Recursively freezes a cloned model graph. */
function freezeDeep(value: unknown, seen: WeakSet<object>): void {
  if (typeof value !== "object" || value === null || seen.has(value)) return;
  seen.add(value);
  for (const item of Object.values(value)) freezeDeep(item, seen);
  Object.freeze(value);
}
