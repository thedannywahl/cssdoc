import type { AtRule, ChildNode, Comment, Root } from "postcss";

/** A documentation boundary and the stylesheet nodes that follow it. */
export interface CssDocRecordSegment {
  /** The source comment opening the record. */
  comment: Comment;
  /** The record name returned by the boundary recognizer. */
  name: string;
  /** Nodes belonging to the record, retaining enclosing at-rules. */
  nodes: ChildNode[];
}

/**
 * Split a stylesheet at documentation boundaries, including boundaries inside at-rules.
 *
 * @param root - Parsed stylesheet.
 * @param boundary - Returns a name for a record-opening comment.
 * @returns Source-ordered, independently owned record segments.
 */
export function segmentCssDocRecords(
  root: Root,
  boundary: (comment: Comment) => string | undefined,
): CssDocRecordSegment[] {
  const names = new WeakMap<Comment, string>();
  const splitRules = new WeakSet<AtRule>();
  // Discover every boundary once before splitting. Only enclosing at-rules with boundaries are
  // traversed during segmentation; ordinary style-rule nesting remains owned by its current record.
  function discover(nodes: readonly ChildNode[]): boolean {
    let found = false;
    for (const node of nodes) {
      if (node.type === "comment") {
        const name = boundary(node);
        if (name) {
          names.set(node, name);
          found = true;
        }
      } else if (node.type === "atrule" && node.nodes && discover(node.nodes)) {
        splitRules.add(node);
        found = true;
      }
    }
    return found;
  }
  discover(root.nodes);

  const segments: CssDocRecordSegment[] = [];
  let current: CssDocRecordSegment | undefined;
  let wrappers = new WeakMap<AtRule, AtRule>();
  function append(node: ChildNode, ancestors: readonly AtRule[]): void {
    if (!current) return;
    let parent: AtRule | undefined;
    for (const ancestor of ancestors) {
      let wrapper = wrappers.get(ancestor);
      if (!wrapper) {
        wrapper = ancestor.clone({ nodes: [] });
        wrappers.set(ancestor, wrapper);
        if (parent) parent.append(wrapper);
        else current.nodes.push(wrapper);
      }
      parent = wrapper;
    }
    if (parent) parent.append(node.clone());
    else current.nodes.push(node);
  }
  function visit(nodes: readonly ChildNode[], ancestors: readonly AtRule[]): void {
    for (const node of nodes) {
      const name = node.type === "comment" ? names.get(node) : undefined;
      if (name && node.type === "comment") {
        current = { comment: node, name, nodes: [] };
        segments.push(current);
        wrappers = new WeakMap();
      } else if (node.type === "atrule" && node.nodes && splitRules.has(node)) {
        visit(node.nodes, [...ancestors, node]);
      } else {
        append(node, ancestors);
      }
    }
  }
  visit(root.nodes, []);
  return segments;
}
