import type {
  RecordMetadataResolver,
  UndocumentedSelectorReferenceResolver,
} from "@cssdoc/embedded";
import { expect, test, vi } from "vite-plus/test";

import { createNodeEmbeddedOptionsLoader } from "../src/node.ts";

test("loads Oxc lazily and reuses its adapter factory", () => {
  const createOxcEmbeddedOptions = vi.fn<(filename: string) => object>(() => ({}));
  const load = vi.fn<(id: string) => unknown>(() => ({ createOxcEmbeddedOptions }));
  const embedded = createNodeEmbeddedOptionsLoader(load);

  expect(embedded("card.css")).toEqual({});
  expect(load).not.toHaveBeenCalled();

  embedded("card.ts");
  embedded("other.tsx");

  expect(load).toHaveBeenCalledOnce();
  expect(createOxcEmbeddedOptions).toHaveBeenCalledTimes(2);
});

test("exposes host metadata callbacks from the selected adapter", () => {
  const applyTemplateMetadata: RecordMetadataResolver = (_source, _projection, entries) => [
    ...entries,
  ];
  const findUndocumentedSelectorReferences: UndocumentedSelectorReferenceResolver = () => [];
  const embedded = createNodeEmbeddedOptionsLoader(() => ({
    createOxcEmbeddedOptions: () => ({
      applyTemplateMetadata,
      findUndocumentedSelectorReferences,
    }),
  }));

  expect(embedded("card.ts").applyTemplateMetadata).toBe(applyTemplateMetadata);
  expect(embedded("card.ts").findUndocumentedSelectorReferences).toBe(
    findUndocumentedSelectorReferences,
  );
  expect(embedded("card.css").applyTemplateMetadata).toBeUndefined();
});

test("falls back to Babel only when Oxc's native binding cannot load", () => {
  const createBabelEmbeddedOptions = vi.fn<(filename: string) => object>(() => ({}));
  const load = vi.fn<(id: string) => unknown>((id) => {
    if (id.endsWith("/oxc")) {
      throw new Error("Cannot find native binding. Missing optional package.");
    }
    return { createBabelEmbeddedOptions };
  });
  const embedded = createNodeEmbeddedOptionsLoader(load);

  embedded("card.ts");
  embedded("other.ts");

  expect(load).toHaveBeenCalledTimes(2);
  expect(createBabelEmbeddedOptions).toHaveBeenCalledTimes(2);
});

test("does not hide adapter load or host parse errors", () => {
  const loadError = new Error("Unexpected adapter error");

  expect(() =>
    createNodeEmbeddedOptionsLoader(() => {
      throw loadError;
    })("card.ts"),
  ).toThrow(loadError);

  const parseError = new SyntaxError("Invalid source");
  const load = vi.fn<(id: string) => unknown>(() => ({
    createOxcEmbeddedOptions: () => {
      throw parseError;
    },
  }));

  expect(() => createNodeEmbeddedOptionsLoader(load)("card.ts")).toThrow(parseError);
  expect(load).toHaveBeenCalledOnce();
});
