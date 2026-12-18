import { isEstreeNode, walkEstree, type EstreeNode } from "./estree.ts";

/** Binding declarations, potential writes, and dynamic-scope hazards. */
export interface BindingEvidence {
  declarations: Map<string, Set<EstreeNode>>;
  writes: Set<string>;
  dynamicScope: boolean;
}

/** Collects identifiers conservatively from a binding or assignment pattern. */
function collectPattern(value: unknown, collect: (name: string, node: EstreeNode) => void): void {
  walkEstree(value, (node) => {
    if (node.type === "Identifier" && typeof node.name === "string") collect(node.name, node);
  });
}

/** Records every name in a declaration pattern. */
function addDeclaration(evidence: BindingEvidence, pattern: unknown): void {
  collectPattern(pattern, (name, node) => {
    const declarations = evidence.declarations.get(name) ?? new Set();
    declarations.add(node);
    evidence.declarations.set(name, declarations);
  });
}

/** Records every name in a potential assignment target. */
function addWrite(evidence: BindingEvidence, pattern: unknown): void {
  collectPattern(pattern, (name) => evidence.writes.add(name));
}

/** Tracks function-local names, including parameters and named expressions. */
function recordFunction(evidence: BindingEvidence, node: EstreeNode): void {
  addDeclaration(evidence, node.id);
  if (Array.isArray(node.params)) {
    for (const parameter of node.params) addDeclaration(evidence, parameter);
  }
}

/** Nodes whose `id` declares a runtime name. */
const NAMED_DECLARATIONS = new Set([
  "VariableDeclarator",
  "ClassDeclaration",
  "ClassExpression",
  "TSEnumDeclaration",
  "TSModuleDeclaration",
  "TSImportEqualsDeclaration",
]);
/** Functions declare names through their identifier and parameters. */
const FUNCTION_DECLARATIONS = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);
/** Imports declare their local identifier. */
const IMPORT_DECLARATIONS = new Set([
  "ImportSpecifier",
  "ImportDefaultSpecifier",
  "ImportNamespaceSpecifier",
]);

/** Records potential assignment targets. */
function recordWrite(evidence: BindingEvidence, node: EstreeNode): void {
  switch (node.type) {
    case "AssignmentExpression":
      addWrite(evidence, node.left);
      break;
    case "UpdateExpression":
      addWrite(evidence, node.argument);
      break;
    case "ForInStatement":
    case "ForOfStatement":
      if (isEstreeNode(node.left) && node.left.type !== "VariableDeclaration") {
        addWrite(evidence, node.left);
      }
      break;
    default:
      break;
  }
}

/** Updates binding evidence for one ESTree node. */
export function recordBindingEvidence(evidence: BindingEvidence, node: EstreeNode): void {
  if (node.type === "WithStatement" || (node.type === "Identifier" && node.name === "eval")) {
    evidence.dynamicScope = true;
  }
  if (NAMED_DECLARATIONS.has(node.type)) addDeclaration(evidence, node.id);
  if (FUNCTION_DECLARATIONS.has(node.type)) recordFunction(evidence, node);
  if (IMPORT_DECLARATIONS.has(node.type)) addDeclaration(evidence, node.local);
  if (node.type === "CatchClause") addDeclaration(evidence, node.param);
  recordWrite(evidence, node);
}
