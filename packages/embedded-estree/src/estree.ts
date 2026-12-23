/** Minimal structural contract accepted from an ESTree-compatible parser. */
export interface EstreeProgram {
  /** ESTree root discriminator. */
  readonly type: "Program";
}

/** ESTree node with parser-specific fields. */
export interface EstreeNode {
  /** ESTree node discriminator. */
  readonly type: string;
  /** Parser-specific fields, including child nodes and source positions. */
  readonly [key: string]: unknown;
}

/** Narrows a parser value to a node without imposing a parser-specific node union. */
export function isEstreeNode(value: unknown): value is EstreeNode {
  return (
    typeof value === "object" && value !== null && "type" in value && typeof value.type === "string"
  );
}

/** Reads half-open UTF-16 offsets from common ESTree parser conventions. */
export function nodeRange(node: EstreeNode): { start: number; end: number } | undefined {
  if (typeof node.start === "number" && typeof node.end === "number") {
    return { start: node.start, end: node.end };
  }
  if (
    Array.isArray(node.range) &&
    typeof node.range[0] === "number" &&
    typeof node.range[1] === "number"
  ) {
    return { start: node.range[0], end: node.range[1] };
  }
  return undefined;
}

/** Reads the two arrays that make up an ESTree template literal. */
export function templateElements(
  node: EstreeNode,
): { quasis: unknown[]; expressions: unknown[] } | undefined {
  const { quasis, expressions } = node;
  return Array.isArray(quasis) && Array.isArray(expressions) ? { quasis, expressions } : undefined;
}

/** A pending parser value and its nearest node parent. */
interface PendingNode {
  value: unknown;
  parent?: EstreeNode;
}

/** Queues child values without following parent links. */
function appendChildren(value: EstreeNode, pending: PendingNode[]): void {
  for (const [key, child] of Object.entries(value)) {
    if (key !== "parent") pending.push({ value: child, parent: value });
  }
}

/** Adds array elements without relying on an argument-count limit. */
function appendItems(
  items: unknown[],
  parent: EstreeNode | undefined,
  pending: PendingNode[],
): void {
  for (const item of items) pending.push({ value: item, parent });
}

/** Walks parser nodes once, without following parent links or parser metadata. */
export function walkEstree(
  root: unknown,
  visit: (node: EstreeNode, parent?: EstreeNode) => void,
): void {
  const seen = new WeakSet<object>();
  const pending: PendingNode[] = [{ value: root }];
  while (pending.length > 0) {
    const item = pending.pop();
    if (!item) break;
    const { value, parent } = item;
    if (Array.isArray(value)) {
      appendItems(value, parent, pending);
      continue;
    }
    if (!isEstreeNode(value) || seen.has(value)) continue;
    seen.add(value);
    visit(value, parent);
    appendChildren(value, pending);
  }
}
