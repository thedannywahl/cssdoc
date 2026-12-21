import {
  CssDocConfiguration,
  CssDocTagDefinition,
  mergeInheritedEntry,
  parseCssDocs,
  toJson,
} from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  createIndex,
  projectPublicSnapshot,
  projectRenderSnapshot,
  resolveEntryProseLinks,
} from "../src/index.ts";
import { projectPublicModel } from "../src/public-model.ts";

test("rejects forged typed values before public model projection", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high"] },
      },
    }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "internal", syntaxKind: "inline", aliasFor: "private" }),
  );
  const entries = parseCssDocs("/** @component button\n * @priority high\n */ .button {}", {
    configuration,
  });
  const occurrence = entries[0].customBlockData!.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.value = "forged";

  expect(() => projectPublicSnapshot(entries)).toThrow("does not match its declaration");
  expect(() => projectPublicSnapshot(entries, { includePrivate: true })).toThrow(
    "does not match its declaration",
  );
  expect(() => projectRenderSnapshot(entries, { includePrivate: true })).toThrow(
    "does not match its declaration",
  );
});

test("does not publish a forged public flag on private or ambiguous custom-block metadata", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "internal", syntaxKind: "inline", aliasFor: "private" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      allowMultiple: true,
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const entries = parseCssDocs(
    `/** @component button
 * @priority hidden {@private} - Secret one.
 * @priority hidden {@internal} - Secret two.
 * @priority hidden {@unknown} - Secret three.
 * @priority "{@private}" - Quoted value.
 */ .button {}`,
    { configuration },
  );
  for (const occurrence of entries[0].customBlockData!.occurrences) occurrence.private = false;

  for (const options of [{ configuration }]) {
    const [projected] = projectPublicSnapshot(entries, options);

    expect(projected.customBlockData?.occurrences?.length).toBeGreaterThan(0);
    expect(
      projected.customBlockData?.occurrences.map((occurrence) =>
        occurrence.state === "valid" ? occurrence.value : undefined,
      ),
    ).toContain("{@private}");
    expect(JSON.stringify(projected)).not.toContain("Secret");
  }
});

test("does not publish private metadata from legacy custom blocks", () => {
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.customBlocks = {
    note: [
      "{@private} - Secret.",
      "{@unknown} - Ambiguous.",
      '"{@private}" - Quoted.',
      "- Prose with {@private}.",
    ],
    secret: ["{@private} - Hidden."],
  };

  expect(() => projectPublicSnapshot([entry])).toThrow("supply its active configuration");

  const [projected] = projectPublicSnapshot([entry], { configuration: new CssDocConfiguration() });

  expect(projected.customBlocks?.note).toEqual([
    "{@unknown} - Ambiguous.",
    '"{@private}" - Quoted.',
    "- Prose with {@private}.",
  ]);
  expect(projected.customBlocks).not.toHaveProperty("secret");

  entry.customBlocks = { secret: ["{@private} - Hidden."] };

  expect(projectPublicSnapshot([entry])[0].customBlocks).toBeUndefined();
});

test("projects custom block prose and drops typed values containing private links", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      allowMultiple: true,
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const entries = parseCssDocs(
    `/** @component button
 * @priority high - See {@link secret | details}.
 * @priority low {@private} - Private text.
 * @priority "{@link secret | details}" - Value contains a private link.
 */ .button {}
/** @component secret {@private} */ .secret {}`,
    { configuration },
  );
  const original = structuredClone(entries);
  const [projected] = projectPublicSnapshot(entries, { configuration });
  const occurrences = projected.customBlockData?.occurrences;

  expect(entries).toEqual(original);
  expect(occurrences).toHaveLength(2);
  expect(occurrences?.[0]).toMatchObject({
    state: "valid",
    value: "high",
    prose: "See details.",
  });
  expect(projected.customBlocks?.priority).toEqual([
    occurrences?.[0].rawText,
    occurrences?.[1].rawText,
  ]);
  expect(JSON.stringify(projected.customBlockData)).not.toContain("secret");
  expect(() => projectPublicSnapshot([projected], { configuration })).not.toThrow();

  entries[0].customBlockData!.occurrences = [entries[0].customBlockData!.occurrences[2]];
  const [empty] = projectPublicSnapshot(entries, { configuration });

  expect(empty.customBlockData?.occurrences).toHaveLength(1);
  expect(empty.customBlocks?.priority).toHaveLength(1);
});

test("fails closed without custom inline aliases and redacts chained private links when configured", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "reference", syntaxKind: "inline", aliasFor: "link" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "refalias", syntaxKind: "inline", aliasFor: "reference" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
  );
  const entries = parseCssDocs(
    `/** @component button
 * @priority true - See {@refalias secret | detail}.
 */ .button {}
/** @component secret {@private} */ .secret {}`,
    { configuration },
  );

  expect(() => projectPublicSnapshot(entries)).toThrow("supply its active configuration");

  const [projected] = projectPublicSnapshot(entries, { configuration });

  expect(JSON.stringify(projected)).not.toContain("secret");
  expect(projected.customBlockData?.occurrences[0]).toMatchObject({
    prose: "See detail.",
  });

  const malformed = parseCssDocs(
    "/** @component button\n * @priority true - See {@link secret\n */ .button {}",
    { configuration },
  );

  expect(() => projectPublicSnapshot(malformed, { configuration })).toThrow("correct its syntax");
});

