import { expect, test } from "vite-plus/test";

import { copyCustomBlockContract } from "../src/custom-block-contract.ts";

const contract = {
  identity: "example/priority",
  revision: 1,
  placement: "header",
  value: { kind: "string" },
};

test.each([
  [{ revision: 0 }, "positive safe integer"],
  [{ placement: "elsewhere" }, "placement must be"],
  [{ optional: "yes" }, "optional must be"],
  [{ extra: true }, "Invalid custom block contract"],
  [{ inlineTags: [""] }, "nonempty names"],
  [{ inlineTags: [1] }, "unique strings"],
  [{ value: {} }, "scalar kind"],
  [{ value: { kind: "object" } }, "Unsupported"],
  [{ value: { kind: "enum", values: [] } }, "unique strings"],
  [{ value: { kind: "enum", values: [1] } }, "unique strings"],
  [{ value: { kind: "enum", values: ["x"], extra: true } }, "enum values"],
  [{ value: { kind: "list", items: { kind: "string" }, extra: true } }, "list descriptor"],
])("rejects malformed programmatic contract %#", (override, message) => {
  const invalid: unknown = { ...contract, ...override };

  // @ts-expect-error Exercise runtime validation of untrusted JavaScript input.
  expect(() => copyCustomBlockContract(invalid)).toThrow(message);
});
