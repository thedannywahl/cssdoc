import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { consumedTokenSurfaceDiagnostics } from "../../src/diagnostics/surface.ts";
import { lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("reports invalid registered and authored syntax on their own spans without value cascades", () => {
  const index = createIndex(`/** @component example - Component.
 * @property --authored {@syntax "<transform-list>+"} - A value.
 */
.example { --bad: red; }
@property --bad {
  syntax: "<colour>";
  inherits: false;
  initial-value: 10px;
}`);
  const diagnostics = lintModel(index);
  const syntax = diagnostics.filter(({ rule }) => rule === "invalid-property-syntax");

  expect(syntax).toHaveLength(2);
  expect(syntax[0]?.message).toContain("<color>");
  expect(syntax[0]?.span?.start.line).toBe(6);
  expect(syntax[1]?.message).toContain("multiplier");
  expect(syntax[1]?.span?.start.line).toBe(2);
  expect(syntax[1]?.tag).toBe("property");
  expect(diagnostics.some(({ rule }) => rule === "invalid-default-value")).toBe(false);
});

test("decodes CSS string escapes for validation and comparison with documentation", () => {
  const index = createIndex(`/** @component example - Component.
 * @property --size {@syntax "<length>"} - A size.
 */
.example {}
@property --size { syntax: "\\3c length\\3e"; inherits: false; initial-value: red; }`);

  expect(lintModel(index).some(({ rule }) => rule === "invalid-property-syntax")).toBe(false);
  expect(lintModel(index).some(({ rule }) => rule === "property-descriptor-conflict")).toBe(false);
  expect(lintModel(index).some(({ rule }) => rule === "invalid-default-value")).toBe(true);
});

test("rejects an unquoted CSS syntax descriptor without a default-value cascade", () => {
  const index = createIndex(`/** @component example - Component. */
.example {}
@property --size { syntax: <length>; inherits: false; initial-value: red; }`);
  const diagnostics = lintModel(index);

  expect(diagnostics.find(({ rule }) => rule === "invalid-property-syntax")?.message).toContain(
    "quoted string",
  );
  expect(diagnostics.some(({ rule }) => rule === "invalid-default-value")).toBe(false);
});

test("accepts comments around a registered syntax string", () => {
  const index = createIndex(`/** @component example - Component.
 * @property --size {@syntax "<length>"} - A size.
 */
.example {}
@property --size { syntax: /* before */ "<length>" /* after */; inherits: false; initial-value: red; }`);
  const diagnostics = lintModel(index);

  expect(index.records[0]?.entry.cssPropertiesDeclared[0]?.syntax).toBe("<length>");
  expect(diagnostics.some(({ rule }) => rule === "invalid-property-syntax")).toBe(false);
  expect(diagnostics.some(({ rule }) => rule === "property-descriptor-conflict")).toBe(false);
  expect(diagnostics.some(({ rule }) => rule === "invalid-default-value")).toBe(true);
});

test("conflicting consumed-token descriptions diagnose later prose but retain the first nonempty value", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @token --color -
 * @token --color - First description.
 * @token --color - Later description.
 * @token --other - Shared description.
 * @token --other - Shared description.
 */
.example { color: var(--color); background: var(--other); }`);
  const entryBefore = JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesConsumed);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "conflicting-token-description",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(4);
  expect(diagnostics[0]?.tag).toBe("token");
  expect(sourceIndex.records[0]?.entry.cssPropertiesConsumed).toContainEqual({
    name: "--color",
    description: "First description.",
  });
  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "conflicting-token-description": "off" })).some(
      ({ rule }) => rule === "conflicting-token-description",
    ),
  ).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesConsumed)).toBe(entryBefore);
});

test("consumed-token tags diagnose malformed and unconsumed names", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @token --used, --missing, not-a-property - A consumed token and two invalid entries.
 */
.example { color: var(--used); }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "surface-not-found" || rule === "invalid-surface-subject",
  );

  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "surface-not-found",
    "invalid-surface-subject",
  ]);
  expect(diagnostics.map(({ tag }) => tag)).toEqual(["token", "token"]);
  expect(diagnostics[0]?.message).toContain("--missing");
  expect(diagnostics[1]?.message).toContain("not-a-property");
  expect(sourceIndex.records[0]?.entry.cssPropertiesConsumed.map(({ name }) => name)).toEqual([
    "--used",
  ]);
});

test("doesn't invent a missing token for an empty token subject", () => {
  const index = createIndex(`/** @component example
 * @token - Description without a subject.
 */
.example {}`);

  expect(consumedTokenSurfaceDiagnostics(index.records[0])).toEqual([]);
});

test.each([" - Size.", ""])("rejects positional property syntax before%s", (suffix) => {
  const index = createIndex(`/** @component card
 * @property --size <length>${suffix}
 */
.card {}
@property --size { syntax: "<length>"; }`);
  const diagnostics = lintModel(index);

  expect(
    diagnostics.some(({ rule }) =>
      ["invalid-surface-subject", "missing-prose-divider"].includes(rule),
    ),
  ).toBe(true);
});

test("conflicting authored property descriptors are diagnosed without overriding CSS registrations", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --syntax {@syntax "<length>"} - A value with a syntax descriptor.
 * @property --initial {@initial 1px} - A value with an initial descriptor.
 * @property --inherits {@inherits false} - A value with an inheritance descriptor.
 * @property --default - A registered value.
 */
.example {}
@property --syntax { syntax: "<color>"; }
@property --initial { syntax: "*"; inherits: true; initial-value: 2px; }
@property --inherits { syntax: "*"; inherits: true; }
@property --default { syntax: "*"; inherits: true; initial-value: 4px; }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "property-descriptor-conflict",
  );

  expect(diagnostics).toHaveLength(3);
  expect(diagnostics.every(({ span }) => span !== undefined)).toBe(true);
  expect(diagnostics.every(({ tag }) => tag === "property")).toBe(true);
  expect(
    sourceIndex.records[0]?.entry.cssPropertiesDeclared.map(
      ({ name, syntax, inherits, initialValue }) => ({
        name,
        syntax,
        inherits,
        initialValue,
      }),
    ),
  ).toEqual([
    {
      name: "--default",
      syntax: "*",
      inherits: true,
      initialValue: "4px",
    },
    {
      name: "--inherits",
      syntax: "*",
      inherits: true,
      initialValue: undefined,
    },
    {
      name: "--initial",
      syntax: "*",
      inherits: true,
      initialValue: "2px",
    },
    {
      name: "--syntax",
      syntax: "<color>",
      inherits: undefined,
      initialValue: undefined,
    },
  ]);
});

test("matching authored property descriptors don't conflict with CSS registrations", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --value {@syntax '<length>'} {@inherits false} {@initial 4px} - A value.
 */
.example {}
@property --value { syntax: "<length>"; inherits: false; initial-value: 4px; }`);

  expect(
    lintModel(sourceIndex).filter(({ rule }) => rule === "property-descriptor-conflict"),
  ).toEqual([]);
});