test("preserves unknown inline prose with a supplied vocabulary and ignores code examples", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(new CssDocTagDefinition({ tagName: "note", syntaxKind: "block" }));
  const entries = parseCssDocs(
    "/** @component button\n * @note - Text {@unknown value} and `{@link secret}`.\n */ .button {}",
    { configuration },
  );
  const [projected] = projectPublicSnapshot(entries, { configuration });

  expect(projected.customBlocks?.note).toEqual(["- Text {@unknown value} and `{@link secret}`."]);
});

test("checks typed value and prose independently of the stored raw text", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "refalias", syntaxKind: "inline", aliasFor: "link" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "string" },
      },
    }),
  );
  const [entry] = parseCssDocs(
    '/** @component button\n * @priority "{@refalias secret | label}" - Text.\n */ .button {}',
    { configuration },
  );
  const occurrence = entry.customBlockData!.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.rawText = "safe";

  expect(() => projectPublicSnapshot([entry])).toThrow("supply its active configuration");
  expect(
    projectPublicSnapshot([entry], { configuration })[0].customBlockData?.occurrences,
  ).toHaveLength(1);

  occurrence.rawValue = "safe";
  occurrence.value = "safe";
  occurrence.prose = "{@refalias secret | label}";

  expect(() => projectPublicSnapshot([entry])).toThrow("supply its active configuration");

  const [projected] = projectPublicSnapshot([entry], { configuration });

  expect(projected.customBlockData?.occurrences[0]).toMatchObject({ prose: "label" });
  expect(JSON.stringify(projected)).not.toContain("secret");
});

test("projects composed properties only when every origin is uniquely public", () => {
  const [owner, visible, hidden] = parseCssDocs(
    `/** @component card */ .card {}
/** @component shared */ .shared {}
/** @component secret {@private} */ .secret {}`,
    { fileName: "components.css" },
  );
  const target = (name: string) => ({
    name,
    kind: "component" as const,
    sourceKey: "components.css",
  });
  owner.cssPropertiesDeclared = [
    { name: "--own" },
    { name: "--visible", composedFrom: [target("shared")] },
    { name: "--hidden", composedFrom: [target("shared"), target("secret")] },
    { name: "--unknown", composedFrom: [target("missing")] },
  ];
  const entries = [owner, visible, hidden];

  expect(projectPublicSnapshot(entries)[0].cssPropertiesDeclared.map(({ name }) => name)).toEqual([
    "--own",
    "--visible",
  ]);
  expect(JSON.stringify(projectPublicSnapshot(entries))).not.toContain("secret");
  expect(
    projectPublicSnapshot(entries, { includePrivate: true })[0].cssPropertiesDeclared,
  ).toHaveLength(4);
  expect(toJson(entries)).toContain('"name": "--visible"');
  expect(toJson(entries)).not.toContain('"name": "--hidden"');
  expect(projectPublicSnapshot([owner, visible, hidden, visible])[0].cssPropertiesDeclared).toEqual(
    [{ name: "--own" }],
  );
});

test("projects selector contexts only for uniquely resolved public targets", () => {
  const [owner, visible, hidden] = parseCssDocs(
    `/** @component card */ .card {}
/** @component visible */ .visible {}
/** @component secret {@private} */ .secret {}`,
    { fileName: "components.css" },
  );
  owner.selectorContexts = ["visible", "secret", "missing"].map((name) => ({
    target: { name, kind: "component", sourceKey: "components.css" },
    start: 5,
    end: 15,
  }));
  const [publicOwner] = projectPublicSnapshot([owner, visible, hidden]);

  expect(publicOwner.selectorContexts?.map(({ target }) => target.name)).toEqual(["visible"]);
  expect(JSON.stringify(publicOwner)).not.toContain("secret");
  expect(
    projectPublicSnapshot([owner, visible, hidden, visible])[0].selectorContexts,
  ).toBeUndefined();
  expect(
    projectPublicSnapshot([owner, visible, hidden], { includePrivate: true })[0].selectorContexts,
  ).toHaveLength(3);

  owner.selectorContexts[0].target.sourceKey = "";

  expect(projectPublicSnapshot([owner, visible, hidden])[0].selectorContexts).toBeUndefined();

  owner.selectorContexts[0].target.sourceKey = "components.css";
  owner.selectorContexts[0].target.providerId = "";

  expect(projectPublicSnapshot([owner, visible, hidden])[0].selectorContexts).toBeUndefined();
});

test("reconciles membership for closed public snapshots", () => {
  const entries = parseCssDocs(`/** @component parent
 * @member child {@restricted}
 */ .parent {}
/** @component child */ .child {}
/** @component parent.item */ .parent-item {}`);
  const projected = projectPublicSnapshot(entries);

  expect(projected.find((entry) => entry.name === "child")?.membership).toMatchObject({
    status: "resolved",
    parent: { name: "parent" },
    restricted: true,
    implied: false,
  });
  expect(projected.find((entry) => entry.name === "parent.item")?.membership).toMatchObject({
    status: "resolved",
    parent: { name: "parent" },
    implied: true,
  });
  expect(
    projectPublicSnapshot(entries, { includePrivate: true }).find((entry) => entry.name === "child")
      ?.membership,
  ).toMatchObject({ status: "resolved", restricted: true });
});

