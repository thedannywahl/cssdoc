import { expect, test } from "vite-plus/test";

import {
  createIndex,
  indexFromEntries,
  replaceReferenceSource,
  resolveMembershipEntries,
  resolveMembershipGraph,
} from "../src/index.ts";

test("materializes selected and unresolved membership without publishing claim objects", () => {
  const index = createIndex(`/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component modal */ .modal {}
/** @component tab
 * @memberOf modal
 */ .tab {}`);
  const lookup = { workspace: { complete: true, sources: [{ index, sourceKey: "test.css" }] } };
  const child = index.records[2];

  expect(resolveMembershipEntries(lookup).get(child)?.membership).toEqual({
    status: "unresolved",
    reason: "conflict",
  });
  expect(
    resolveMembershipEntries(lookup, { conflicts: "prefer-unique-parent" }).get(child)?.membership,
  ).toEqual({
    status: "resolved",
    parent: { name: "tabs", kind: "component", sourceKey: "test.css" },
    restricted: true,
    implied: false,
    reciprocal: false,
    missingReciprocity: false,
    conflict: true,
    restrictionMismatch: false,
  });
});

test("replaces exactly one current source without retaining stale occurrence maps", () => {
  const old = createIndex("/** @component old */ .old {}");
  const live = createIndex("/** @component live */ .live {}");
  const source = {
    index: old,
    sourceKey: "live.css",
    membersComplete: true,
    namedMemberOccurrences: new Map([[old.records[0], []]]),
    selectorMembersComplete: true,
    selectorMemberOccurrences: new Map([[old.records[0], []]]),
  };
  const lookup = { workspace: { complete: true, sources: [source] } };
  const replaced = replaceReferenceSource(lookup, "live.css", live);

  expect(replaced.workspace.sources[0]).toEqual({
    index: live,
    sourceKey: "live.css",
    membersComplete: false,
    selectorMembersComplete: false,
  });
  expect(() => replaceReferenceSource(lookup, "missing.css", live)).toThrow(/exactly one/u);
  expect(() =>
    replaceReferenceSource(
      { workspace: { complete: true, sources: [source, source] } },
      "live.css",
      live,
    ),
  ).toThrow(/exactly one/u);
});

function graph(
  css: string,
  policy?: Parameters<typeof resolveMembershipGraph>[1],
  complete = true,
) {
  const index = createIndex(css, { file: "components.css" });
  const lookup = { workspace: { complete, sources: [{ index, sourceKey: "components.css" }] } };
  const result = resolveMembershipGraph(lookup, policy);
  return {
    index,
    result,
    child: (name: string) => {
      const record = index.records.find((item) => item.entry.name === name);
      if (!record) throw new Error(`Missing record ${name}`);
      return result.get(record);
    },
  };
}

test.each([
  ["unresolved", undefined],
  ["prefer-child", "modal"],
  ["prefer-unique-parent", "tabs"],
] as const)(
  "applies the %s policy without discarding conflicting claims",
  (conflicts, selected) => {
    const { child } = graph(
      `/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component modal */ .modal {}
/** @component tab
 * @memberOf modal
 */ .tab {}`,
      { conflicts },
    );
    const resolution = child("tab");

    expect(resolution?.claims).toHaveLength(2);
    expect(resolution).toMatchObject(
      selected
        ? {
            status: "resolved",
            parent: { entry: { name: selected } },
            conflict: true,
            restricted: selected === "tabs",
            reciprocal: false,
          }
        : { status: "unresolved", reason: "conflict" },
    );
  },
);

test("coalesces repeated claims and retains either side's restriction", () => {
  const { child } = graph(
    `/** @component tabs
 * @member tab
 * @member tab {@restricted}
 */ .tabs {}
/** @component tab
 * @memberOf tabs
 * @memberOf component:tabs
 */ .tab {}`,
    { reciprocity: "require" },
  );

  expect(child("tab")).toMatchObject({
    status: "resolved",
    parent: { entry: { name: "tabs" } },
    restricted: true,
    reciprocal: true,
    missingReciprocity: false,
    restrictionMismatch: true,
  });
  expect(child("tab")?.claims).toHaveLength(4);
  expect(child("tab")?.claims.map((claim) => claim.span?.start.line)).toEqual([6, 7, 2, 3]);
});

test("retains each parent claim's source span when declarations contain lists", () => {
  const { child } = graph(`/** @component tabs
 * @member tab, panel {@restricted}
 * @member tab
 */ .tabs {}
/** @component tab */ .tab {}
/** @component panel */ .panel {}`);

  expect(child("tab")?.claims.map((claim) => claim.span?.start.line)).toEqual([2, 3]);
  expect(child("panel")?.claims.map((claim) => claim.span?.start.line)).toEqual([2]);
});

test("does not select an ambiguous parent-side target", () => {
  const { index, result } = graph(`/** @component tabs
 * @member tab
 */ .tabs {}
/** @component tab */ .tab-one {}
/** @component tab */ .tab-two {}`);
  for (const child of index.records.slice(1)) {
    expect(result.get(child)).toMatchObject({
      status: "unresolved",
      reason: "conflict",
      claims: [{ resolution: { status: "ambiguous" } }],
    });
  }
});

test("never selects between conflicting child-side claims, even with a preference", () => {
  const css = `/** @component tabs
 * @member tab
 */ .tabs {}
/** @component modal */ .modal {}
/** @component tab
 * @memberOf tabs
 * @memberOf modal
 */ .tab {}`;
  for (const conflicts of ["unresolved", "prefer-child", "prefer-unique-parent"] as const) {
    expect(graph(css, { conflicts }).child("tab")).toMatchObject({
      status: "unresolved",
      reason: "conflict",
    });
  }
});

