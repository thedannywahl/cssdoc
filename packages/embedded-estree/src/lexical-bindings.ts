import {
  isEstreeNode,
  nodeRange,
  walkEstree,
  type EstreeNode,
  type EstreeProgram,
} from "./estree.ts";

/** A simple initialized lexical binding and its containing scope. */
export interface LexicalBinding {
  name: string;
  declaration: EstreeNode;
  initializer: EstreeNode;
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

/** Reads a simple declarator inside a known lexical scope. */
function lexicalDeclarator(candidate: unknown, scope: EstreeNode): LexicalBinding | undefined {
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
  const initializer = nodeRange(candidate.init);
  const scopeRange = nodeRange(scope);
  if (!initializer || !scopeRange) return undefined;
  return {
    name: candidate.id.name,
    declaration: candidate.id,
    initializer: candidate.init,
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

/** Finds simple initialized lexical bindings without interpreting expressions. */
export function lexicalBindings(program: EstreeProgram): LexicalBinding[] {
  const scopes = new WeakMap<EstreeNode, EstreeNode>();
  const bindings: LexicalBinding[] = [];
  const moduleSource = "sourceType" in program && program.sourceType === "module";
  walkEstree(program, (node, parent) => {
    const scope = LEXICAL_SCOPES.has(node.type) ? node : parent && scopes.get(parent);
    if (!scope) return;
    scopes.set(node, scope);
    if (!isEligibleDeclaration(node, scope, moduleSource)) return;
    for (const candidate of node.declarations) {
      const binding = lexicalDeclarator(candidate, scope);
      if (binding) bindings.push(binding);
    }
  });
  return bindings;
}

/** Requires an interpolation to be in scope and after initialization. */
export function bindingContainsUse(binding: LexicalBinding, expression: EstreeNode): boolean {
  const span = nodeRange(expression);
  return (
    span !== undefined &&
    span.start >= binding.initializedAt &&
    span.start >= binding.scope.start &&
    span.end <= binding.scope.end
  );
}
