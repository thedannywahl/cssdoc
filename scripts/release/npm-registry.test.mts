import { execFileSync } from "node:child_process";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { distributionTags, publishedIntegrity, verifyRegistryWrite } from "./npm-registry.mts";

vi.mock(import("node:child_process"), () => ({
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.restoreAllMocks();
});

test("only explicit first-publication 404s permit an absent registry entry", () => {
  const missing = Object.assign(new Error("not found"), {
    stdout: '{"error":{"code":"E404"}}',
  });
  vi.mocked(execFileSync).mockImplementation(() => {
    throw missing;
  });
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);

  expect(distributionTags("/root", "@cssdoc/core", true)).toEqual({});
  expect(error).toHaveBeenCalledWith(expect.stringContaining("first publication"));
  expect(publishedIntegrity("/root", "@cssdoc/core", "1.0.0", true)).toBeUndefined();
  expect(() => distributionTags("/root", "@cssdoc/core")).toThrow("not found");
});

test.each(["null", "not JSON", "[]"])(
  "rejects malformed tag metadata instead of using empty defaults: %s",
  (output) => {
    vi.mocked(execFileSync).mockReturnValue(output);

    expect(() => distributionTags("/root", "@cssdoc/core", true)).toThrow(
      output === "not JSON" ? "JSON" : "must be an object",
    );
  },
);

test("rejects missing integrity for an existing published version", () => {
  vi.mocked(execFileSync).mockReturnValueOnce('["1.0.0"]').mockReturnValueOnce("null");

  expect(() => publishedIntegrity("/root", "@cssdoc/core", "1.0.0", true)).toThrow(
    "must be a string",
  );
});

test("doesn't treat authentication or transport failures as unpublished packages", () => {
  const error = Object.assign(new Error("unauthorized"), {
    stdout: '{"error":{"code":"E401"}}',
  });
  vi.mocked(execFileSync).mockImplementation(() => {
    throw error;
  });

  expect(() => distributionTags("/root", "@cssdoc/core", true)).toThrow("unauthorized");
  expect(() => publishedIntegrity("/root", "@cssdoc/core", "1.0.0", true)).toThrow("unauthorized");
});

test("rechecks a successful write until registry metadata becomes visible", () => {
  const read = vi
    .fn<() => boolean>()
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(false)
    .mockReturnValue(true);
  const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
  const warning = vi.spyOn(console, "error").mockReturnValue(undefined);

  verifyRegistryWrite("@cssdoc/core@1.0.0", read);

  expect(read).toHaveBeenCalledTimes(3);
  expect(wait).toHaveBeenCalledTimes(2);
  expect(wait).toHaveBeenCalledWith(expect.any(Int32Array), 0, 0, 10_000);
  expect(warning).toHaveBeenCalledTimes(2);
});

test("bounds propagation waits and fails explicitly when the write never becomes visible", () => {
  const read = vi.fn<() => boolean>().mockReturnValue(false);
  const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
  vi.spyOn(console, "error").mockReturnValue(undefined);

  expect(() => verifyRegistryWrite("@cssdoc/core@1.0.0", read)).toThrow(
    "wasn't visible after 5 minutes: @cssdoc/core@1.0.0",
  );
  expect(read).toHaveBeenCalledTimes(31);
  expect(wait).toHaveBeenCalledTimes(30);
});

test("propagates read failures immediately without waiting or retrying", () => {
  const failure = new Error("registry unavailable");
  const read = vi.fn<() => never>(() => {
    throw failure;
  });
  const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");

  expect(() => verifyRegistryWrite("@cssdoc/core@1.0.0", read)).toThrow(failure);
  expect(read).toHaveBeenCalledOnce();
  expect(wait).not.toHaveBeenCalled();
});

test("includes registry read time in the wait deadline", () => {
  vi.spyOn(performance, "now")
    .mockReturnValueOnce(0)
    .mockReturnValueOnce(299_999)
    .mockReturnValue(300_000);
  const read = vi.fn<() => boolean>().mockReturnValue(false);
  const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
  vi.spyOn(console, "error").mockReturnValue(undefined);

  expect(() => verifyRegistryWrite("slow registry", read)).toThrow("after 5 minutes");
  expect(read).toHaveBeenCalledTimes(2);
  expect(wait).toHaveBeenCalledExactlyOnceWith(expect.any(Int32Array), 0, 0, 1);
});
