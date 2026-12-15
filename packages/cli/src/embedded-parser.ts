import { createRequire } from "node:module";

import type { ProjectEmbeddedOptions } from "@cssdoc/config";
import { detectEmbeddedHost } from "@cssdoc/embedded";

/** Loads optional parser adapters synchronously for the CLI's synchronous API. */
const require = createRequire(import.meta.url);
/** Creates the scanner and resolver for one JavaScript source. */
type AdapterFactory = (filename: string) => ReturnType<ProjectEmbeddedOptions>;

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

/** Recognizes the native loader's binding-specific failures, not ordinary parse errors. */
function nativeBindingUnavailable(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.startsWith("Cannot find native binding.") ||
      error.message === "Failed to load native binding")
  );
}

/** Loads Oxc once, falling back only when its native binding is unavailable. */
export function createEmbeddedOptionsLoader(
  loadModule: (id: string) => unknown = require,
): ProjectEmbeddedOptions {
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
