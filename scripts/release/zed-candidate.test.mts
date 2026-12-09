import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { assertZedCandidate } from "./zed-candidate.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn<() => never>() }));
vi.mock(import("node:fs"), async (original) => ({
  ...(await original()),
  readFileSync: vi.fn<() => never>(),
}));

const listing = "extension.toml\nLICENSE\nextension.wasm\nREADME.md\n";
const modes = "-rw-r--r-- file\n-rw-r--r-- file\n-rw-r--r-- file\n-rw-r--r-- file\n";
const manifest = Buffer.from('version = "1.0.0"\n');
const component = Buffer.from([0, 97, 115, 109, 13, 0, 1, 0]);

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(readFileSync).mockReset();
});

function archive(files = listing, permissions = modes, contents = manifest, wasm = component) {
  vi.mocked(execFileSync)
    .mockReturnValueOnce(files)
    .mockReturnValueOnce(permissions)
    .mockReturnValueOnce(contents)
    .mockReturnValueOnce(wasm);
  vi.mocked(readFileSync).mockReturnValue(manifest);
}

test("accepts a source-matched regular-file WASI2 component archive", () => {
  archive();

  expect(() => assertZedCandidate("/checkout", "zed.tar.gz")).not.toThrow();
});

test.each([
  ["extension.toml\nLICENSE\nextension.wasm\n", modes],
  [`${listing}../escape\n`, modes],
  [listing, modes.replace("-rw", "lrw")],
  [`${listing}LICENSE\n`, modes],
])("rejects unsafe or incomplete archive inventories: %j", (files, permissions) => {
  archive(files, permissions);

  expect(() => assertZedCandidate("/checkout", "zed.tar.gz")).toThrow("Unsafe or incomplete");
  expect(readFileSync).not.toHaveBeenCalled();
});

test("rejects an archive whose manifest differs from the checked source", () => {
  archive(listing, modes, Buffer.from("different"));

  expect(() => assertZedCandidate("/checkout", "zed.tar.gz")).toThrow("manifest differs");
});

test("rejects a core WebAssembly module rather than a WASI2 component", () => {
  archive(listing, modes, manifest, Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]));

  expect(() => assertZedCandidate("/checkout", "zed.tar.gz")).toThrow("WASI2 component");
});
