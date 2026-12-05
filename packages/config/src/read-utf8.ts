import { readFileSync } from "node:fs";

/** Reads UTF-8 without replacing malformed bytes or dropping a byte-order mark. */
export function readUtf8File(path: string): string {
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
}
