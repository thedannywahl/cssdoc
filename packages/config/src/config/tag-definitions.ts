import {
  CSSDOC_HEADER_METADATA_PARENTS,
  CssDocTagDefinition,
  customBlockIdentityConflicts,
  resolveCustomBlockMetadata,
} from "@cssdoc/core";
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
  messages.push(
    ...customBlockIdentityConflicts(definitions.flatMap((tag) => tag.customBlock ?? [])),
  );
}

/** Revalidates inherited contracts against the child's effective vocabulary. */
export function validateInheritedCustomBlocks(
  configuration: CssDocConfiguration,
  localDefinitions: readonly CssDocTagDefinition[],
  messages: string[],
): void {
  const local = new Set(localDefinitions);
  for (const definition of configuration.tagDefinitions) {
    if (definition.customBlock && !local.has(definition)) {
      messages.push(...resolveCustomBlockMetadata(definition, configuration).messages);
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
  const { tags, messages: errors } = resolveCustomBlockMetadata(definition, configuration);
  messages.push(...errors);
  if (errors.length > 0) return [];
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
