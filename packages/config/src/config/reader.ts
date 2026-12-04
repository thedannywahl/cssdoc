import { readFileSync } from "node:fs";

import { maskLeadingBom } from "@cssdoc/core/lite";
import { type ParseError, parse as parseJsonc, printParseErrorCode } from "jsonc-parser";

import type { RawConfig } from "./types.ts";
import { validateRawConfigSchema } from "./validator.ts";

/** Rejects unsupported config versions before interpreting any other fields. */
function validateConfigVersion(raw: unknown, messages: string[]): boolean {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    messages.push("Config must be a JSON object with configVersion 1.");
    return false;
  }
  if (!Object.hasOwn(raw, "configVersion")) {
    messages.push(
      "Missing required configVersion; expected 1. Migrate legacy configs with cssdoc migrate-config.",
    );
    return false;
  }
  const configVersion: unknown = Reflect.get(raw, "configVersion");
  if (configVersion !== 1) {
    const migration =
      configVersion === 0 ? " Migrate legacy configs with cssdoc migrate-config." : "";
    messages.push(
      `Unsupported configVersion ${JSON.stringify(configVersion)}; expected 1.${migration}`,
    );
    return false;
  }
  return true;
}

/** Parses JSONC from disk and records syntax errors without throwing. */
function parseConfig(filePath: string, messages: string[]): unknown {
  const parseErrors: ParseError[] = [];
  const raw: unknown = parseJsonc(maskLeadingBom(readFileSync(filePath, "utf8")), parseErrors, {
    allowTrailingComma: true,
  });
  if (parseErrors.length > 0 || raw === undefined) {
    for (const err of parseErrors) {
      messages.push(`Invalid JSON at offset ${err.offset}: ${printParseErrorCode(err.error)}`);
    }
    if (parseErrors.length === 0) messages.push("Invalid JSON: empty or unparseable config.");
    return undefined;
  }
  return raw;
}

/** Validates the parsed value against the config schema and collects failures. */
function validateConfig(raw: unknown, messages: string[]): RawConfig | undefined {
  if (!validateConfigVersion(raw, messages)) return undefined;
  if (validateRawConfigSchema(raw)) return raw;
  reportSchemaErrors(messages);
  return undefined;
}

/** Adds schema validation failures to the config diagnostics. */
function reportSchemaErrors(messages: string[]): undefined {
  for (const err of validateRawConfigSchema.errors ?? []) {
    const property: unknown = err.params.additionalProperty;
    const detail =
      err.keyword === "additionalProperties" && typeof property === "string"
        ? `: ${JSON.stringify(property)}`
        : "";
    messages.push(
      `Schema error at ${err.instancePath || "/"}: ${err.message ?? "invalid"}${detail}`,
    );
  }
  return undefined;
}

/** Reads and validates one config file, returning undefined when it is invalid. */
export function readConfig(filePath: string, messages: string[]): RawConfig | undefined {
  const raw = parseConfig(filePath, messages);
  return raw === undefined ? undefined : validateConfig(raw, messages);
}
