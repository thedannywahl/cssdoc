import { parseReference } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  type CssDocIndex,
  type NamedMemberOccurrence,
  type SelectorMemberOccurrence,
  createIndex,
  indexFromEntries,
  linkedProseBody,
  mapProseReferences,
  projectPrivateLinksInLookup,
  referenceVisibility,
  renderReference,
  resolveEntryProseLinks,
  resolveMediaMemberReference,
  resolveNamedMemberReference,
  resolveProseLinks,
  resolveRecordReference,
  resolveSelectorMemberReference,
} from "../src/index.ts";

test("resolves part-qualified pseudo references without conflating root and other parts", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Decoration.
 */ .card {}
.card::before {}
.card__body::before {}
.card__footer::before {}`);
  const record = index.records[0];
  const occurrences: SelectorMemberOccurrence[] = [
    { kind: "pseudo-element", selector: "::before" },
    { kind: "pseudo-element", selector: ".card__body::before" },
    { kind: "pseudo-element", selector: ".card__footer::before" },
  ];
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        {
          index,
          selectorMembersComplete: true,
          selectorMemberOccurrences: new Map([[record, occurrences]]),
        },
      ],
    },
  };
  const resolve = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error("Invalid test reference");
    return resolveSelectorMemberReference(parsed.reference, lookup);
  };

  expect(resolve("card#pseudo-element(body::before)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".card__body::before" } },
  });
  expect(resolve("card#pseudo-element(.card__footer::before)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".card__footer::before" } },
  });
  expect(resolve("card#pseudo-element(::before)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: "::before" } },
  });
  expect(resolve("card#pseudo-element(body::after)")).toEqual({ status: "missing" });

  const footer = record.entry.parts.find((part) => part.name === "card__footer")!;
  footer.selector = ".card__footer";
  footer.name = "body";

  expect(resolve("card#pseudo-element(body::before)")).toMatchObject({
    status: "ambiguous",
    stage: "member",
    candidates: [
      { occurrence: { selector: ".card__body::before" } },
      { occurrence: { selector: ".card__footer::before" } },
    ],
  });

  footer.pseudoElements = [];

  expect(resolve("card#pseudo-element(body::before)")).toMatchObject({
    status: "ambiguous",
    stage: "member",
  });

  record.entry.parts = [];

  expect(resolve("card#pseudo-element(.card__footer::before)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".card__footer::before" } },
  });
});

test("resolves part-qualified states without conflating root and other parts", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 */ .card:disabled {}
.card__body:disabled {}
.card__footer:disabled {}`);
  const record = index.records[0];
  const occurrences: SelectorMemberOccurrence[] = [
    { kind: "state", selector: ":disabled" },
    { kind: "state", selector: ".card__body:disabled" },
    { kind: "state", selector: ".card__footer:disabled" },
  ];
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        {
          index,
          selectorMembersComplete: true,
          selectorMemberOccurrences: new Map([[record, occurrences]]),
        },
      ],
    },
  };
  const resolve = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error("Invalid test reference");
    return resolveSelectorMemberReference(parsed.reference, lookup);
  };

  expect(resolve("card#state(body:disabled)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".card__body:disabled" } },
  });
  expect(resolve("card#state(.card__footer:disabled)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".card__footer:disabled" } },
  });
  expect(resolve("card#state(:disabled)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ":disabled" } },
  });
  expect(resolve("card#state(body:checked)")).toEqual({ status: "missing" });

  const footer = record.entry.parts.find((part) => part.name === "card__footer")!;
  footer.name = "body";

  expect(resolve("card#state(body:disabled)")).toMatchObject({
    status: "ambiguous",
    stage: "member",
  });
});

