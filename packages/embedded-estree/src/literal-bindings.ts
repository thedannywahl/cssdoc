import {
  isEstreeNode,
  nodeRange,
  walkEstree,
  type EstreeNode,
  type EstreeProgram,
} from "./estree.ts";

/** A lexical string binding and its containing scope. */
interface LiteralBinding {
  name: string;
  declaration: EstreeNode;
  value: string;
  initializedAt: number;
  scope: { start: number; end: number };
}

/** Nodes that establish lexical declaration scopes. */
const LEXICAL_SCOPES = new Set([
  "Program",
  "BlockStatement",
  "StaticBlock",
  "SwitchStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "TSModuleBlock",
]);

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

/** Reads a simple declarator inside a known lexical scope. */
function literalDeclarator(candidate: unknown, scope: EstreeNode): LiteralBinding | undefined {
  if (
    !isEstreeNode(candidate) ||
    !isEstreeNode(candidate.id) ||
    candidate.id.type !== "Identifier" ||
    typeof candidate.id.name !== "string" ||
    candidate.id.name === "arguments" ||
    !isEstreeNode(candidate.init)
  ) {
    return undefined;
  }
  const value = literalValue(candidate.init);
  const initializer = nodeRange(candidate.init);
  const scopeRange = nodeRange(scope);
  if (value === undefined || !initializer || !scopeRange) return undefined;
  return {
    name: candidate.id.name,
    declaration: candidate.id,
    value,
    initializedAt: initializer.end,
    scope: scopeRange,
  };
}

/** Excludes declarations whose runtime value or scope cannot be proven. */
function isEligibleDeclaration(
  node: EstreeNode,
  scope: EstreeNode,
  moduleSource: boolean,
): node is EstreeNode & { declarations: unknown[] } {
  if (
    node.type !== "VariableDeclaration" ||
    (node.kind !== "const" && node.kind !== "let") ||
    !Array.isArray(node.declarations)
  ) {
    return false;
  }
  return node.kind !== "let" || scope.type !== "Program" || moduleSource;
}

/** Finds lexical string bindings without interpreting expressions. */
export function literalBindings(program: EstreeProgram): LiteralBinding[] {
  const scopes = new WeakMap<EstreeNode, EstreeNode>();
  const bindings: LiteralBinding[] = [];
  const moduleSource = "sourceType" in program && program.sourceType === "module";
  walkEstree(program, (node, parent) => {
    const scope = LEXICAL_SCOPES.has(node.type) ? node : parent && scopes.get(parent);
    if (!scope) return;
    scopes.set(node, scope);
    if (!isEligibleDeclaration(node, scope, moduleSource)) return;
    for (const candidate of node.declarations) {
      const binding = literalDeclarator(candidate, scope);
      if (binding) bindings.push(binding);
    }
  });
  return bindings;
}
