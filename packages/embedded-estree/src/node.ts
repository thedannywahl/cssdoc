/**
 * Node.js parser selection for embedded CSS host sources.
 *
 * @module \@cssdoc/embedded-estree/node
 */
import { createRequire } from "node:module";

import { detectEmbeddedHost, type EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeHostOptions } from "./host-adapter.ts";

/** Loads optional parser adapters synchronously for Node hosts. */
const require = createRequire(import.meta.url);
/** Creates the scanner and resolver for one JavaScript source. */
type AdapterFactory = (
  filename: string,
) => Pick<
  EmbeddedOptions,
  "scanJavaScript" | "resolveInterpolations" | "findUndocumentedSelectorReferences"
> &
  Partial<
    Pick<
      EstreeHostOptions,
      "getProgram" | "analyzeTemplates" | "applyLocalSelectorContexts" | "applyTemplateMetadata"
    >
  >;

/** Checks a loaded module for its expected adapter factory. */
function hasFactory(value: unknown, name: string): value is Record<string, AdapterFactory> {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof Object.getOwnPropertyDescriptor(value, name)?.value === "function"
  );
}

/** Reads the expected adapter or reports a broken installation. */
function adapterFactory(module: unknown, name: string): AdapterFactory {
  if (!hasFactory(module, name)) throw new TypeError(`Embedded parser adapter lacks ${name}`);
  return module[name];
}

/** Recognizes native binding failures, not ordinary adapter or parse errors. */
function nativeBindingUnavailable(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.startsWith("Cannot find native binding.") ||
      error.message === "Failed to load native binding")
  );
}

/**
 * Select Oxc lazily, falling back to Babel only when its native binding is unavailable.
 *
 * Install both optional peers to enable fallback. Parse errors are propagated to the caller.
 *
 * @param loadModule - Optional synchronous module loader, primarily for host integration tests.
 * @returns A source-path callback suitable for project embedded options.
 */
export function createNodeEmbeddedOptionsLoader(
  loadModule: (id: string) => unknown = require,
): AdapterFactory {
  let factory: AdapterFactory | undefined;
  return (filename) => {
    if (detectEmbeddedHost(filename) !== "js") return {};
    if (!factory) {
      try {
        factory = adapterFactory(
          loadModule("@cssdoc/embedded-estree/oxc"),
          "createOxcEmbeddedOptions",
        );
      } catch (error) {
        if (!nativeBindingUnavailable(error)) throw error;
        factory = adapterFactory(
          loadModule("@cssdoc/embedded-estree/babel"),
          "createBabelEmbeddedOptions",
        );
      }
    }
    return factory(filename);
  };
}