test("bare inherits metadata compares as true against the CSS registration", () => {
  const index = createIndex(`/** @component example
 * @property --conflict {@inherits} - A value.
 * @property --match {@inherits} - Another value.
 */ .example {}
@property --conflict { syntax: "*"; inherits: false; }
@property --match { syntax: "*"; inherits: true; }`);
  const conflicts = lintModel(index).filter(({ rule }) => rule === "property-descriptor-conflict");

  expect(conflicts).toHaveLength(1);
  expect(conflicts[0].message).toContain("--conflict");
});

test("stylesheet registrations override and diagnose properties across record boundaries", () => {
  const index =
    createIndex(`@property --before { syntax: "*"; inherits: false; initial-value: 2px; }
/** @component first
 * @property --before {@inherits} {@initial 1px} - Before the record.
 * @property --after {@inherits true} {@initial 3px} - After the next record.
 * @property --escaped {@initial 1px} - Escaped property name.
 */ .first {}
/** @component second */ .second {}
@property --after { syntax: "*"; inherits: false; initial-value: 4px; }
@property --esc\\61 ped { syntax: "*"; inherits: false; initial-value: 2px; }`);
  const first = index.records[0].entry;

  expect(first.cssPropertiesDeclared).toMatchObject([
    { name: "--after", inherits: false, initialValue: "4px", inheritsSource: "css" },
    { name: "--before", inherits: false, initialValue: "2px", inheritsSource: "css" },
    { name: "--escaped", inherits: false, initialValue: "2px", inheritsSource: "css" },
  ]);
  expect(index.records[1].entry.cssPropertiesDeclared.map(({ name }) => name)).toEqual([
    "--after",
    "--escaped",
  ]);

  const conflicts = lintModel(index).filter(({ rule }) => rule === "property-descriptor-conflict");

  expect(conflicts).toHaveLength(5);
  expect(conflicts.every(({ record }) => record === "first")).toBe(true);
});