test("resolves part-qualified modifiers without conflating root and sibling owners", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 */ .card {}
.card.-compact {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const record = index.records[0];
  const occurrences: SelectorMemberOccurrence[] = [
    { kind: "modifier", selector: ".-compact" },
    { kind: "modifier", selector: ".body.-compact" },
    { kind: "modifier", selector: ".label.-compact" },
  ];
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        {
          index,
          selectorMembersComplete: true,
          selectorMemberOccurrences: new Map([[record, occurrences]]),
        },
      ],
    },
  };
  const resolve = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error("Invalid test reference");
    return resolveSelectorMemberReference(parsed.reference, lookup);
  };

  expect(resolve("card#modifier(body.-compact)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".body.-compact" } },
  });
  expect(resolve("card#modifier(.label.-compact)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".label.-compact" } },
  });
  expect(resolve("card#modifier(.-compact)")).toMatchObject({
    status: "resolved",
    candidate: { occurrence: { selector: ".-compact" } },
  });
  expect(resolve("card#modifier(body.-missing)")).toEqual({ status: "missing" });

  record.entry.parts.find((part) => part.name === "label")!.name = "body";

  expect(resolve("card#modifier(body.-compact)")).toMatchObject({ status: "ambiguous" });
});

test("renders structured references using safe consumer-side destinations", () => {
  const index = createIndex("/** @component card */ .card {}");
  const scope = { sources: [{ index }], complete: true, baseHref: "https://docs.example/ui" };
  const lookup = {
    workspace: { sources: [{ index, sourceKey: "card.css" }], complete: true },
    providers: new Map([["ui", scope]]),
  };
  const source = resolveProseLinks(
    '{@link source("card.css")::component:card | Card}',
    "plain",
    lookup,
  ).links[0];
  const provider = resolveProseLinks("{@link provider(ui)::component:card}", "plain", lookup)
    .links[0];
  const context = {
    baseHref: "/api",
    extension: ".md",
    providers: lookup.providers,
    destinations: {
      'source("card.css")::component:card': "forms/card",
      "provider(ui)::component:card": "widgets/card",
    },
  };

  expect(renderReference(source, context)).toEqual({ label: "Card", href: "/api/forms/card.md" });
  expect(renderReference(provider, context)).toEqual({
    label: "card",
    href: "https://docs.example/ui/widgets/card.md",
  });
  expect(renderReference({ ...source, status: "missing" }, context)).toEqual({ label: "Card" });
  expect(renderReference(provider, { ...context, providers: new Map() })).toEqual({
    label: "card",
  });
  expect(
    renderReference(provider, {
      ...context,
      providers: new Map([["ui", { ...scope, baseHref: "javascript:alert(1)" }]]),
    }),
  ).toEqual({ label: "card" });
  expect(renderReference({ ...source, target: { url: "javascript:alert(1)" } }, context)).toEqual({
    label: "Card",
  });
  expect(
    renderReference({ ...source, target: { url: "https://example.com/guide" } }, context),
  ).toEqual({ label: "Card", href: "https://example.com/guide" });
  expect(renderReference(source, { ...context, baseHref: "//example.com" })).toEqual({
    label: "Card",
  });

  const text = "😀 {@link card}";

  expect(
    mapProseReferences(
      text,
      [{ ...source, start: 3, end: text.length }],
      (s) => s,
      () => "link",
    ),
  ).toBe("😀 link");
  expect(() =>
    mapProseReferences(
      text,
      [{ ...source, start: Number.NaN, end: text.length }],
      (s) => s,
      () => "link",
    ),
  ).toThrow(/range/u);
});