test("reconciles missing outcomes in mixed snapshots without changing selected edges", () => {
  const entries = parseCssDocs(`/** @component parent
 * @member child
 */ .parent {}
/** @component child */ .child {}
/** @component selected */ .selected {}`);
  entries[2].membership = { status: "unresolved", reason: "conflict" };
  const projected = projectPublicSnapshot(entries, { includePrivate: true });

  expect(projected[1].membership).toMatchObject({
    status: "resolved",
    parent: { name: "parent" },
  });
  expect(projected[2].membership).toEqual({ status: "unresolved", reason: "conflict" });
});

test("uses each entry's supplied membership scope", () => {
  const first = createIndex(`/** @component first
 * @member one
 */ .first {}
/** @component one */ .one {}`);
  const second = createIndex(`/** @component second
 * @member two
 */ .second {}
/** @component two */ .two {}`);
  const firstScope = { complete: true, sources: [{ index: first }] };
  const secondScope = { complete: true, sources: [{ index: second }] };
  const projected = projectPublicSnapshot([...first.entries, ...second.entries], {
    includePrivate: true,
    lookupFor: ({ entry }) => ({
      workspace: first.entries.includes(entry) ? firstScope : secondScope,
    }),
  });

  expect(projected.find((entry) => entry.name === "one")?.membership).toMatchObject({
    status: "resolved",
    parent: { name: "first" },
  });
  expect(projected.find((entry) => entry.name === "two")?.membership).toMatchObject({
    status: "resolved",
    parent: { name: "second" },
  });
});

test("projects resolved parent identity only when its kind and source are public", () => {
  const [child, utility] = parseCssDocs(`/** @component child */ .child {}
/** @utility parent */ .parent {}`);
  child.membership = {
    status: "resolved",
    parent: { name: "parent", kind: "component" },
    restricted: false,
    implied: false,
    reciprocal: false,
    missingReciprocity: false,
    conflict: false,
    restrictionMismatch: false,
  };

  expect(projectPublicSnapshot([child, utility])[0].membership).toBeUndefined();

  child.membership.parent.kind = "utility";

  expect(projectPublicSnapshot([child, utility])[0].membership?.status).toBe("resolved");
});

test("redacts private deprecation replacement identities without dropping guidance", () => {
  const entries = parseCssDocs(`/** @component card
 * @deprecated secret - Choose a supported card.
 */ .card {}
/** @component secret {@private} */ .secret {}`);
  const [entry] = projectPublicSnapshot(entries);

  expect(entry.deprecated).toBe("Choose a supported card.");
  expect(entry.deprecatedReplacement).toBeUndefined();
  expect(entry.prose?.find(({ tag }) => tag === "deprecated")?.header).toBe("@deprecated");
  expect(JSON.stringify(entry)).not.toContain("secret");
});

test("keeps a public replacement and suppresses inherited private deprecation metadata", () => {
  const entries = parseCssDocs(`/** @component public */ .public {}
/** @component old
 * @deprecated public - Migrate.
 */ .old {}
/** @component secret {@private}
 * @deprecated public - Internal guidance.
 */ .secret {}
/** @component child
 * @extends secret
 */ .child {}`);
  const projected = projectPublicSnapshot(entries);

  expect(projected.find(({ name }) => name === "old")).toMatchObject({
    deprecated: "Migrate.",
    deprecatedReplacement: "public",
  });

  const child = projected.find(({ name }) => name === "child")!;

  expect(child.deprecated).toBeUndefined();
  expect(child.deprecatedReplacement).toBeUndefined();
});

test("removes relationships to internal targets and their source-preserved headers", () => {
  const entries = parseCssDocs(`/** @component parent
 * @related secret - Secret relation.
 * @related public - Public relation.
 * @member secret, public
 */
.parent {}
/** @component secret {@private} */ .secret {}
/** @component public */ .public {}
/** @component child
 * @memberOf secret
 */ .child {}`);

  const projected = projectPublicSnapshot(entries);
  const parent = projected.find((entry) => entry.name === "parent")!;
  const child = projected.find((entry) => entry.name === "child")!;

  expect(parent.related.map(({ name }) => name)).toEqual(["public"]);
  expect(parent.members).toEqual(["public"]);
  expect(parent.memberDeclarations?.map(({ name }) => name)).toEqual(["public"]);
  expect(child.memberOf).toBeUndefined();
  expect(JSON.stringify(projected)).not.toContain("secret");
  expect(
    projectPublicSnapshot(entries, { includeInternal: true }).find(
      (entry) => entry.name === "parent",
    )?.members,
  ).toContain("secret");
});

test("does not expose private qualified membership targets in prose headers", () => {
  const entries = parseCssDocs(`/** @component parent
 * @member component:secret - Internal member.
 */ .parent {}
/** @component secret {@private} */ .secret {}
/** @component child
 * @memberOf component:secret - Internal parent.
 */ .child {}`);
  const output = JSON.stringify(projectPublicSnapshot(entries));

  expect(output).not.toContain("secret");
});

