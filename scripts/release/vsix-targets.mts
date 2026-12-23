import { execFileSync } from "node:child_process";

/** Desktop targets with TypeScript 7 native compiler packages. */
export const VSIX_TARGETS = [
  "darwin-arm64",
  "darwin-x64",
  "linux-arm64",
  "linux-x64",
  "win32-x64",
] as const;

/** Supported desktop platforms for platform-specific VSIX output. */
export type VsixTarget = (typeof VSIX_TARGETS)[number];

/** Checks a target string against the supported desktop runtime set. */
export function isVsixTarget(target: string): target is VsixTarget {
  return VSIX_TARGETS.some((supported) => supported === target);
}

/** Returns the VS Code target for the current host when the extension supports it. */
export function currentVsixTarget(
  platform: string = process.platform,
  architecture: string = process.arch,
): VsixTarget {
  const target = `${platform}-${architecture}`;
  if (!isVsixTarget(target)) {
    throw new Error(`Unsupported VS Code extension target: ${target}`);
  }
  return target;
}

/** Resolves the TypeScript 7 native compiler package name for one VS Code target. */
export function typescriptRuntimePackage(target: VsixTarget): string {
  return `@typescript/typescript-${target}`;
}

/** Names a platform-specific VSIX candidate. */
export function vsixFilename(target: VsixTarget): string {
  return `cssdoc-${target}.vsix`;
}

/** Reads the platform encoded in a VSIX manifest without extracting archive paths. */
export function readVsixTarget(path: string): VsixTarget {
  const manifest = execFileSync("unzip", ["-p", path, "extension.vsixmanifest"], {
    encoding: "utf8",
  });
  const targets = VSIX_TARGETS.filter((target) => manifest.includes(`TargetPlatform="${target}"`));
  if (targets.length !== 1) throw new Error(`VSIX has an invalid target platform: ${path}`);
  return targets[0];
}

/** Ensures a VSIX contains the requested platform tag. */
export function assertVsixTarget(path: string, expected: VsixTarget): void {
  if (readVsixTarget(path) !== expected) {
    throw new Error(`VSIX target doesn't match ${expected}: ${path}`);
  }
}
