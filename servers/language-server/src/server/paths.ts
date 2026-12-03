import { fileURLToPath } from "node:url";

/** The absolute file path for a document URI, or `undefined` for non-file URIs. */
export const fsPathOf = (uri: string): string | undefined => {
  try {
    return fileURLToPath(uri);
  } catch {
    return undefined;
  }
};
