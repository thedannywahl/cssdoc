import { parseReference } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { createIndex } from "../src/index.ts";
import { referenceVisibility } from "../src/prose-projection.ts";
import type { ReferenceLookup } from "../src/reference.ts";

function visibility(text: string, lookup: ReferenceLookup) {
  const parsed = parseReference(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return referenceVisibility(parsed.reference, lookup);
}

test("resolves private and unresolved record names without selector-shaped shortcuts", () => {
  const index = createIndex(`/** @component secret--variant {@private} */ .secret--variant {}
/** @component -hidden {@private} */ .-hidden {}
/** @component public--variant */ .public--variant {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };

  expect(visibility("secret--variant", lookup)).toBe("private");
  expect(visibility("-hidden", lookup)).toBe("private");
  expect(visibility("public--variant", lookup)).toBe("public");
  expect(visibility("missing--variant", lookup)).toBe("unavailable");
});

test("treats missing or incompletely indexed members as unavailable", () => {
  const publicIndex = createIndex("/** @component button */ .button {}");
  const privateIndex = createIndex("/** @component secret {@private} */ .secret {}");
  const lookup = {
    workspace: { complete: true, sources: [{ index: publicIndex }, { index: privateIndex }] },
  };

  expect(visibility("button#slot(missing)", lookup)).toBe("unavailable");
  expect(visibility("button#part(.missing)", lookup)).toBe("unavailable");
  expect(visibility("secret#slot(missing)", lookup)).toBe("unavailable");
  expect(visibility("missing#slot(label)", lookup)).toBe("unavailable");

  const complete = {
    workspace: {
      complete: true,
      sources: [{ index: publicIndex, membersComplete: true, selectorMembersComplete: true }],
    },
  };

  expect(visibility("button#slot(missing)", complete)).toBe("unavailable");
  expect(visibility("button#part(.missing)", complete)).toBe("unavailable");
});
