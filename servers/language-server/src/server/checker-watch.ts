import { extname } from "node:path";

/** Identifies source and configuration files that can affect TypeScript inference. */
export function isCheckerInput(path: string): boolean {
  return [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json", ".jsonc"].includes(
    extname(path).toLowerCase(),
  );
}

/** Configuration changes may alter options, project membership, or module resolution. */
export function isCheckerConfiguration(path: string): boolean {
  const extension = extname(path).toLowerCase();
  return extension === ".json" || extension === ".jsonc";
}
