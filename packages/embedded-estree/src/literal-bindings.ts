import { isEstreeNode, templateElements, type EstreeProgram } from "./estree.ts";
import { lexicalBindings, type LexicalBinding } from "./lexical-bindings.ts";

/** A lexical string binding and its containing scope. */
interface LiteralBinding extends LexicalBinding {
  value: string;
}

/** Reads the cooked text of a template element. */
function cookedText(quasi: unknown): string | undefined {
  if (
    !isEstreeNode(quasi) ||
    quasi.type !== "TemplateElement" ||
    typeof quasi.value !== "object" ||
    quasi.value === null ||
    !("cooked" in quasi.value) ||
    typeof quasi.value.cooked !== "string"
  ) {
    return undefined;
  }
  return quasi.value.cooked;
}

/** Returns the literal value of a string or interpolation-free template. */
function literalValue(node: unknown): string | undefined {
  if (!isEstreeNode(node)) return undefined;
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  if (node.type !== "TemplateLiteral") return undefined;
  const elements = templateElements(node);
  if (!elements || elements.expressions.length > 0 || elements.quasis.length !== 1) {
    return undefined;
  }
  return cookedText(elements.quasis[0]);
}

/** Finds lexical string bindings without interpreting expressions. */
export function literalBindings(program: EstreeProgram): LiteralBinding[] {
  const bindings: LiteralBinding[] = [];
  for (const binding of lexicalBindings(program)) {
    const value = literalValue(binding.initializer);
    if (value !== undefined) bindings.push({ ...binding, value });
  }
  return bindings;
}