test("associates duplicate prose only when its link interpretations agree", () => {
  const index = createIndex(`/** @component card
 * @part .icon - See {@link component:other}.
 */ .card {} .icon {}
/** @component other */ .other {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const { entry } = resolveEntryProseLinks(index.entries[0], () => lookup);
  const body = entry.prose?.[0];

  expect(linkedProseBody(entry, body?.text)).toBe(body);
  expect(linkedProseBody({ ...entry, prose: [body!, body!] }, body?.text)).toBe(body);
  expect(
    linkedProseBody({ ...entry, prose: [body!, { ...body!, mode: "plain" }] }, body?.text),
  ).toBeUndefined();
  expect(
    linkedProseBody({ ...entry, prose: [body!, { ...body!, links: [] }] }, body?.text),
  ).toBeUndefined();
  expect(
    linkedProseBody(
      {
        ...entry,
        prose: [
          body!,
          { ...body!, links: body!.links!.map((link) => ({ ...link, status: "missing" })) },
        ],
      },
      body?.text,
    ),
  ).toBeUndefined();
});

test("resolves prose links with source offsets and explicit incomplete or ambiguous results", () => {
  const first = createIndex(
    "/** @component card */ .card {}\n/** @component duplicate */ .duplicate {}",
  );
  const second = createIndex("/** @component duplicate */ .duplicate {}");
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        { index: first, sourceKey: "first.css" },
        { index: second, sourceKey: "second.css" },
      ],
    },
  };
  const text = [
    "😀 {@link card | A card} {@link duplicate} {@link absent}",
    '{@link url("https://example.com") | Guide}',
    "`{@link hidden}` {@link missing#bogus(x)}",
  ].join("\r\n");
  const result = resolveProseLinks(text, "markdown", lookup);

  expect(result.links.map((link) => link.status)).toEqual([
    "resolved",
    "ambiguous",
    "missing",
    "resolved",
  ]);
  expect(result.links.map((link) => link.label)).toEqual([
    "A card",
    "duplicate",
    "absent",
    "Guide",
  ]);
  expect(result.links.map((link) => text.slice(link.start, link.end))).toEqual([
    "{@link card | A card}",
    "{@link duplicate}",
    "{@link absent}",
    '{@link url("https://example.com") | Guide}',
  ]);
  expect(result.links[0].target).toEqual({
    scope: { kind: "source", sourceKey: "first.css" },
    kind: "component",
    name: "card",
  });
  expect(result.links[1].target).toEqual({
    scope: { kind: "workspace" },
    name: "duplicate",
  });
  expect(result.links[3].target).toEqual({ url: "https://example.com" });
  expect(result.invalid).toHaveLength(1);
  expect(text.slice(result.invalid[0].start, result.invalid[0].end)).toBe(
    "{@link missing#bogus(x)}",
  );
  expect(
    resolveProseLinks("{@link absent}", "plain", {
      ...lookup,
      workspace: { ...lookup.workspace, complete: false },
    }).links[0].status,
  ).toBe("unavailable");
});

test("resolves provider-qualified and typed member links without accepting unsafe URLs", () => {
  const provider = createIndex("/** @component card\n * @slot action - Action.\n */ .card {}");
  const lookup = {
    workspace: { complete: true, sources: [] },
    providers: new Map([
      [
        "ui",
        {
          complete: true,
          sources: [{ index: provider, sourceKey: "card.css", membersComplete: true }],
        },
      ],
    ]),
  };
  const result = resolveProseLinks(
    '{@link provider(ui)::component:card#slot(action)} {@link url("javascript:alert(1)") | Bad}',
    "plain",
    lookup,
  );

  expect(result.links).toHaveLength(1);
  expect(result.links[0]).toMatchObject({
    label: "action",
    status: "resolved",
    target: {
      scope: { kind: "provider", providerId: "ui", sourceKey: "card.css" },
      kind: "component",
      member: { kind: "slot" },
    },
  });
  expect(result.invalid.map((item) => item.error)).toEqual(["invalid-url"]);
});

test("reference resolution retains duplicates and distinguishes unavailable scopes", () => {
  const first = createIndex("/** @component button */ .button {}", { file: "a.css" });
  const second = createIndex("/** @component button */ .button {}", { file: "b.css" });
  const third = createIndex("/** @utility button */ .button {}", { file: "utility.css" });
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        { index: first, sourceKey: "a.css" },
        { index: second, sourceKey: "b.css" },
        { index: third, sourceKey: "utility.css" },
      ],
    },
    providers: new Map([
      ["ready", { complete: true, sources: [{ index: second, sourceKey: "a.css" }] }],
      ["failed", { complete: false, sources: [{ index: first, sourceKey: "a.css" }] }],
    ]),
  };
  const resolve = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return resolveRecordReference(parsed.reference, lookup);
  };

  expect(resolve("button")).toMatchObject({ status: "ambiguous", candidates: [{}, {}, {}] });
  expect(resolve("utility:button")).toMatchObject({
    status: "resolved",
    candidate: { sourceKey: "utility.css", record: { entry: { kind: "utility" } } },
  });
  expect(resolve('source("b.css")::component:button')).toMatchObject({
    status: "resolved",
    candidate: { sourceKey: "b.css" },
  });
  expect(resolve('provider(ready, "a.css")::component:button')).toMatchObject({
    status: "resolved",
    candidate: { providerId: "ready", sourceKey: "a.css" },
  });
  expect(resolve("provider(failed)::component:button")).toMatchObject({
    status: "unavailable",
    candidates: [{}],
  });
  expect(resolve("provider(absent)::component:button")).toEqual({
    status: "unavailable",
    candidates: [],
    reason: "unknown-provider",
    providerId: "absent",
  });

  const member = parseReference("provider(absent)::component:button#slot(label)");
  if (!member.ok) throw new Error(member.error);

  expect(resolveNamedMemberReference(member.reference, lookup)).toMatchObject({
    status: "unavailable",
    reason: "unknown-provider",
    providerId: "absent",
  });
  expect(resolveRecordReference(member.reference, { workspace: lookup.workspace })).toEqual({
    status: "unavailable",
    candidates: [],
  });
  expect(resolve("component:absent")).toEqual({ status: "missing" });
  expect(
    resolveRecordReference(
      { scope: { kind: "workspace" }, name: "button" },
      { workspace: { complete: false, sources: [{ index: first }] } },
    ),
  ).toMatchObject({ status: "unavailable", candidates: [{}] });
});

test("reference resolution doesn't overwrite duplicates within one index", () => {
  const base = createIndex("/** @component button */ .button {}").entries[0];
  const duplicate = indexFromEntries([base, { ...base }]);

  expect(
    resolveRecordReference(
      { scope: { kind: "workspace" }, name: "button" },
      { workspace: { complete: true, sources: [{ index: duplicate }] } },
    ),
  ).toMatchObject({ status: "ambiguous", candidates: [{}, {}] });
});

test("source-qualified resolution accounts for matching unkeyed inputs", () => {
  const keyed = createIndex("/** @component button */ .button {}");
  const unkeyed = createIndex("/** @component button */ .button {}");
  const other = createIndex("/** @component other */ .other {}");
  const reference = parseReference('source("a.css")::component:button');
  if (!reference.ok) throw new Error(reference.error);
  const resolve = (sources: Array<{ index: CssDocIndex; sourceKey?: string }>) =>
    resolveRecordReference(reference.reference, { workspace: { complete: true, sources } });

  expect(resolve([{ index: unkeyed }])).toMatchObject({
    status: "unavailable",
    candidates: [{}],
  });
  expect(resolve([{ index: keyed, sourceKey: "a.css" }, { index: unkeyed }])).toMatchObject({
    status: "unavailable",
    candidates: [{ sourceKey: "a.css" }, {}],
  });
  expect(resolve([{ index: other }])).toEqual({ status: "missing" });
  expect(resolve([{ index: keyed, sourceKey: "a.css" }, { index: other }])).toMatchObject({
    status: "resolved",
    candidate: { sourceKey: "a.css" },
  });

  const provider = parseReference('provider(ui, "a.css")::component:button');
  if (!provider.ok) throw new Error(provider.error);

  expect(
    resolveRecordReference(provider.reference, {
      workspace: { complete: true, sources: [] },
      providers: new Map([["ui", { complete: true, sources: [{ index: unkeyed }] }]]),
    }),
  ).toMatchObject({ status: "unavailable", candidates: [{ providerId: "ui" }] });
});

test("reference candidates retain occurrence availability and source order", () => {
  const index = createIndex(`/** @component button */ .button {}
/** @component button */ .button {}`);
  const [first, second] = index.records;
  const named: NamedMemberOccurrence[] = [{ kind: "slot", member: { name: "label" } }];
  const selectors: SelectorMemberOccurrence[] = [{ kind: "part", selector: ".icon" }];
  const result = resolveRecordReference(
    { scope: { kind: "workspace" }, name: "button" },
    {
      workspace: {
        complete: true,
        sources: [
          {
            index,
            sourceKey: "buttons.css",
            membersComplete: true,
            namedMemberOccurrences: new Map([[first, named]]),
            selectorMembersComplete: false,
            selectorMemberOccurrences: new Map([[second, selectors]]),
          },
        ],
      },
    },
  );

  expect(result).toMatchObject({
    status: "ambiguous",
    candidates: [
      {
        record: first,
        sourceKey: "buttons.css",
        membersComplete: true,
        namedMembersAvailable: true,
        namedMemberOccurrences: named,
        selectorMembersComplete: false,
      },
      {
        record: second,
        sourceKey: "buttons.css",
        membersComplete: true,
        namedMembersAvailable: false,
        selectorMemberOccurrences: selectors,
        selectorMembersComplete: false,
      },
    ],
  });

  if (result.status !== "ambiguous") throw new Error("Expected ambiguous records");

  expect(result.candidates[0]).not.toHaveProperty("selectorMemberOccurrences");
  expect(result.candidates[1]).not.toHaveProperty("namedMemberOccurrences");
});

test("private-link projection resolves visibility in the original lookup context", () => {
  const privateIndex = createIndex(`/** @component secret {@private} */ .secret {}`);
  const publicIndex = createIndex(`/** @component secret */ .secret {}`);
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        { index: privateIndex, sourceKey: "private.css" },
        { index: publicIndex, sourceKey: "public.css" },
      ],
    },
    providers: new Map([
      ["failed", { complete: false, sources: [{ index: privateIndex, sourceKey: "private.css" }] }],
    ]),
  };
  const resolve = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return referenceVisibility(parsed.reference, lookup);
  };

  expect(resolve('source("private.css")::component:secret')).toBe("private");
  expect(resolve('source("public.css")::component:secret')).toBe("public");
  expect(resolve("secret")).toBe("unavailable");
  expect(resolve("missing")).toBe("unavailable");
  expect(resolve("provider(failed)::component:secret")).toBe("unavailable");
  expect(resolve('source("private.css")::component:secret#slot()')).toBe("unavailable");

  const text = [
    '{@link source("private.css")::component:secret | *Label*}',
    '{@link source("private.css")::component:secret}',
    '{@link source("public.css")::component:secret}',
    '`{@link source("private.css")::component:secret}`',
  ].join(" ");
  const projection = projectPrivateLinksInLookup(text, "markdown", lookup);

  expect(projection.unavailable).toBe(false);
  expect(projection.fragments.filter((fragment) => fragment.kind === "literal")).toEqual([
    { kind: "literal", text: "*Label*" },
    { kind: "literal", text: "reference" },
  ]);
  expect(
    projection.fragments
      .filter((fragment) => fragment.kind === "prose")
      .map((f) => f.text)
      .join(""),
  ).toContain('{@link source("public.css")::component:secret}');
  expect(projectPrivateLinksInLookup("{@link secret}", "markdown", lookup).unavailable).toBe(true);

  const incomplete = projectPrivateLinksInLookup(
    '{@link source("private.css")::component:secret | Hidden}',
    "plain",
    { workspace: { ...lookup.workspace, complete: false } },
  );

  expect(incomplete.unavailable).toBe(true);
  expect(incomplete.fragments).toEqual([
    { kind: "prose", text: '{@link source("private.css")::component:secret | Hidden}' },
  ]);
});

test("member link visibility requires a complete and uniquely resolved member", () => {
  const index = createIndex(`/** @component secret {@private} */
@scope (.secret) { @media (width > 30px) { .secret {} } }`);
  const record = index.records[0];
  const named: NamedMemberOccurrence[] = [{ kind: "slot", member: { name: "label" } }];
  const selectors: SelectorMemberOccurrence[] = [{ kind: "part", selector: ".icon" }];
  const source = {
    index,
    membersComplete: true,
    namedMemberOccurrences: new Map([[record, named]]),
    selectorMembersComplete: true,
    selectorMemberOccurrences: new Map([[record, selectors]]),
  };
  const lookup = { workspace: { complete: true, sources: [source] } };
  for (const text of [
    "secret#slot(label)",
    "secret#part(.icon)",
    "secret#scope((.secret))",
    "secret#media((width > 30px))",
  ]) {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);

    expect(referenceVisibility(parsed.reference, lookup)).toBe("private");
  }
  const missing = parseReference("secret#slot(missing)");
  if (!missing.ok) throw new Error(missing.error);

  expect(referenceVisibility(missing.reference, lookup)).toBe("unavailable");
});

test("named member resolution uses CSS identifiers and preserves duplicates", () => {
  const base = createIndex("/** @component button */ .button {}").entries[0];
  const record = {
    ...base,
    shadowParts: [{ name: "label" }],
    slots: [{ name: "" }, { name: String.raw`name\ ` }],
    cssPropertiesDeclared: [{ name: "--accent" }],
    cssPropertiesConsumed: [{ name: "--token" }],
    functions: [{ name: "--scale", parameters: [] }],
    animations: [{ name: "fade-in" }],
    layers: [{ name: "components.forms" }],
  };
  const lookup = (complete = true) => ({
    workspace: {
      complete: true,
      sources: [{ index: indexFromEntries([record]), membersComplete: complete }],
    },
  });
  const resolve = (text: string, complete = true) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return resolveNamedMemberReference(parsed.reference, lookup(complete));
  };
  for (const reference of [
    String.raw`button#csspart(lab\65 l)`,
    "button#slot()",
    "button#slot( /* default slot */ )",
    String.raw`button#slot(name\ )`,
    "button#property(--accent)",
    "button#token(--token)",
    "button#function(--scale)",
    "button#keyframes(fade-in)",
    "button#layer(components.forms)",
  ]) {
    expect(resolve(reference)).toMatchObject({ status: "resolved" });
  }

  expect(resolve("button#property(accent)")).toEqual({ status: "invalid-subject" });
  expect(resolve("button#slot(two words)")).toEqual({ status: "invalid-subject" });
  expect(resolve(String.raw`button#layer(components\.forms)`)).toEqual({ status: "missing" });
  expect(resolve("button#csspart(label)", false)).toMatchObject({ status: "unavailable" });
  expect(resolve("button#modifier(.button--quiet)")).toMatchObject({ status: "unavailable" });

  const duplicate = indexFromEntries([{ ...record, slots: [{ name: "" }, { name: "" }] }]);
  const parsed = parseReference("button#slot()");
  if (!parsed.ok) throw new Error(parsed.error);

  expect(
    resolveNamedMemberReference(parsed.reference, {
      workspace: { complete: true, sources: [{ index: duplicate, membersComplete: true }] },
    }),
  ).toMatchObject({ status: "ambiguous", candidates: [{}, {}] });
});