test("implies dotted membership only without explicit claims and in complete scopes", () => {
  const css = `/** @component tabs */ .tabs {}
/** @component tabs.item */ .item {}
/** @component other */ .other {}`;

  expect(graph(css).child("tabs.item")).toMatchObject({
    status: "resolved",
    parent: { entry: { name: "tabs" } },
    implied: true,
    restricted: false,
    reciprocal: false,
  });
  expect(graph(css, undefined, false).child("tabs.item")).toMatchObject({
    status: "unresolved",
    reason: "incomplete",
  });

  const claimed = css.replace("@component other", "@component other\n * @member tabs.item");

  expect(graph(claimed).child("tabs.item")).toMatchObject({
    status: "resolved",
    parent: { entry: { name: "other" } },
    implied: false,
  });

  const ambiguous = `/** @component tabs */ .tabs {}
/** @component tabs */ .other-tabs {}
/** @component tabs.item */ .item {}`;

  expect(graph(ambiguous).child("tabs.item")).toMatchObject({
    status: "unresolved",
    reason: "conflict",
  });
});

test("defers unresolved scopes and records missing required reciprocity", () => {
  const css = `/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component tab */ .tab {}`;

  expect(graph(css, { reciprocity: "require" }).child("tab")).toMatchObject({
    status: "resolved",
    restricted: true,
    reciprocal: false,
    missingReciprocity: true,
  });
  expect(graph(css, { reciprocity: "require" }, false).child("tab")).toMatchObject({
    status: "unresolved",
    reason: "incomplete",
  });
});

test("resolves source-qualified and provider claims without collapsing duplicate names", () => {
  const first = createIndex("/** @component parent */ .first {}", { file: "first.css" });
  const second = createIndex("/** @component parent */ .second {}", { file: "second.css" });
  const provider = createIndex("/** @component external */ .external {}", { file: "ui.css" });
  const children = createIndex(
    `/** @component child
 * @memberOf source("second.css")::component:parent
 */ .child {}
/** @component other
 * @memberOf provider(ui)::component:external
 */ .other {}
/** @component ambiguous
 * @memberOf parent
 */ .ambiguous {}`,
    { file: "children.css" },
  );
  const result = resolveMembershipGraph({
    workspace: {
      complete: true,
      sources: [
        { index: first, sourceKey: "first.css" },
        { index: second, sourceKey: "second.css" },
        { index: children, sourceKey: "children.css" },
      ],
    },
    providers: new Map([
      ["ui", { complete: true, sources: [{ index: provider, sourceKey: "ui.css" }] }],
    ]),
  });

  expect(result.get(children.records[0])).toMatchObject({
    status: "resolved",
    parent: second.records[0],
    claims: [{ sourceKey: "children.css", span: { start: { line: 2 } } }],
  });

  expect(result.get(children.records[1])).toMatchObject({
    status: "resolved",
    parent: provider.records[0],
  });
  expect(result.get(children.records[2])).toMatchObject({
    status: "unresolved",
    reason: "invalid",
    claims: [
      {
        resolution: {
          status: "ambiguous",
          candidates: [{ record: first.records[0] }, { record: second.records[0] }],
        },
      },
    ],
  });
});

test("defers only relationships that depend on an unavailable provider", () => {
  const index = createIndex(`/** @component parent */ .parent {}
/** @component parent.child */ .child {}
/** @component external-child
 * @memberOf provider(remote)::component:external
 */ .external {}`);
  const result = resolveMembershipGraph({
    workspace: { complete: true, sources: [{ index }] },
    providers: new Map([["remote", { complete: false, sources: [] }]]),
  });

  expect(result.get(index.records[1])).toMatchObject({
    status: "resolved",
    parent: index.records[0],
    implied: true,
  });
  expect(result.get(index.records[2])).toMatchObject({
    status: "unresolved",
    reason: "incomplete",
  });
});

test("defers records reused in multiple source scopes", () => {
  const index = createIndex("/** @component parent */ .parent {}");
  const membershipGraph = resolveMembershipGraph({
    workspace: { complete: true, sources: [{ index }, { index }] },
  });

  expect(membershipGraph.get(index.records[0])).toMatchObject({
    status: "unresolved",
    reason: "incomplete",
  });
});

test("resolves dotted names from model snapshots without inventing authored claims", () => {
  const parsed = createIndex(`/** @component parent */ .parent {}
/** @component parent.child */ .child {}`);
  const index = indexFromEntries(parsed.entries);
  const result = resolveMembershipGraph({
    workspace: { complete: true, sources: [{ index }] },
  });

  expect(result.get(index.records[1])).toMatchObject({
    status: "resolved",
    parent: index.records[0],
    implied: true,
    claims: [],
  });
});

test.each(["@memberOf bad, list", "@memberOf parent\n * @memberOf bad, list"])(
  "malformed child claims suppress dotted implication in snapshots: %s",
  (header) => {
    const parsed = createIndex(`/** @component parent */ .parent {}
/** @component parent.child
 * ${header}
 */ .child {}`);
    const index = indexFromEntries(parsed.entries);

    expect(index.records[1].entry.memberOfInvalid).toBe(true);

    const result = resolveMembershipGraph({ workspace: { complete: true, sources: [{ index }] } });

    expect(result.get(index.records[1])).toMatchObject({ status: "unresolved", reason: "invalid" });
  },
);
