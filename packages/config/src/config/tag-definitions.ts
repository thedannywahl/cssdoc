import { CSSDOC_HEADER_METADATA_PARENTS, CssDocTagDefinition } from "@cssdoc/core";
import type { CssDocConfiguration } from "@cssdoc/core";

/** Resolves custom metadata against the effective tag vocabulary. */
export function validatedTagDefinitions(
  definitions: CssDocTagDefinition[],
  configuration: CssDocConfiguration,
  messages: string[],
): CssDocTagDefinition[] {
  return definitions.flatMap((definition) => {
    if (definition.customBlock) {
      return validatedCustomBlock(definition, configuration, messages);
    }
    if (!definition.metadata) return [definition];
    return validatedMetadata(definition, configuration, messages);
  });
}

/** Rejects incompatible descriptors for a reused declaration identity and revision. */
export function validateCustomBlockIdentities(
  definitions: readonly CssDocTagDefinition[],
  messages: string[],
): void {
  const contracts = new Map<string, string>();
  for (const definition of definitions) {
    const contract = definition.customBlock;
    if (!contract) continue;
    const key = `${contract.identity}@${contract.revision}`;
    const serialized = JSON.stringify(contract);
    const previous = contracts.get(key);
    if (previous !== undefined && previous !== serialized) {
      messages.push(`Conflicting custom block declaration ${JSON.stringify(key)}.`);
    } else {
      contracts.set(key, serialized);
    }
  }
}

/** Canonicalizes and checks the declared parents of custom header metadata. */
function validatedMetadata(
  definition: CssDocTagDefinition,
  configuration: CssDocConfiguration,
  messages: string[],
): CssDocTagDefinition[] {
  if (!definition.metadata) return [definition];
  const parents: string[] = [];
  const seen = new Set<string>();
  let valid = true;
  for (const authoredParent of definition.metadata.parents) {
    const parent = configuration.tryResolveTagDefinition(authoredParent);
    if (!parent) {
      messages.push(
        `Unknown metadata parent ${JSON.stringify(authoredParent)} for ${JSON.stringify(definition.tagName)}.`,
      );
      valid = false;
      continue;
    }
    const canonical = parent.canonicalName;
    if (seen.has(canonical)) {
      messages.push(
        `Duplicate metadata parent ${JSON.stringify(canonical)} for ${JSON.stringify(definition.tagName)} after alias resolution.`,
      );
      valid = false;
      continue;
    }
    seen.add(canonical);
    if (
      !CSSDOC_HEADER_METADATA_PARENTS.has(canonical) &&
      !parent.customBlock?.inlineTags?.some(
        (tag) =>
          configuration.tryResolveTagDefinition(tag)?.canonicalName === definition.canonicalName,
      )
    ) {
      messages.push(
        `Metadata parent ${JSON.stringify(canonical)} for ${JSON.stringify(definition.tagName)} doesn't support header metadata.`,
      );
      valid = false;
      continue;
    }
    parents.push(canonical);
  }
  if (!valid) return [];
  return [
    new CssDocTagDefinition({
      tagName: definition.tagName,
      syntaxKind: definition.syntaxKind,
      allowMultiple: definition.allowMultiple,
      recordKind: definition.recordKind,
      aliasFor: definition.aliasFor,
      description: definition.description,
      metadata: { ...definition.metadata, parents },
    }),
  ];
}

/** Resolves permitted inline metadata names against the effective tag vocabulary. */
function validatedCustomBlock(
  definition: CssDocTagDefinition,
  configuration: CssDocConfiguration,
  messages: string[],
): CssDocTagDefinition[] {
  const contract = definition.customBlock;
  if (!contract) return [definition];
  const tags: string[] = [];
  let valid = true;
  for (const authored of contract.inlineTags ?? []) {
    const tag = validatedInlineTag(authored, definition, configuration, tags, messages);
    if (tag === undefined) valid = false;
    else tags.push(tag);
  }
  if (!valid) return [];
  return [
    new CssDocTagDefinition({
      tagName: definition.tagName,
      syntaxKind: definition.syntaxKind,
      allowMultiple: definition.allowMultiple,
      description: definition.description,
      customBlock: {
        ...contract,
        ...(contract.inlineTags === undefined ? {} : { inlineTags: tags }),
      },
    }),
  ];
}

/** Validates one inline permission and returns its canonical name. */
function validatedInlineTag(
  authored: string,
  block: CssDocTagDefinition,
  configuration: CssDocConfiguration,
  tags: readonly string[],
  messages: string[],
): string | undefined {
  const definition = configuration.tryGetTagDefinition(authored);
  const tag = configuration.tryResolveTagDefinition(authored);
  if (!definition || definition.syntaxKind !== "inline" || !tag || tag.syntaxKind !== "inline") {
    messages.push(
      `Unknown inline metadata ${JSON.stringify(authored)} for ${JSON.stringify(block.tagName)}.`,
    );
    return undefined;
  }
  if (!supportsCustomBlockMetadata(tag, block, configuration)) {
    messages.push(
      `Inline tag ${JSON.stringify(authored)} doesn't support metadata on ${JSON.stringify(block.tagName)}.`,
    );
    return undefined;
  }
  if (tags.includes(tag.canonicalName)) {
    messages.push(
      `Duplicate inline metadata ${JSON.stringify(tag.canonicalName)} for ${JSON.stringify(block.tagName)} after alias resolution.`,
    );
    return undefined;
  }
  return tag.canonicalName;
}

/** Checks the inline tag's own placement rules, independently of block permission. */
function supportsCustomBlockMetadata(
  tag: CssDocTagDefinition,
  block: CssDocTagDefinition,
  configuration: CssDocConfiguration,
): boolean {
  const canonical = configuration.tryResolveTagDefinition(tag.canonicalName);
  return (
    canonical?.syntaxKind === "inline" &&
    (canonical.canonicalName === "private" ||
      Boolean(
        canonical.metadata?.parents.some(
          (parent) =>
            configuration.tryResolveTagDefinition(parent)?.canonicalName === block.canonicalName,
        ),
      ))
  );
}