test("redacts private targets in conflicting child membership declarations", () => {
  const entries = parseCssDocs(`/** @component child
 * @memberOf visible - Public parent.
 * @memberOf secret - Internal parent.
 */ .child {}
/** @component visible */ .visible {}
/** @component secret {@private} */ .secret {}`);
  const child = projectPublicSnapshot(entries).find((entry) => entry.name === "child")!;

  expect(child.memberOf).toBeUndefined();
  expect(child.memberOfDeclarations).toEqual([{ component: "visible", private: false }]);
  expect(JSON.stringify(child)).not.toContain("secret");
  expect(
    projectPublicSnapshot(entries, { includeInternal: true })[0].memberOfDeclarations,
  ).toHaveLength(2);
});

test("doesn't expose ambiguous or unavailable relationship targets", () => {
  const [parent, publicTarget, privateTarget] = parseCssDocs(`/** @component parent
 * @related duplicate - Related.
 * @member duplicate
 */ .parent {}
/** @component duplicate */ .duplicate {}
/** @component duplicate {@private} */ .duplicate {}`);
  const [ambiguous] = projectPublicSnapshot([parent, publicTarget, privateTarget]);

  expect(ambiguous.related).toEqual([]);
  expect(ambiguous.members).toEqual([]);
  expect(JSON.stringify(ambiguous)).not.toContain("duplicate");

  const [publicAmbiguous] = projectPublicSnapshot([parent, publicTarget, { ...publicTarget }]);

  expect(publicAmbiguous.related.map(({ name }) => name)).toEqual(["duplicate"]);

  const [missing] = projectPublicSnapshot([parent]);

  expect(missing.related.map(({ name }) => name)).toEqual(["duplicate"]);

  const [unavailable] = projectPublicModel([parent], {
    lookupFor: () => ({ workspace: { complete: false, sources: [] } }),
  });

  expect(unavailable.related).toEqual([]);
  expect(unavailable.members).toEqual([]);
  expect(JSON.stringify(unavailable)).not.toContain("duplicate");
});

test("resolves source-qualified snapshot links against their own source, including private targets", () => {
  const [reader] = parseCssDocs(
    `/** @component reader - {@link source("public.css")::component:shared} and {@link source("private.css")::component:shared | restricted}. */ .reader {}`,
    { fileName: "reader.css" },
  );
  const [publicTarget] = parseCssDocs("/** @component shared */ .shared {}", {
    fileName: "public.css",
  });
  const [privateTarget] = parseCssDocs("/** @component shared {@private} */ .shared {}", {
    fileName: "private.css",
  });
  const [projected] = projectPublicSnapshot([reader, publicTarget, privateTarget]);
  const body = projected.prose?.find((item) => item.field === "summary");

  expect(body?.text).toBe('{@link source("public.css")::component:shared} and restricted. ');
  expect(body?.links).toMatchObject([
    { status: "resolved", target: { scope: { kind: "source", sourceKey: "public.css" } } },
  ]);
  expect(JSON.stringify(projected)).not.toContain("private.css");
});

test("projects local and inherited fields in their own reference scopes", () => {
  const project = createIndex(`/** @component base
 * @remarks - Base {@link secret | detail}.
 * @example - Example {@link secret | detail}.
 */
.base {}
/** @component child - Local {@link secret | detail}.
 * @extends base
 */
.child {}`);
  const local = createIndex("/** @component secret */ .secret {}");
  const origin = createIndex("/** @component secret {@private} */ .secret {}");
  const child = project.entries.find((entry) => entry.name === "child")!;
  const [projected] = projectPublicModel([child], {
    lookupFor: ({ inheritedFrom }) => ({
      workspace: {
        complete: true,
        sources: [{ index: inheritedFrom === "base" ? origin : local }],
      },
    }),
  });

  expect(projected.summary).toBe("Local {@link secret | detail}.");
  expect(projected.remarks).toBe("Base detail.");
  expect(projected.examples.map((example) => example.text)).toEqual(["Example detail."]);
  expect(projected.prose?.find((body) => body.field === "summary")?.text).toBe(
    "Local {@link secret | detail}.",
  );
});

test("projects identical single-value prose using each field's own mode", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ tags: { component: "plain", remarks: "markdown" } });
  const text = "`{@link secret | detail}`";
  const [entry] = parseCssDocs(
    `/** @component reader - ${text}\n * @remarks - ${text}\n */ .reader {}`,
    { configuration },
  );
  const summary = entry.prose?.find((body) => body.field === "summary");
  const remarks = entry.prose?.find((body) => body.field === "remarks");

  expect(summary?.mode).toBe("plain");
  expect(remarks?.mode).toBe("markdown");

  const secret = createIndex("/** @component secret {@private} */ .secret {}");
  const [projected] = projectPublicModel([entry], {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index: secret }] } }),
  });

  expect(projected.summary).toBe("`detail`");
  expect(projected.remarks).toBe(text);
});

