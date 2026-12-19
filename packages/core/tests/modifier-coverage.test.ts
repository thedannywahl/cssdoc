import { expect, test } from "vite-plus/test";

import { documentedModifierFamily } from "../src/modifier-coverage.ts";

test("finds only described families for an undocumented concrete modifier", () => {
  const member = { name: "--display-block", prop: "display" };
  const family = { name: "--display-*", prop: "display", pattern: true, description: "Display." };
  const unrelated = { name: "--color-*", prop: "color", pattern: true, description: "Color." };

  expect(documentedModifierFamily(member, [unrelated, family])).toBe(family);
  expect(documentedModifierFamily(member, [{ ...family, description: " " }])).toBeUndefined();
  expect(documentedModifierFamily({ ...member, description: "Block." }, [family])).toBeUndefined();
  expect(documentedModifierFamily({ ...member, alias: {} }, [family])).toBeUndefined();
  expect(documentedModifierFamily({ ...member, deprecated: {} }, [family])).toBeUndefined();
  expect(documentedModifierFamily({ ...member, pattern: true }, [family])).toBeUndefined();
  expect(documentedModifierFamily(member, [family], () => true)).toBe(family);
  expect(documentedModifierFamily(member, [family], () => false)).toBeUndefined();
  expect(documentedModifierFamily(member, [family, { ...family, name: "--*" }])).toBe(family);
});

test("attribute family coverage only treats wildcards in attribute values as patterns", () => {
  const member = { name: 'data-variant="large"', prop: "variant" };
  const family = {
    name: 'data-variant="*"',
    selector: '[data-variant="*"]',
    prop: "variant",
    pattern: true,
    description: "Variants.",
  };
  const operatorOnly = {
    name: 'data-variant*="large"',
    selector: '[data-variant*="large"]',
    prop: "variant",
    pattern: true,
    description: "Not a value family.",
  };

  expect(documentedModifierFamily(member, [operatorOnly, family])).toBe(family);
  expect(documentedModifierFamily(member, [operatorOnly])).toBeUndefined();
});
