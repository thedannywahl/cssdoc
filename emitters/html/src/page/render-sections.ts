import { safeProseUrl, type CssDocEntry } from "@cssdoc/core";
import { canonicalSectionKey, type ReferenceRenderContext, type SectionKey } from "@cssdoc/index";

import { escapeHtml } from "../document.ts";
import {
  frozenEntrySnapshot,
  runHtmlHook,
  type DeepReadonly,
  type HtmlHookContext,
  type HtmlSectionHook,
} from "../hooks.ts";
import { htmlSectionTitle, sectionAnchorId, type HtmlRenderedSection } from "../sections.ts";

/** Inputs needed to compose the already-rendered record sections. */
interface RenderRecordSectionsOptions {
  readonly entry: CssDocEntry;
  readonly sections: ReadonlyMap<SectionKey, HtmlRenderedSection>;
  readonly order: readonly SectionKey[];
  readonly hooks: readonly HtmlSectionHook[];
  readonly references: ReferenceRenderContext;
  readonly language: string;
  readonly themeId: string;
}

/** Prepared section data shared by the ordered rendering helpers. */
interface SectionCompositionContext {
  readonly sections: ReadonlyMap<SectionKey, HtmlRenderedSection>;
  readonly builtInHooks: ReadonlyMap<SectionKey, HtmlSectionHook>;
  readonly snapshot: DeepReadonly<CssDocEntry> | undefined;
  readonly page: HtmlHookContext;
}

/** Applies section replacements and appends custom sections before Related. */
export function renderRecordSections(options: RenderRecordSectionsOptions): string[] {
  const snapshot = options.hooks.length > 0 ? frozenEntrySnapshot(options.entry) : undefined;
  const { builtIn, custom } = partitionSectionHooks(options.hooks);
  const context: SectionCompositionContext = {
    sections: options.sections,
    builtInHooks: builtIn,
    snapshot,
    page: createBaseContext(options),
  };
  return composeSections(options, custom, context);
}

/** Separates replacement hooks from custom sections while retaining registration order. */
function partitionSectionHooks(hooks: readonly HtmlSectionHook[]): {
  builtIn: ReadonlyMap<SectionKey, HtmlSectionHook>;
  custom: readonly HtmlSectionHook[];
} {
  const builtIn = new Map<SectionKey, HtmlSectionHook>();
  const custom: HtmlSectionHook[] = [];
  for (const hook of hooks) {
    if ("title" in hook) custom.push(hook);
    else builtIn.set(hook.key, hook);
  }
  return { builtIn, custom };
}

/** Composes ordered built-in sections and positions custom sections before Related. */
function composeSections(
  options: RenderRecordSectionsOptions,
  customHooks: readonly HtmlSectionHook[],
  context: SectionCompositionContext,
): string[] {
  const output: string[] = [];
  const seen = new Set<SectionKey>();
  let customSectionsAdded = false;
  for (const requested of options.order) {
    const key = canonicalSectionKey(requested);
    if (key === "related") {
      appendCustomSections(output, customHooks, context.page, context.snapshot);
      customSectionsAdded = true;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    const markup = renderBuiltInSection(key, context);
    if (markup) output.push(markup);
  }
  if (!customSectionsAdded) {
    appendCustomSections(output, customHooks, context.page, context.snapshot);
  }
  return output;
}

/** Renders one built-in section, applying its replacement hook when registered. */
function renderBuiltInSection(
  key: SectionKey,
  context: SectionCompositionContext,
): string | undefined {
  const section = context.sections.get(key);
  const hook = context.builtInHooks.get(key);
  if (!hook) return renderDefaultSection(key, section);
  const title = section?.title ?? htmlSectionTitle(key);
  const content = replaceSectionContent(
    hook,
    context.page,
    context.snapshot,
    title,
    section?.content ?? "",
  );
  return content ? renderSection(key, title, content) : undefined;
}

/** Renders a built-in section unchanged when no replacement hook is registered. */
function renderDefaultSection(
  key: SectionKey,
  section: HtmlRenderedSection | undefined,
): string | undefined {
  if (!section?.content) return undefined;
  return renderSection(key, section.title, section.content);
}

/** Builds the safe callback context shared by record-section hooks. */
function createBaseContext(options: RenderRecordSectionsOptions): HtmlHookContext {
  return {
    kind: "record",
    pageName: options.entry.name,
    title: options.entry.name,
    baseHref: options.references.baseHref,
    extension: options.references.extension,
    language: options.language,
    themeId: options.themeId,
    escapeHtml,
    isSafeUrl: safeProseUrl,
  };
}

/** Invokes a built-in replacement hook with its projected record and default content. */
function replaceSectionContent(
  hook: HtmlSectionHook,
  context: HtmlHookContext,
  entry: DeepReadonly<CssDocEntry> | undefined,
  title: string,
  defaultContent: string,
): string {
  if (!entry || "title" in hook) return "";
  return runHtmlHook(
    `section hook "${hook.key}"`,
    Object.freeze({
      ...context,
      entry,
      key: hook.key,
      sectionTitle: title,
      defaultContent,
    }),
    hook.render,
  );
}

/** Invokes registered custom-section hooks in their declared order. */
function appendCustomSections(
  output: string[],
  hooks: readonly HtmlSectionHook[],
  context: HtmlHookContext,
  entry: DeepReadonly<CssDocEntry> | undefined,
): void {
  for (const hook of hooks) {
    if (!entry || !("title" in hook)) continue;
    const content = runHtmlHook(
      `section hook "${hook.key}"`,
      Object.freeze({
        ...context,
        entry,
        key: hook.key,
        sectionTitle: hook.title,
        defaultContent: "",
      }),
      hook.render,
    );
    if (content) output.push(renderSection(hook.key, hook.title, content));
  }
}

/** Adds the stable section heading around trusted hook content. */
function renderSection(
  key: SectionKey | `custom:${string}`,
  title: string,
  content: string,
): string {
  const headingId = sectionAnchorId(key);
  return `<section class="cssdoc-section" aria-labelledby="${headingId}">\n<h2 class="cssdoc-section-heading" id="${headingId}">${escapeHtml(title)}</h2>\n${content}\n</section>`;
}
