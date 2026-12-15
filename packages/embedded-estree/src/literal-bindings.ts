import { isEstreeNode, nodeRange, type EstreeNode, type EstreeProgram } from "./estree.ts";

/** A top-level lexical string binding. */
interface LiteralBinding {
  name: string;
  declaration: EstreeNode;
  value: string;
  initializedAt: number;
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
  if (
    node.type !== "TemplateLiteral" ||
    !Array.isArray(node.expressions) ||
    node.expressions.length > 0 ||
    !Array.isArray(node.quasis) ||
    node.quasis.length !== 1
  ) {
    return undefined;
  }
  return cookedText(node.quasis[0]);
}

/** Finds simple module-scope string bindings without interpreting expressions. */
export function literalBindings(program: EstreeProgram): LiteralBinding[] {
  if (!("body" in program) || !Array.isArray(program.body)) return [];
  return program.body.flatMap((item: unknown) => {
    if (!isEstreeNode(item)) return [];
    const declaration = item.type === "ExportNamedDeclaration" ? item.declaration : item;
    if (
      !isEstreeNode(declaration) ||
      declaration.type !== "VariableDeclaration" ||
      (declaration.kind !== "const" && declaration.kind !== "let") ||
      !Array.isArray(declaration.declarations)
    ) {
      return [];
    }
    if (
      declaration.kind === "let" &&
      (!("sourceType" in program) || program.sourceType !== "module")
    ) {
      return [];
    }
    return declaration.declarations.flatMap((candidate: unknown) => {
      if (
        !isEstreeNode(candidate) ||
        !isEstreeNode(candidate.id) ||
        candidate.id.type !== "Identifier" ||
        typeof candidate.id.name !== "string" ||
        candidate.id.name === "arguments" ||
        !isEstreeNode(candidate.init)
      ) {
        return [];
      }
      const value = literalValue(candidate.init);
      const span = nodeRange(candidate.init);
      return value !== undefined && span
        ? [{ name: candidate.id.name, declaration: candidate.id, value, initializedAt: span.end }]
        : [];
    });
  });
}
