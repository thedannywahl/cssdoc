import { CSSDOC_BASE_CLASS_REFERENCE } from "@cssdoc/regex";
import { ident } from "css-tree";
import type { Rule } from "postcss";

import { dynamicPartFamilies, dynamicPartModifierFamilies } from "../interpolated-selector.ts";
import type { CssPart } from "../model.ts";
import { selectorElements, selectorPartClassNames } from "../part-identity.ts";
import type { Collected, CollectionContext } from "./collectors.ts";

/** Provides a valid selector for class names that need escaping. */
function createClassPart(name: string): CssPart {
  const encoded = ident.encode(name);
  return { name, ...(encoded === name ? {} : { selector: `.${encoded}` }) };
}

/** Collects class-based parts and their modifier variants. */
export function collectSelectorElements(
  selector: string,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  for (const el of selectorElements(selector, context.baseNoDot, context.matcher)) {
    const part = acc.parts.get(el.name) ?? createClassPart(el.name);
    if (description && !part.description) part.description = description;
    for (const m of el.modifiers) {
      part.modifiers ??= [];
      if (!part.modifiers.some((x) => x.name === m.name)) {
        part.modifiers.push({ name: m.name, prop: m.prop, value: m.value });
      }
    }
    acc.parts.set(el.name, part);
  }
}

/** Add a scoped class as a part only when it isn't a modifier, base, or configured prefix. */
function recordScopedPart(
  name: string,
  modNames: Set<string>,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  if (CSSDOC_BASE_CLASS_REFERENCE.exec(`.${name}`)?.index !== 0) return;
  if (modNames.has(name) || name === context.baseNoDot) return;
  if (context.prefixNoDot && name.startsWith(context.prefixNoDot)) return;
  if (!acc.parts.has(name)) {
    acc.parts.set(name, { ...createClassPart(name), description });
  }
}

/** Collect class parts from only the final compound of a scoped selector. */
export function collectScopedParts(
  selector: string,
  modNames: Set<string>,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  for (const name of selectorPartClassNames(selector)) {
    recordScopedPart(name, modNames, acc, context, description);
  }
}

/** Adds wildcard parts derived from dynamic class nodes. */
export function collectDynamicParts(
  node: Rule,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  for (const name of dynamicPartFamilies(
    node,
    context.interpolations,
    context.baseNoDot,
    context.matcher,
    context.inScope,
    context.prefixNoDot,
  )) {
    const part = acc.parts.get(name) ?? { name, pattern: true };
    if (description && !part.description) part.description = description;
    acc.parts.set(name, part);
  }
  collectDynamicPartModifiers(node, acc, context, description);
}

/** Preserves a static BEM part while recording its dynamic modifier family. */
function collectDynamicPartModifiers(
  node: Rule,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  for (const { part: name, modifier } of dynamicPartModifierFamilies(
    node,
    context.interpolations,
    context.baseNoDot,
    context.matcher,
  )) {
    const part = acc.parts.get(name) ?? createClassPart(name);
    if (description && !part.description) part.description = description;
    part.modifiers ??= [];
    if (!part.modifiers.some((item) => item.name === modifier.name)) {
      part.modifiers.push(modifier);
    }
    acc.parts.set(name, part);
  }
}