test("initial-value conflicts compare normalized CSS tokens regardless of rule severity", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --equivalent {@initial calc(1px  +  2px)} - Equivalent spacing.
 * @property --different {@initial 0} - Different unit.
 */
.example {}
@property --equivalent { syntax: "*"; inherits: false; initial-value: calc(1px + 2px); }
@property --different { syntax: "*"; inherits: false; initial-value: 0px; }`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "property-descriptor-conflict",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.message).toContain('"--different"');

  const before = JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesDeclared);

  expect(
    lintModel(sourceIndex, resolveRuleSeverities({ "property-descriptor-conflict": "off" })).some(
      ({ rule }) => rule === "property-descriptor-conflict",
    ),
  ).toBe(false);
  expect(JSON.stringify(sourceIndex.records[0]?.entry.cssPropertiesDeclared)).toBe(before);
});

test("property inheritance metadata accepts only true, false, or an empty marker", () => {
  const sourceIndex = createIndex(`/** @component example - Component.
 * @property --invalid {@inherits maybe} - Invalid inheritance metadata.
 * @property --valid {@inherits false} - Valid inheritance metadata.
 * @property --uppercase {@inherits TRUE} - Case-insensitive inheritance metadata.
 * @property --marker {@inherits} - Empty inheritance marker.
 */
.example {}`);

  expect(
    lintModel(sourceIndex)
      .filter(({ rule }) => rule === "invalid-inline-tag")
      .map(({ message }) => message),
  ).toEqual(['Inline metadata "{@inherits}" must be true or false.']);
});

test("condition descriptions share equivalent occurrences and still diagnose missing or invalid surfaces", () => {
  const source = `/** @component card - Card.
 * @media (min-width: 40rem) - Wide layout.
 */
@media (min-width:40rem) { .card {} }
@media (min-width: 40rem) { .card { color: red; } }`;
  const diagnostics = lintModel(createIndex(source)).filter(
    ({ rule }) => rule === "ambiguous-surface" || rule === "surface-not-found",
  );

  expect(diagnostics).toEqual([]);
  expect(
    createIndex(source).records[0].entry.conditions.every(
      ({ description }) => description === "Wide layout.",
    ),
  ).toBe(true);

  const missing = createIndex(`/** @component card - Card.
 * @media (max-width: 20rem) - Narrow layout.
 */
@media (min-width:40rem) { .card {} }`);

  expect(lintModel(missing).map(({ rule }) => rule)).toContain("surface-not-found");

  const invalid = createIndex(`/** @component card - Card.
 * @media ??? - Invalid media condition.
 */
@media (min-width:40rem) { .card {} }`);

  expect(lintModel(invalid).map(({ rule }) => rule)).toContain("invalid-surface-subject");

  const repeatedContainer = createIndex(`/** @component card - Card.
 * @container card (min-width: 20rem) - Wide container.
 */
@container card (min-width:20rem) { .card {} }
@container card (min-width: 20rem) { .card { color: red; } }`);

  expect(lintModel(repeatedContainer).map(({ rule }) => rule)).not.toContain("ambiguous-surface");
  expect(
    repeatedContainer.records[0].entry.conditions.every(
      ({ description }) => description === "Wide container.",
    ),
  ).toBe(true);

  const repeatedSupports = createIndex(`/** @component card - Card.
 * @supports (display: grid) - Grid support.
 */
@supports (display:grid) { .card {} }
@supports (display: grid) { .card { display: grid; } }`);

  expect(lintModel(repeatedSupports).map(({ rule }) => rule)).not.toContain("ambiguous-surface");
  expect(
    repeatedSupports.records[0].entry.conditions.every(
      ({ description }) => description === "Grid support.",
    ),
  ).toBe(true);
  expect(
    lintModel(createIndex(source), resolveRuleSeverities({ "ambiguous-surface": "off" })).map(
      ({ rule }) => rule,
    ),
  ).not.toContain("ambiguous-surface");
});

test("public annotation references warn when they target private definitions", () => {
  const sourceIndex = createIndex(`/** @component card - Card.
 * @annotation badge.secret {@private} - Internal detail.
 * @ref badge.secret - Publicly referenced detail.
 * @ref badge.secret {@private} - Private reference.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "public-ref-to-private-annotation",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(3);
  expect(diagnostics[0]?.tag).toBe("ref");
  expect(
    lintModel(
      sourceIndex,
      resolveRuleSeverities({ "public-ref-to-private-annotation": "off" }),
    ).map(({ rule }) => rule),
  ).not.toContain("public-ref-to-private-annotation");
});

test("conflicting annotation definitions report later descriptions", () => {
  const sourceIndex = createIndex(`/** @component card - Card.
 * @annotation badge.note - First definition.
 * @annotation badge.note - Later definition.
 */
.card {}`);
  const diagnostics = lintModel(sourceIndex).filter(
    ({ rule }) => rule === "conflicting-annotation-definition",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.span?.start.line).toBe(3);
  expect(diagnostics[0]?.tag).toBe("annotation");
});
