import { expect, test } from "vite-plus/test";

import { modelSchemaSource } from "./sync-model-schema.mts";

test("pins the model schema $id to the release's schema line", () => {
  expect(modelSchemaSource("1.0.0")).toContain(
    '"$id": "https://cssdoc.dev/schemas/1.0/model.schema.json"',
  );
  expect(modelSchemaSource("1.0.1")).toContain(
    '"$id": "https://cssdoc.dev/schemas/1.0/model.schema.json"',
  );
  expect(modelSchemaSource("1.1.0-beta.2")).toContain(
    '"$id": "https://cssdoc.dev/schemas/next/model.schema.json"',
  );
});
