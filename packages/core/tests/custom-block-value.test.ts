import { expect, test } from "vite-plus/test";

import { decodeCustomBlockValue } from "../src/custom-block-value.ts";

test("decodes strings and enum values without treating quoted commas as separators", () => {
  expect(decodeCustomBlockValue('"a,b"', { kind: "string" })).toEqual({ ok: true, value: "a,b" });
  expect(decodeCustomBlockValue("high", { kind: "enum", values: ["low", "high"] })).toEqual({
    ok: true,
    value: "high",
  });
  expect(decodeCustomBlockValue("urgent", { kind: "enum", values: ["low", "high"] })).toEqual({
    ok: false,
    reason: "enum",
  });
  expect(decodeCustomBlockValue('"unfinished', { kind: "string" })).toEqual({
    ok: false,
    reason: "syntax",
  });
  expect(decodeCustomBlockValue(String.raw`"end\\"`, { kind: "string" })).toEqual({
    ok: true,
    value: "end\\",
  });
  expect(decodeCustomBlockValue(String.raw`"end\"`, { kind: "string" })).toEqual({
    ok: false,
    reason: "syntax",
  });

  for (const raw of ['broken"quote', "broken'quote", "two\nlines", "two\rlines"]) {
    expect(decodeCustomBlockValue(raw, { kind: "string" })).toEqual({
      ok: false,
      reason: "syntax",
    });
  }

  expect(
    decodeCustomBlockValue('["a,b", high]', { kind: "list", items: { kind: "string" } }),
  ).toEqual({ ok: true, value: ["a,b", "high"] });
});

test("decodes only explicit booleans and whole finite number tokens", () => {
  expect(decodeCustomBlockValue("false", { kind: "boolean" })).toEqual({ ok: true, value: false });
  expect(decodeCustomBlockValue("TRUE", { kind: "boolean" })).toEqual({
    ok: false,
    reason: "type",
  });
  expect(decodeCustomBlockValue("-1.25e2", { kind: "number" })).toEqual({ ok: true, value: -125 });

  for (const raw of ["12px", "12x", "Infinity", "1e9999", "NaN"]) {
    expect(decodeCustomBlockValue(raw, { kind: "number" })).toEqual({ ok: false, reason: "type" });
  }
});

test("rejects fractional and rounded integers while accepting exactly represented integers", () => {
  for (const [raw, value] of [
    ["1e3", 1000],
    ["1.00", 1],
    ["-001.20E+2", -120],
    ["+.05e2", 5],
    ["9007199254740992", 9_007_199_254_740_992],
    ["0e99999", 0],
  ] as const) {
    expect(decodeCustomBlockValue(raw, { kind: "integer" })).toEqual({ ok: true, value });
  }
  for (const raw of ["1.2", "-1.20E+0", "9007199254740993", "9007199254740991.1", "1e-999"]) {
    expect(decodeCustomBlockValue(raw, { kind: "integer" })).toEqual({
      ok: false,
      reason: "integer",
    });
  }
});

test("requires flat lists with valid elements", () => {
  const descriptor = { kind: "list", items: { kind: "boolean" } } as const;

  expect(decodeCustomBlockValue("[]", descriptor)).toEqual({ ok: true, value: [] });
  expect(decodeCustomBlockValue("[true, false]", descriptor)).toEqual({
    ok: true,
    value: [true, false],
  });

  for (const raw of ["true, false", "[[true]]", "[true,]", "[true, maybe]"]) {
    expect(decodeCustomBlockValue(raw, descriptor).ok).toBe(false);
  }
});
