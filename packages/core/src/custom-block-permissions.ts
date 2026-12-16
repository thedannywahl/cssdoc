import type { CssDocConfiguration, CssDocTagDefinition } from "./configuration.ts";
import type { CssDocCustomBlockContract } from "./custom-block-contract.ts";

/** Result of resolving one custom block's inline metadata permissions. */
export interface ResolvedCustomBlockMetadata {
  /** Canonical inline tag names, in declaration order. */
  tags: string[];
  /** Configuration errors preventing the declaration from being used. */
  messages: string[];
}

/**
 * Validate and resolve the inline metadata permitted by a custom block.
 *
 * @param block - The canonical custom block definition.
 * @param configuration - The effective vocabulary, including inherited definitions.
 * @returns Canonical names and any configuration errors.
 */
export function resolveCustomBlockMetadata(
  block: CssDocTagDefinition,
  configuration: CssDocConfiguration,
): ResolvedCustomBlockMetadata {
  const tags: string[] = [];
  const messages: string[] = [];
  for (const authored of block.customBlock?.inlineTags ?? []) {
    const definition = configuration.tryGetTagDefinition(authored);
    const tag = configuration.tryResolveTagDefinition(authored);
    if (!definition || definition.syntaxKind !== "inline" || !tag || tag.syntaxKind !== "inline") {
      messages.push(
        `Unknown inline metadata ${JSON.stringify(authored)} for ${JSON.stringify(block.tagName)}.`,
      );
    } else if (!supportsCustomBlockMetadata(tag, block, configuration)) {
      messages.push(
        `Inline tag ${JSON.stringify(authored)} doesn't support metadata on ${JSON.stringify(block.tagName)}.`,
      );
    } else if (tags.includes(tag.canonicalName)) {
      messages.push(
        `Duplicate inline metadata ${JSON.stringify(tag.canonicalName)} for ${JSON.stringify(block.tagName)} after alias resolution.`,
      );
    } else {
      tags.push(tag.canonicalName);
    }
  }
  return { tags, messages };
}

/** Checks the inline tag's own placement rules, independently of block permission. */
function supportsCustomBlockMetadata(
  tag: CssDocTagDefinition,
  block: CssDocTagDefinition,
  configuration: CssDocConfiguration,
): boolean {
  return (
    tag.canonicalName === "private" ||
    Boolean(
      tag.metadata?.parents.some(
        (parent) =>
          configuration.tryResolveTagDefinition(parent)?.canonicalName === block.canonicalName,
      ),
    )
  );
}

/**
 * Check the effective programmatic vocabulary before parsing.
 *
 * @param configuration - The complete, effective tag configuration.
 * @throws If metadata permissions or declaration identities conflict.
 */
export function assertCustomBlockConfiguration(configuration: CssDocConfiguration): void {
  const messages: string[] = [];
  const contracts: CssDocCustomBlockContract[] = [];
  for (const definition of configuration.tagDefinitions) {
    const contract = definition.customBlock;
    if (!contract) continue;
    const resolved = resolveCustomBlockMetadata(definition, configuration);
    messages.push(...resolved.messages);
    contracts.push({
      ...contract,
      ...(contract.inlineTags === undefined ? {} : { inlineTags: resolved.tags }),
    });
  }
  messages.push(...customBlockIdentityConflicts(contracts));
  if (messages.length > 0) {
    throw new Error(`Invalid custom block configuration:\n${messages.join("\n")}`);
  }
}

/**
 * Find incompatible declarations that reuse an identity and revision.
 *
 * @param declarations - Contracts with resolved inline metadata names.
 * @returns Conflict messages in declaration order.
 */
export function customBlockIdentityConflicts(
  declarations: readonly CssDocCustomBlockContract[],
): string[] {
  const messages: string[] = [];
  const contracts = new Map<string, string>();
  for (const declaration of declarations) {
    const key = `${declaration.identity}@${declaration.revision}`;
    const serialized = JSON.stringify(declaration);
    const previous = contracts.get(key);
    if (previous !== undefined && previous !== serialized) {
      messages.push(`Conflicting custom block declaration ${JSON.stringify(key)}.`);
    } else {
      contracts.set(key, serialized);
    }
  }
  return messages;
}