test("named member resolution uses pre-deduplication occurrences and their spans", () => {
  const index = createIndex("/** @component button */ .button {}");
  const record = index.records[0];
  const first = { start: { line: 2, column: 1 }, end: { line: 2, column: 8 } };
  const second = { start: { line: 5, column: 1 }, end: { line: 5, column: 8 } };
  const occurrences: NamedMemberOccurrence[] = [
    { kind: "slot", member: { name: "label" }, span: first },
    { kind: "slot", member: { name: "label" }, span: second },
    { kind: "csspart", member: { name: "label" }, span: second },
  ];
  const lookup = (items: ReadonlyMap<typeof record, readonly NamedMemberOccurrence[]>) => ({
    workspace: {
      complete: true,
      sources: [
        { index, sourceKey: "buttons.css", membersComplete: true, namedMemberOccurrences: items },
      ],
    },
  });
  const resolve = (text: string, items = new Map([[record, occurrences]])) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return resolveNamedMemberReference(parsed.reference, lookup(items));
  };

  expect(resolve("button#slot(label)")).toMatchObject({
    status: "ambiguous",
    stage: "member",
    candidates: [
      { span: first, record: { sourceKey: "buttons.css" } },
      { span: second, record: { sourceKey: "buttons.css" } },
    ],
  });
  expect(resolve("button#csspart(label)")).toMatchObject({
    status: "resolved",
    candidate: { span: second },
  });
  expect(resolve("button#slot(missing)")).toEqual({ status: "missing" });
  expect(resolve("button#slot(label)", new Map())).toMatchObject({ status: "unavailable" });
  expect(resolve("button#slot(label)", new Map([[record, []]]))).toEqual({ status: "missing" });
  expect(record.entry.slots).toEqual([]);
});

