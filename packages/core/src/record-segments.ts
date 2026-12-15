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

/** Validates end offsets and maps source-ordered comments to their enclosing end. */
function recordEndReader(root: Root, ends: readonly number[] | undefined) {
  let previous = -1;
  for (const end of ends ?? []) {
    if (!root.source) throw new TypeError("Record end offsets require a CSS source.");
    if (
      !Number.isSafeInteger(end) ||
      end < 0 ||
      end <= previous ||
      end > root.source.input.css.length
    ) {
      throw new TypeError("Record end offsets must be ordered, unique, and within the source.");
    }
    previous = end;
  }
  let index = 0;
  return (comment: Comment): number | undefined => {
    if (!ends?.length) return undefined;
    const offset = comment.source?.start?.offset;
    if (offset === undefined) {
      throw new TypeError("Record end offsets require source offsets for CSS comments.");
    }
    while (index < ends.length && ends[index] <= offset) index++;
    return ends[index];
  };
}

/** Rejects nodes that cross an embedded boundary. */
function nodeWithinRecord(node: ChildNode, limit: number | undefined): boolean {
  if (limit === undefined) return true;
  const start = node.source?.start?.offset;
  const end = node.source?.end?.offset;
  if (start === undefined || end === undefined) {
    throw new TypeError("Record end offsets require source offsets for CSS nodes.");
  }
  if (start >= limit) return false;
  if (end > limit) throw new TypeError("A CSS node crosses a record end offset.");
  return true;
}

/** Finds record comments and the at-rules that contain them. */
function discoverBoundaries(root: Root, boundary: (comment: Comment) => string | undefined) {
  const names = new WeakMap<Comment, string>();
  const splitRules = new WeakSet<AtRule>();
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
  return { names, splitRules };
}

/** Copies enclosing at-rules into the current record before appending a node. */
function appendSegmentNode(
  segment: CssDocRecordSegment,
  node: ChildNode,
  ancestors: readonly AtRule[],
  wrappers: WeakMap<AtRule, AtRule>,
): void {
  let parent: AtRule | undefined;
  for (const ancestor of ancestors) {
    let wrapper = wrappers.get(ancestor);
    if (!wrapper) {
      wrapper = ancestor.clone({ nodes: [] });
      wrappers.set(ancestor, wrapper);
      if (parent) parent.append(wrapper);
      else segment.nodes.push(wrapper);
    }
    parent = wrapper;
  }
  if (parent) parent.append(node.clone());
  else segment.nodes.push(node);
}

/**
 * Split a stylesheet at documentation boundaries, including boundaries inside at-rules.
 *
 * @param root - Parsed stylesheet.
 * @param boundary - Returns a name for a record-opening comment.
 * @param recordEnds - Optional source offsets that end the current record's scope.
 * @returns Source-ordered, independently owned record segments.
 */
export function segmentCssDocRecords(
  root: Root,
  boundary: (comment: Comment) => string | undefined,
  recordEnds?: readonly number[],
): CssDocRecordSegment[] {
  const readEnd = recordEndReader(root, recordEnds);
  const { names, splitRules } = discoverBoundaries(root, boundary);

  const segments: CssDocRecordSegment[] = [];
  let current: CssDocRecordSegment | undefined;
  let currentEnd: number | undefined;
  let wrappers = new WeakMap<AtRule, AtRule>();
  function append(node: ChildNode, ancestors: readonly AtRule[]): void {
    if (!current) return;
    if (!nodeWithinRecord(node, currentEnd)) {
      current = undefined;
      return;
    }
    appendSegmentNode(current, node, ancestors, wrappers);
  }
  function visit(nodes: readonly ChildNode[], ancestors: readonly AtRule[]): void {
    for (const node of nodes) {
      const name = node.type === "comment" ? names.get(node) : undefined;
      if (name && node.type === "comment") {
        currentEnd = readEnd(node);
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
