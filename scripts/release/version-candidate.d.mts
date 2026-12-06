/** Verify and stage an exact-source candidate without executing its contents. */
export function applyCandidate(
  root: string,
  metadata: unknown,
  patch: Buffer,
  source: string,
  expectedTree: string,
  expectedHash: string,
): void;

/** Verify and stage a version candidate with a valid release mode. */
export function validateCandidate(
  root: string,
  metadata: unknown,
  patch: Buffer,
  source: string,
  expectedTree: string,
  expectedHash: string,
): void;