test("indexes selector header tags without interpreting CSS string contents as tags", () => {
  const index = createIndex(`/** @component card - Card.
 * @part [data-label="{@unknown hidden}"] {@as label} - See {@unknown prose}.
 */ .card {}
.card [data-label="{@unknown hidden}"] {}`);
  const tag = index.records[0].authoredDocTags?.find(({ name }) => name === "part");

  expect(tag?.headerMetadata.map(({ tag: name }) => name)).toEqual(["as"]);
  expect(
    tag?.headerText.slice(tag.headerMetadata[0].nameEnd, tag.headerMetadata[0].end - 1).trim(),
  ).toBe("label");
  expect(tag?.inlineTagCandidates.map(({ name }) => name)).toEqual(["as", "unknown"]);
});

test("selector members match CSS identities against complete original occurrences", () => {
  const index = createIndex("/** @component button */ .button {}");
  const record = index.records[0];
  const span = { start: { line: 2, column: 1 }, end: { line: 2, column: 10 } };
  const occurrences: SelectorMemberOccurrence[] = [
    { kind: "modifier", selector: ".button--busy", span },
    { kind: "part", selector: '[data-slot="action"]', span },
    { kind: "part", selector: '[data-kind="Action" i]' },
    { kind: "part", selector: ":is(.icon, [data-slot='action,close'])" },
    { kind: "part", selector: ".shell > .icon" },
    { kind: "wrapper", selector: ".shell" },
    { kind: "state", selector: ":state(open)" },
    { kind: "pseudo-element", selector: "::before" },
    { kind: "pseudo-element", selector: "::É" },
    { kind: "part", selector: ".duplicate", span },
    { kind: "part", selector: ".duplicate" },
  ];
  const resolve = (
    text: string,
    selectorMemberOccurrences: ReadonlyMap<
      typeof record,
      readonly SelectorMemberOccurrence[]
    > = new Map([[record, occurrences]]),
    selectorMembersComplete = true,
  ) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return resolveSelectorMemberReference(parsed.reference, {
      workspace: {
        complete: true,
        sources: [
          { index, sourceKey: "buttons.css", selectorMembersComplete, selectorMemberOccurrences },
        ],
      },
    });
  };
  for (const reference of [
    String.raw`button#modifier(.button--b\75 sy)`,
    "button#part([data-slot=action])",
    "button#part([data-kind=ACTION I])",
    `button#part(:is(.icon,[data-slot="action,close"]))`,
    "button#part(.shell/* gap */ > .icon)",
    "button#wrapper(.shell)",
    String.raw`button#state(:state(\6f pen))`,
    "button#pseudo-element(::BEFORE)",
  ]) {
    expect(resolve(reference)).toMatchObject({ status: "resolved" });
  }

  expect(resolve("button#modifier(.button--busy)")).toMatchObject({
    candidate: { occurrence: { span }, record: { sourceKey: "buttons.css" } },
  });
  expect(resolve("button#part(.duplicate)")).toMatchObject({
    status: "ambiguous",
    stage: "member",
    candidates: [{ occurrence: { span } }, {}],
  });
  expect(resolve("button#part(.missing)")).toEqual({ status: "missing" });
  expect(resolve("button#pseudo-element(::é)")).toEqual({ status: "missing" });
  expect(resolve("button#part(.shell .icon)")).toEqual({ status: "missing" });
  expect(resolve("button#part(.icon, .other)")).toEqual({ status: "invalid-subject" });
  expect(resolve("button#state(:state(open hidden))")).toEqual({ status: "invalid-subject" });
  expect(resolve("button#pseudo-element(.icon)")).toEqual({ status: "invalid-subject" });
  expect(resolve("button#part(.icon)", new Map())).toMatchObject({ status: "unavailable" });
  expect(resolve("button#part(.icon)", new Map([[record, occurrences]]), false)).toMatchObject({
    status: "unavailable",
  });
  expect(resolve("button#part(.missing)", new Map([[record, []]]))).toEqual({ status: "missing" });
  expect(resolve("button#part(svg|button)")).toMatchObject({ status: "unavailable" });
  expect(
    resolve(
      "button#part(.missing)",
      new Map([[record, [{ kind: "part", selector: ":foo(bar)" }]]]),
    ),
  ).toMatchObject({ status: "unavailable" });
});