test("passes provider identity through transitive inherited prose projection", () => {
  const [base, middle, leaf] = parseCssDocs(
    `/** @component base - See {@link secret | detail}.
 * @example - Example {@link secret | detail}.
 */ .base {}
 /** @component middle */ .middle {}
 /** @component leaf */ .leaf {}`,
    { fileName: "base.css", deferInheritance: true },
  );
  const config = new CssDocConfiguration();
  const inherited = mergeInheritedEntry(middle, base, config, "ui");
  const child = mergeInheritedEntry(leaf, inherited, config);
  const workspace = createIndex("/** @component secret */ .secret {}");
  const provider = createIndex("/** @component secret {@private} */ .secret {}");
  const contexts: string[] = [];
  const [projected] = projectPublicModel([child], {
    lookupFor: ({ inheritedFromProvider }) => {
      if (inheritedFromProvider) contexts.push(inheritedFromProvider);
      return {
        workspace: {
          complete: true,
          sources: [{ index: inheritedFromProvider === "ui" ? provider : workspace }],
        },
      };
    },
  });

  expect(projected.summary).toBe("See detail.");
  expect(projected.examples[0].text).toBe("Example detail.");
  expect(contexts).toContain("ui");

  const [unavailable] = projectPublicSnapshot([child, ...workspace.entries]);

  expect(unavailable.summary).toBe("See detail.");
  expect(JSON.stringify(unavailable)).not.toContain("secret");
  expect(() => mergeInheritedEntry(leaf, inherited, config, "outer")).toThrow(
    'Cannot rebase inherited provider provenance from "ui" through "outer".',
  );
});

test("doesn't expose unresolved structured link targets in public prose", () => {
  const [entry] = parseCssDocs(
    "/** @component button - See {@link secret | detail}.\n * @example - {@link secret | detail}\n */ .button {}",
  );
  const body = entry.prose?.find((item) => item.field === "summary");
  const example = entry.examples[0]?.prose;
  if (!body || !example) throw new Error("Missing prose");
  const link = {
    start: 4,
    end: 27,
    label: "detail",
    target: { scope: { kind: "workspace" as const }, name: "secret" },
    status: "resolved" as const,
  };
  body.links = [link];
  example.links = [link];
  const secret = createIndex("/** @component secret {@private} */ .secret {}");
  const [projected] = projectPublicModel([entry], {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index: secret }] } }),
  });

  expect(projected.summary).toBe("See detail.");
  expect(projected.prose?.find((item) => item.field === "summary")?.links).toEqual([]);
  expect(projected.examples[0]?.prose?.links).toEqual([]);
});

