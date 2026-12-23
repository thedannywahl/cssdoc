import type * as ChildProcess from "node:child_process";

import { vi } from "vite-plus/test";

/** Provides native child-process execution for release fixtures. */
export async function nativeExecution(): Promise<{
  native: typeof ChildProcess;
  executeFixture: (command: string, args: string[], options?: { cwd?: string }) => string;
}> {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
    native.execFileSync(command, args, { ...options, encoding: "utf8" });

  return { native, executeFixture };
}

/** Builds a native CLI call for asserting invocation failures. */
export function nativeCliInvocation(
  native: typeof ChildProcess,
  script: string,
  root: string,
  env: NodeJS.ProcessEnv,
): () => string | Buffer {
  return () => native.execFileSync(process.execPath, [script], { cwd: root, env, stdio: "pipe" });
}
