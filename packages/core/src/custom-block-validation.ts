import {
  copyCustomBlockContract,
  type CssDocCustomBlockContract,
} from "./custom-block-contract.ts";
import type { CssDocCustomBlockOccurrence } from "./custom-block-model.ts";
import { decodeCustomBlockValue } from "./custom-block-value.ts";
import type { CssDocEntry } from "./model.ts";

/** Occurrence with a referenced value declaration. */
type TypedOccurrence = Exclude<CssDocCustomBlockOccurrence, { state: "untyped" }>;

/** Identifies one portable declaration revision. */
function key(identity: string, revision: number): string {
  return `${identity}@${revision}`;
}

/** Checks a typed occurrence against the declaration supplied with its model. */
function validateOccurrence(
  occurrence: TypedOccurrence,
  declarations: ReadonlyMap<string, CssDocCustomBlockContract>,
): void {
  const contract = declarations.get(
    key(occurrence.declaration.identity, occurrence.declaration.revision),
  );
  if (!contract) throw new TypeError("Typed custom block references a missing declaration.");
  if (occurrence.state === "invalid") {
    if (occurrence.value !== undefined || occurrence.issues.length === 0) {
      throw new TypeError("Invalid custom block must have issues and no decoded value.");
    }
    return;
  }
  if (occurrence.issues.length > 0) {
    throw new TypeError("Valid custom block must not have issues.");
  }
  validateValue(occurrence, contract);
}

/** Re-decodes a valid value against its portable declaration. */
function validateValue(occurrence: TypedOccurrence, contract: CssDocCustomBlockContract): void {
  if (!occurrence.rawValue) {
    if (!contract.optional || occurrence.value !== undefined) {
      throw new TypeError("Missing custom block value does not match its declaration.");
    }
    return;
  }
  if (contract.placement !== "either" && occurrence.placement !== contract.placement) {
    throw new TypeError("Custom block value uses a disallowed placement.");
  }
  const decoded = decodeCustomBlockValue(occurrence.rawValue, contract.value);
  if (!decoded.ok || JSON.stringify(decoded.value) !== JSON.stringify(occurrence.value)) {
    throw new TypeError("Custom block value does not match its declaration and authored text.");
  }
}

/** Validates one record's declarations against those already seen in the snapshot. */
function collectDeclarations(
  input: readonly CssDocCustomBlockContract[],
  known: Map<string, string>,
): Map<string, CssDocCustomBlockContract> {
  const declarations = new Map<string, CssDocCustomBlockContract>();
  for (const declaration of input) {
    const contract = copyCustomBlockContract(declaration);
    const identity = key(contract.identity, contract.revision);
    const serialized = JSON.stringify(contract);
    if (known.has(identity) && known.get(identity) !== serialized) {
      throw new TypeError(`Conflicting custom block declaration ${identity}.`);
    }
    if (declarations.has(identity)) {
      throw new TypeError(`Duplicate custom block declaration ${identity}.`);
    }
    known.set(identity, serialized);
    declarations.set(identity, contract);
  }
  return declarations;
}

/**
 * Validate declarations and resolved values after structural model validation.
 *
 * @throws If a declaration conflicts or an occurrence doesn't satisfy it.
 */
export function assertCustomBlockContracts(entries: readonly CssDocEntry[]): void {
  const known = new Map<string, string>();
  for (const entry of entries) {
    if (!entry.customBlockData) continue;
    const declarations = collectDeclarations(entry.customBlockData.declarations, known);
    for (const occurrence of entry.customBlockData.occurrences) {
      if (occurrence.state !== "untyped") validateOccurrence(occurrence, declarations);
    }
  }
}
