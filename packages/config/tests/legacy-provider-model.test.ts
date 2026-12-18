import { Ajv, type ErrorObject } from "ajv";
import { expect, test, vi } from "vite-plus/test";

test("reports invalid legacy models even when the validator omits error details", async () => {
  let errors: ErrorObject[] | null = null;
  const compile = vi.spyOn(Ajv.prototype, "compile");
  compile.mockImplementationOnce((schema) => {
    const validator = new Ajv().compile(schema);
    return new Proxy(validator, {
      apply: () => false,
      get: (target, key, receiver): unknown =>
        key === "errors" ? errors : Reflect.get(target, key, receiver),
    });
  });
  vi.resetModules();
  try {
    const { normalizeLegacyProviderModel } = await import("../src/legacy-provider-model.ts");

    expect(() => normalizeLegacyProviderModel({})).toThrow(
      "Invalid provider model: validator returned no error details",
    );

    errors = [{ instancePath: "/entries", schemaPath: "#/items", keyword: "type", params: {} }];

    expect(() => normalizeLegacyProviderModel({})).toThrow(
      "Invalid provider model: /entries: invalid value",
    );
  } finally {
    compile.mockRestore();
    vi.resetModules();
  }
});