test("keeps public structured links while projecting missing and private links", () => {
  const index =
    createIndex(`/** @component button - 😀 {@link secret | detail} {@link missing} {@link visible}.
 * @remarks see - More {@link missing | details}.
 */ .button {}
/** @component secret {@private} */ .secret {}
/** @component visible */ .visible {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const authored = resolveEntryProseLinks(index.entries[0], () => lookup).entry;
  const [projected] = projectPublicModel([authored], { lookupFor: () => lookup });

  expect(projected.summary).toBe("😀 detail missing {@link visible}.");

  const body = projected.prose?.find((item) => item.field === "summary");

  expect(body?.text).toBe(projected.summary);
  expect(body?.links).toMatchObject([{ label: "visible", status: "resolved" }]);

  const [link] = body!.links!;

  expect(body!.text.slice(link.start, link.end)).toBe("{@link visible}");
  expect(projected.prose?.find((item) => item.remarkKind === "see")?.text).toBe("More details.");
  expect(JSON.stringify(projected)).not.toContain("secret");
});

test("projects transitive single-value fields in their original file scope", () => {
  const [base, middle, leaf] = parseCssDocs(
    "/** @component base */ .base {} /** @component middle */ .middle {} /** @component leaf */ .leaf {}",
    { deferInheritance: true },
  );
  const link = "See {@link secret | detail}.";
  const original = {
    ...base,
    source: { file: "base.css" },
    deprecated: link,
    structureDescription: link,
  };
  const configuration = new CssDocConfiguration();
  const inherited = mergeInheritedEntry(
    { ...middle, source: { file: "middle.css" } },
    original,
    configuration,
  );
  const child = mergeInheritedEntry(
    { ...leaf, summary: link, prose: [], source: { file: "leaf.css" } },
    inherited,
    configuration,
  );
  const publicIndex = createIndex("/** @component secret */ .secret {}");
  const privateIndex = createIndex("/** @component secret {@private} */ .secret {}");
  const contexts: Array<{ path: string; inheritedFrom?: string; inheritedFromFile?: string }> = [];
  const [projected] = projectPublicModel([child], {
    lookupFor: ({ path, inheritedFrom, inheritedFromFile }) => {
      contexts.push({ path, inheritedFrom, inheritedFromFile });
      return {
        workspace: {
          complete: true,
          sources: [{ index: inheritedFromFile === "base.css" ? privateIndex : publicIndex }],
        },
      };
    },
  });

  expect(projected.summary).toBe(link);
  expect(projected.deprecated).toBe("See detail.");
  expect(projected.structureDescription).toBe("See detail.");

  for (const path of ["deprecated", "structureDescription"]) {
    expect(contexts).toContainEqual({ path, inheritedFrom: "base", inheritedFromFile: "base.css" });
  }

  expect(contexts).toContainEqual({
    path: "summary",
    inheritedFrom: undefined,
    inheritedFromFile: undefined,
  });
});

test("projects inherited surface descriptions in their original source scope", () => {
  const [base, child] = parseCssDocs(
    "/** @component base */ .base {} /** @component child */ .child {}",
    { deferInheritance: true },
  );
  const original = {
    ...base,
    source: { file: "base.css" },
    slots: [{ name: "label", description: "See {@link secret | detail}." }],
  };
  const inherited = mergeInheritedEntry(
    { ...child, slots: [{ name: "label" }] },
    original,
    new CssDocConfiguration(),
  );
  const secret = createIndex("/** @component secret {@private} */ .secret {}");
  const contexts: Array<string | undefined> = [];
  const [projected] = projectPublicModel([inherited], {
    lookupFor: ({ inheritedFromFile }) => {
      contexts.push(inheritedFromFile);
      return { workspace: { complete: true, sources: [{ index: secret }] } };
    },
  });

  expect(projected.slots[0].description).toBe("See detail.");
  expect(projected.slots[0].inheritedDescription).toBeUndefined();
  expect(contexts).toContain("base.css");
});

test("projects identical local and inherited surface prose using each author's mode", () => {
  const markdown = new CssDocConfiguration();
  const plain = new CssDocConfiguration();
  plain.setProseSettings({ tags: { slot: "plain" } });
  const text = "`{@link secret | detail}`";
  const [base] = parseCssDocs(`/** @component base\n * @slot inherited - ${text}\n */ .base {}`, {
    configuration: markdown,
  });
  const [child] = parseCssDocs(
    `/** @component child\n * @slot inherited\n * @slot local - ${text}\n */ .child {}`,
    { configuration: plain },
  );
  const inherited = mergeInheritedEntry(child, base, markdown);
  const lookup = createIndex("/** @component secret {@private} */ .secret {}");
  const [projected] = projectPublicModel([inherited], {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index: lookup }] } }),
  });

  expect(projected.slots.find((slot) => slot.name === "inherited")?.description).toBe(text);
  expect(projected.slots.find((slot) => slot.name === "local")?.description).toBe("`detail`");
});

test("public snapshots remove inherited surface prose from internal records", () => {
  const entries = parseCssDocs(`/** @component base {@private}
 * @part .label - Secret label.
 */ .base {}
.base .label {}
/** @component child
 * @extends base
 * @part .label
 */ .child {}
.child .label {}`);
  const projected = projectPublicSnapshot(entries);

  expect(projected.find((entry) => entry.name === "child")?.parts[0]?.description).toBeUndefined();
  expect(JSON.stringify(projected)).not.toContain("Secret label");
});

test("redacts unavailable inherited surface and prose origins from public snapshots", () => {
  const [base, child] = parseCssDocs(`/** @component hidden-origin
 * @slot label - Public label.
 */ .hidden-origin {}
/** @component child
 * @slot label
 */ .child {}`);
  const inherited = mergeInheritedEntry(child, base, new CssDocConfiguration(), "ui");
  const [projected] = projectPublicSnapshot([inherited]);

  expect(projected.slots[0].description).toBe("Public label.");
  expect(projected.slots[0].inheritedDescription).toBeUndefined();
  expect(projected.prose?.find((body) => body.tag === "slot")?.inheritedFrom).toBeUndefined();
  expect(JSON.stringify(projected)).not.toContain("hidden-origin");
  expect(JSON.stringify(projected)).not.toContain('"providerId":"ui"');
});

test("retains example privacy, labels, and original scope through multiple inheritance levels", () => {
  const [base, middle, leaf] = parseCssDocs(
    `/** @component base
 * @example docs - Base {@link secret | detail}.
 * @example internal {@private} - Secret example.
 */ .base {}
 /** @component middle
 * @example demo - Middle.
 */ .middle {}
 /** @component leaf
 * @example test {@private} - Leaf secret.
 */ .leaf {}`,
    { deferInheritance: true },
  );
  const config = new CssDocConfiguration();
  const parent = mergeInheritedEntry(
    { ...middle, source: { file: "middle.css" } },
    { ...base, source: { file: "base.css" } },
    config,
  );
  const child = mergeInheritedEntry({ ...leaf, source: { file: "leaf.css" } }, parent, config);
  const secret = createIndex("/** @component secret {@private} */ .secret {}");
  const contexts: Array<{ path: string; inheritedFromFile?: string }> = [];
  const [projected] = projectPublicModel([child], {
    lookupFor: ({ path, inheritedFromFile }) => {
      contexts.push({ path, inheritedFromFile });
      return { workspace: { complete: true, sources: [{ index: secret }] } };
    },
  });

  expect(projected.examples.map(({ text, labels }) => ({ text, labels }))).toEqual([
    { text: "Base detail.", labels: ["docs"] },
    { text: "Middle.", labels: ["demo"] },
  ]);
  expect(projected.examples[0].inheritedFrom).toEqual({ name: "base", file: "base.css" });
  expect(contexts).toContainEqual({ path: "examples[0]", inheritedFromFile: "base.css" });
  expect(JSON.stringify(projected)).not.toContain("Secret example");
  expect(JSON.stringify(projected)).not.toContain("Leaf secret");
  expect(child.examples.filter((example) => example.private)).toHaveLength(2);
});

test("projects inherited prose items in their original scopes after private items are removed", () => {
  const [base, middle, leaf] = parseCssDocs(
    "/** @component base */ .base {} /** @component middle */ .middle {} /** @component leaf */ .leaf {}",
    { deferInheritance: true },
  );
  const link = "See {@link secret | detail}.";
  const original = {
    ...base,
    source: { file: "base.css" },
    summary: "Public ancestor",
    tokenProse: [{ text: link }],
    related: [{ name: "other", description: link }],
  };
  const config = new CssDocConfiguration();
  const privateMiddle = mergeInheritedEntry(
    {
      ...middle,
      visibility: "internal" as const,
      source: { file: "middle.css" },
    },
    original,
    config,
  );
  const child = mergeInheritedEntry(leaf, privateMiddle, config);
  child.tokenProse.unshift({ text: "Private item", private: true });
  child.related.unshift({ name: "private", description: "Private item", private: true });
  const privateIndex = createIndex("/** @component secret {@private} */ .secret {}");
  const contexts: Array<{ path: string; inheritedFromFile?: string }> = [];
  const [projected] = projectPublicModel([child], {
    lookupFor: ({ path, inheritedFromFile }) => {
      contexts.push({ path, inheritedFromFile });
      return { workspace: { complete: true, sources: [{ index: privateIndex }] } };
    },
  });

  expect(projected.summary).toBe("Public ancestor");
  expect(projected.tokenProse[0].text).toBe("See detail.");
  expect(projected.related[0].description).toBe("See detail.");

  for (const path of ["tokenProse[1]", "related[1].description"]) {
    expect(contexts).toContainEqual({ path, inheritedFromFile: "base.css" });
  }

  expect(JSON.stringify(projected)).not.toContain("Private");
});

test("does not publish prose authored on an internal base, even through a public intermediate", () => {
  const [base, middle, leaf] = parseCssDocs(
    "/** @component base */ .base {} /** @component middle */ .middle {} /** @component leaf */ .leaf {}",
    { deferInheritance: true },
  );
  const internal = {
    ...base,
    visibility: "internal" as const,
    summary: "Private summary",
    tokenProse: [{ text: "Private token" }],
    related: [{ name: "private-related", description: "Private relation" }],
  };
  const config = new CssDocConfiguration();
  const child = mergeInheritedEntry(leaf, mergeInheritedEntry(middle, internal, config), config);
  const [projected] = projectPublicModel([child], {
    lookupFor: () => ({ workspace: { complete: true, sources: [] } }),
  });

  expect(projected.summary).toBeUndefined();
  expect(projected.tokenProse).toEqual([]);
  expect(projected.related).toEqual([]);
  expect(JSON.stringify(projected)).not.toContain("Private");
  expect(child.tokenProse[0].inheritedFrom?.name).toBe("base");
});

test("projects private links throughout members and structure without mutating the model", () => {
  const index = createIndex(`/** @component panel */ .panel {}
/** @component secret {@private} */ .secret {}`);
  const link = "See {@link secret | hidden}.";
  const modifier = {
    name: "panel--open",
    prop: "open",
    description: link,
    deprecated: { note: link },
    alias: { note: link },
    affects: [{ target: "panel#part(.title)", description: link }],
  };
  const child = { selector: ".title", children: [], description: link };
  const entry = {
    ...index.entries[0],
    modifiers: [modifier],
    parts: [{ name: "title", description: link, modifiers: [modifier] }],
    shadowParts: [{ name: "heading", description: link }],
    pseudoElements: [{ name: "before", description: link }],
    states: [{ name: "open", kind: "class" as const, description: link }],
    slots: [{ name: "default", description: link }],
    cssPropertiesConsumed: [{ name: "--color", description: link }],
    cssPropertiesDeclared: [{ name: "--size", description: link }],
    functions: [{ name: "--scale", parameters: [], description: link }],
    animations: [{ name: "fade", description: link }],
    layers: [{ name: "theme", description: link }],
    conditions: [{ type: "media" as const, query: "(width > 1px)", description: link }],
    scopes: [{ prelude: "(.panel)", description: link }],
    related: [{ name: "other", description: link }],
    structure: [{ selector: ".panel", children: [child], variants: [{ nodes: [child] }] }],
    structureVariants: [{ name: "compact", nodes: [child] }],
    customBlocks: { custom: [link] },
    annotations: [
      { ref: 1, text: "public" },
      { ref: 2, text: "private", private: true },
    ],
    refs: [1, 2, { ref: 1 }, { ref: 2 }, { ref: 3, private: true }],
  };
  const original = structuredClone(entry);
  const paths: string[] = [];
  const [projected] = projectPublicModel([entry], {
    configuration: new CssDocConfiguration(),
    lookupFor: ({ path }) => {
      paths.push(path);
      return { workspace: { complete: true, sources: [{ index }] } };
    },
    literalText: (text) => `[${text}]`,
  });

  expect(entry).toEqual(original);
  expect(projected.modifiers[0]).toMatchObject({
    description: "See [hidden].",
    deprecated: { note: "See [hidden]." },
    alias: { note: "See [hidden]." },
    affects: [{ description: "See [hidden]." }],
  });
  expect(projected.parts[0].modifiers?.[0].description).toBe("See [hidden].");
  expect(projected.structure?.[0].children[0].description).toBe("See [hidden].");
  expect(projected.structure?.[0].variants?.[0].nodes[0].description).toBe("See [hidden].");
  expect(projected.structureVariants?.[0].nodes[0].description).toBe("See [hidden].");
  expect(projected.customBlocks).toEqual({ custom: ["See [hidden]."] });
  expect(projected.annotations).toEqual([{ ref: 1, text: "public" }]);
  expect(projected.refs).toEqual([1, 2, { ref: 1 }, { ref: 2 }, { ref: 3 }]);

  for (const path of [
    "shadowParts[0].description",
    "pseudoElements[0].description",
    "states[0].description",
    "slots[0].description",
    "cssPropertiesConsumed[0].description",
    "cssPropertiesDeclared[0].description",
    "functions[0].description",
    "animations[0].description",
    "layers[0].description",
    "conditions[0].description",
    "scopes[0].description",
    "related[0].description",
  ]) {
    expect(paths).toContain(path);
  }
});

test("projects private links in part-owned pseudo descriptions", () => {
  const index = createIndex(`/** @component panel */ .panel {}
/** @component secret {@private} */ .secret {}`);
  const entry = {
    ...index.entries[0],
    parts: [
      {
        name: "title",
        pseudoElements: [{ name: "before", description: "See {@link secret | hidden}." }],
      },
    ],
  };
  const [projected] = projectPublicModel([entry], {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }),
    literalText: (text) => `[${text}]`,
  });

  expect(projected.parts[0].pseudoElements?.[0].description).toBe("See [hidden].");
});

test("removes private effect targets and private inheritance identities from public models", () => {
  const index = createIndex(`/** @component public
 * @modifier .public--active - Active.
 * @affects modifier(.public--active) -> component:secret, component:visible - Changes.
 * @extends secret
 */ .public {}
 .public--active {}
 /** @component secret {@private} */ .secret {}
 /** @component visible */ .visible {}`);
  const publicEntry = projectPublicSnapshot(index.entries).find(
    (entry) => entry.name === "public",
  )!;

  expect(JSON.stringify(publicEntry)).not.toContain("secret");
  expect(publicEntry.extends).toBeUndefined();
  expect(publicEntry.modifiers[0].affects).toEqual([
    expect.objectContaining({ target: "component:visible" }),
  ]);

  const internal = projectPublicSnapshot(index.entries, { includeInternal: true }).find(
    (entry) => entry.name === "public",
  )!;

  expect(internal.extends).toBe("secret");
  expect(internal.modifiers[0].affects).toHaveLength(2);
});

test("redacts unavailable qualified effect targets and nested modifier targets", () => {
  const [entry] = parseCssDocs("/** @component public */ .public {}");
  const modifier = {
    name: "public--active",
    prop: "active",
    affects: [{ target: 'source("missing.css")::component:private', description: "Effect." }],
  };
  const [projected] = projectPublicSnapshot([
    {
      ...entry,
      extends: 'source("missing.css")::component:private',
      parts: [{ name: "part", modifiers: [modifier] }],
    },
  ]);

  expect(projected.extends).toBeUndefined();
  expect(projected.parts[0].modifiers?.[0].affects).toEqual([]);
  expect(JSON.stringify(projected)).not.toContain("private");
});

test("redacts private inheritance provenance when inherited fields are removed", () => {
  const entries = parseCssDocs(`/** @component secret {@private} - Secret summary. */ .secret {}
/** @component public
 * @extends secret
 */ .public {}`);
  const publicEntry = projectPublicSnapshot(entries).find((entry) => entry.name === "public")!;

  expect(JSON.stringify(publicEntry)).not.toContain("secret");
  expect(publicEntry.summary).toBeUndefined();
});

test("retains internal records only when requested, while still removing private content", () => {
  const index = createIndex(`/** @component hidden {@private}
 * @example {@private} - secret
 */ .hidden {}`);
  const options = { lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }) };

  expect(projectPublicModel(index.entries, options)).toEqual([]);
  expect(
    projectPublicModel(index.entries, { ...options, includeInternal: true })[0].examples,
  ).toEqual([]);
});

test("redacts private records whose names resemble modifier selectors", () => {
  const index = createIndex(`/**
 * @component button
 * @remarks - See {@link secret--variant | details}.
 */ .button {}
/** @component secret--variant {@private} */ .secret--variant {}`);
  const [entry] = projectPublicModel(index.entries, {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }),
  });

  expect(JSON.stringify(entry)).not.toContain("secret--variant");
  expect(entry.remarks).toBe("See details.");
});

test("redacts private links even when modifier prose resembles a legacy relationship", () => {
  const index = createIndex(`/**
 * @component button
 * @modifier button--old - @deprecated {@link secret | details}.
 */ .button {}
.button--old {}
.button--new {}
/** @component secret {@private} */ .secret {}`);
  const [entry] = projectPublicModel(index.entries, {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }),
  });

  expect(entry.prose?.[0].text).toBe("@deprecated details.");
  expect(entry.modifiers.find(({ name }) => name === "button--old")?.description).toBe(
    "@deprecated details.",
  );
  expect(JSON.stringify(entry)).not.toContain("{@link secret");
});

test("projects element rationales without exposing private links or private prose", () => {
  const index = createIndex(`/**
 * @component panel
 * @element button {@profile controls} - See {@link secret | details}.
 * @element a {@private} - Secret rationale.
 * @element div
 */ .panel {}
/** @component secret {@private} */ .secret {}`);
  const [entry] = projectPublicModel(index.entries, {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }),
  });

  expect(entry.elements?.declarations).toEqual([
    { selection: "button", profile: "controls", description: "See details." },
    { selection: "a" },
    { selection: "div" },
  ]);
  expect(JSON.stringify(entry)).not.toContain("Secret rationale");
  expect(JSON.stringify(entry)).not.toContain("{@link secret");
});