test("resolves prose links for each selector-backed member kind", () => {
  const links = [
    "button#modifier(.button--busy)",
    "button#part(.icon)",
    "button#wrapper(.shell)",
    "button#state(:state(open))",
    "button#pseudo-element(::before)",
  ];
  const index = createIndex(
    `/** @component button - ${links.map((link) => `{@link ${link}}`).join(" ")} */ .button {}`,
  );
  const occurrences: SelectorMemberOccurrence[] = [
    { kind: "modifier", selector: ".button--busy" },
    { kind: "part", selector: ".icon" },
    { kind: "wrapper", selector: ".shell" },
    { kind: "state", selector: ":state(open)" },
    { kind: "pseudo-element", selector: "::before" },
  ];
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        {
          index,
          selectorMembersComplete: true,
          selectorMemberOccurrences: new Map([[index.records[0], occurrences]]),
        },
      ],
    },
  };
  const { entry } = resolveEntryProseLinks(index.entries[0], () => lookup);

  expect(entry.prose?.[0]?.links?.map((link) => link.status)).toEqual(links.map(() => "resolved"));
});

test("reference resolution reflects changes to retained occurrence text", () => {
  const index = createIndex(`/** @component card */
@media (width > 10px) { .card {} }
.card {}`);
  const record = index.records[0];
  const occurrence = record.mediaOccurrences?.[0];
  if (!occurrence) throw new Error("Missing media occurrence");
  const selector: SelectorMemberOccurrence = { kind: "part", selector: ".old" };
  const lookup = {
    workspace: {
      complete: true,
      sources: [
        {
          index,
          selectorMembersComplete: true,
          selectorMemberOccurrences: new Map([[record, [selector]]]),
        },
      ],
    },
  };
  const reference = (text: string) => {
    const parsed = parseReference(text);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.reference;
  };
  const media = reference("card#media((width > 10px))");
  const part = reference("card#part(.old)");

  expect(resolveMediaMemberReference(media, lookup).status).toBe("resolved");
  expect(resolveSelectorMemberReference(part, lookup).status).toBe("resolved");

  occurrence.prelude = "(width > 20px)";
  selector.selector = ".new";

  expect(resolveMediaMemberReference(media, lookup).status).toBe("missing");
  expect(resolveSelectorMemberReference(part, lookup).status).toBe("missing");
});
