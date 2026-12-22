import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { env, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { downloadAndUnzipVSCode } from "@vscode/test-electron";
import { type } from "arktype";
import { build } from "esbuild";

import { esbuildTsconfig } from "../../../../scripts/esbuild-tsconfig.mts";
import { VsixEvidence } from "../../../../scripts/release/vsix-evidence.mts";
import {
  assertVsixTarget,
  currentVsixTarget,
  readVsixTarget,
  typescriptRuntimePackage,
  vsixFilename,
  type VsixTarget,
} from "../../../../scripts/release/vsix-targets.mts";
import { VsixManifest, VSIX_PROBE_CSS } from "./contract.mts";

/** Repository-owned report and download-cache location. */
const root = fileURLToPath(new URL("../../../../", import.meta.url));

/** Windows archives may omit Unix file-type bits, but known special types remain unsafe. */
export function isSafeVsixMode(mode: string, target: VsixTarget): boolean {
  return (
    mode.length === 10 &&
    (mode.startsWith("-") ||
      mode.startsWith("d") ||
      (target.startsWith("win32-") && mode.startsWith("?")))
  );
}

/** Splits archive listings without treating Windows line endings as filename characters. */
export function parseVsixEntries(listing: string): string[] {
  return listing.replace(/\r?\n$/u, "").split(/\r?\n/u);
}

/** Required installed-host evidence, written only after activation and hover succeed. */
const HostReport = VsixEvidence.omit("sha256");

/** Metadata identifying the packaged native TypeScript runtime. */
const RuntimeMetadata = type({ name: "string", version: "string" });

/** Limit installer members to safe extension paths and VSIX metadata. */
function unsafeZipPath(name: string): boolean {
  for (const character of name) {
    const point = character.codePointAt(0);
    if (point !== undefined && (point < 32 || point === 127)) return true;
  }
  const segments = name.split("/");
  return (
    name.includes("\\") ||
    segments.some((segment) => segment === "." || segment === "..") ||
    segments.slice(0, -1).some((segment) => !segment) ||
    (!name.startsWith("extension/") &&
      !["extension.vsixmanifest", "[Content_Types].xml"].includes(name))
  );
}

/** Checks the archive's names and file types before its metadata is trusted. */
function vsixInventoryIssues(
  entries: string[],
  modes: string[],
  required: string[],
  target: VsixTarget,
): string[] {
  const issues: string[] = [];
  if (new Set(entries).size !== entries.length) issues.push("duplicate archive entries");
  if (modes.length !== entries.length) {
    issues.push(`found ${modes.length} mode records for ${entries.length} entries`);
  }
  const unsafeModes = modes.filter((mode) => !isSafeVsixMode(mode, target));
  if (unsafeModes.length > 0) issues.push(`unsafe archive file types: ${unsafeModes.join(", ")}`);
  const missing = required.filter((name) => !entries.includes(name));
  if (missing.length > 0) issues.push(`missing required entries: ${missing.join(", ")}`);
  if (entries.includes("extension/dist/server.cjs")) issues.push("legacy CommonJS server bundle");
  const unsafeEntries = entries.filter((name) => unsafeZipPath(name));
  if (unsafeEntries.length > 0) {
    issues.push(`unsafe archive paths: ${unsafeEntries.slice(0, 5).join(", ")}`);
  }
  return issues;
}

/** Reject unsafe paths, special files, and missing bundles before the installer sees the archive. */
export function readVsixManifest(path: string): typeof VsixManifest.infer {
  const target = readVsixTarget(path);
  const runtimePackage = typescriptRuntimePackage(target);
  const executable = target.startsWith("win32-") ? "tsc.exe" : "tsc";
  const runtime = `extension/dist/node_modules/@typescript/${runtimePackage.slice("@typescript/".length)}/lib`;
  const entries = parseVsixEntries(execFileSync("unzip", ["-Z1", path], { encoding: "utf8" }));
  const modes = execFileSync("unzip", ["-Z", "-l", path], { encoding: "utf8" })
    .split("\n")
    .map((line) => line.trim().split(" ")[0])
    .filter((mode) => mode.length === 10 && "-dlbcps?".includes(mode[0]));
  const required = [
    "extension/package.json",
    "extension/dist/extension.cjs",
    "extension/dist/server.mjs",
    "extension/dist/node_modules/typescript/package.json",
    "extension/dist/node_modules/typescript/lib/getExePath.js",
    `${runtime}/${executable}`,
    `${runtime}/lib.d.ts`,
  ];
  const issues = vsixInventoryIssues(entries, modes, required, target);
  if (issues.length > 0) {
    throw new Error(`Unsafe or incomplete VSIX inventory: ${issues.join("; ")}`);
  }
  const runtimeMetadata: unknown = JSON.parse(
    execFileSync(
      "unzip",
      [
        "-p",
        path,
        `extension/dist/node_modules/@typescript/${runtimePackage.slice("@typescript/".length)}/package.json`,
      ],
      {
        encoding: "utf8",
      },
    ),
  );
  if (!RuntimeMetadata.allows(runtimeMetadata) || runtimeMetadata.name !== runtimePackage) {
    throw new Error("VSIX TypeScript runtime metadata doesn't match its target.");
  }
  if (!target.startsWith("win32-")) {
    const executableLine = execFileSync("unzip", ["-Z", "-l", path], { encoding: "utf8" })
      .split("\n")
      .find((line) => line.endsWith(`${runtime}/${executable}`));
    if (!executableLine?.startsWith("-rwx")) {
      throw new Error("VSIX TypeScript runtime isn't executable.");
    }
  }
  return VsixManifest.assert(
    JSON.parse(execFileSync("unzip", ["-p", path, "extension/package.json"], { encoding: "utf8" })),
  );
}

/** Create a fixture-only workspace, controller extension, and user profile. */
function isolatedProfile(directory: string, engine: string) {
  const extensions = join(directory, "extensions");
  mkdirSync(extensions);
  const userData = join(directory, "user-data");
  const settings = join(userData, "User");
  mkdirSync(settings, { recursive: true });
  writeFileSync(
    join(settings, "settings.json"),
    JSON.stringify({
      "telemetry.telemetryLevel": "off",
      "update.mode": "none",
      "extensions.autoCheckUpdates": false,
      "extensions.autoUpdate": false,
    }),
  );
  const workspace = join(directory, "workspace");
  mkdirSync(workspace);
  const document = join(workspace, "fixture.css");
  writeFileSync(document, VSIX_PROBE_CSS, { flag: "wx" });
  const controller = join(directory, "controller");
  mkdirSync(controller);
  writeFileSync(
    join(controller, "package.json"),
    JSON.stringify({
      name: "cssdoc-artifact-test-host",
      publisher: "cssdoc-tests",
      version: "0.0.0",
      engines: { vscode: engine },
      main: "./index.cjs",
    }),
  );
  writeFileSync(join(controller, "index.cjs"), "exports.activate = () => {};\n");
  return { extensions, userData, workspace, document, controller };
}

/** Keep editor IPC state and credentials out of the artifact's extension host. */
function hostEnvironment(): NodeJS.ProcessEnv {
  const names = [
    "PATH",
    "HOME",
    "LANG",
    "LC_ALL",
    "TMPDIR",
    "TMP",
    "TEMP",
    "SystemRoot",
    "WINDIR",
    "APPDATA",
    "LOCALAPPDATA",
    "DISPLAY",
    "XAUTHORITY",
    "XDG_RUNTIME_DIR",
    "DBUS_SESSION_BUS_ADDRESS",
    "XDG_CONFIG_HOME",
    "XDG_CACHE_HOME",
  ];
  return Object.fromEntries(names.map((name) => [name, env[name]]));
}

/** Run the extension host with isolated installation and user-data directories. */
async function installedEvidence(
  candidate: string,
  expected: typeof VsixManifest.infer,
  cachePath: string,
  target: VsixTarget,
): Promise<typeof HostReport.infer> {
  const directory = dirname(candidate);
  if (!expected.engines.vscode.startsWith("^")) {
    throw new Error("Unsupported VS Code engine range.");
  }
  const version = type("string.semver").assert(expected.engines.vscode.slice(1));
  const executable = await downloadAndUnzipVSCode({
    version,
    cachePath,
  });
  const { extensions, userData, workspace, document, controller } = isolatedProfile(
    directory,
    expected.engines.vscode,
  );
  const runner = join(directory, "tests.cjs");
  await build({
    entryPoints: [fileURLToPath(new URL("./extension-tests.mts", import.meta.url))],
    outfile: runner,
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node24",
    tsconfigRaw: esbuildTsconfig,
    external: ["vscode"],
  });
  const report = join(directory, "report.json");
  const result = await promisify(execFile)(
    executable,
    [
      workspace,
      // Match the SDK's CI flags without changing local editor sandboxing.
      ...(process.platform === "linux" && env.GITHUB_ACTIONS === "true"
        ? ["--no-sandbox", "--disable-gpu-sandbox"]
        : []),
      "--extensions-dir",
      extensions,
      "--user-data-dir",
      userData,
      "--disable-telemetry",
      "--skip-welcome",
      "--disable-workspace-trust",
      `--extensionDevelopmentPath=${controller}`,
      `--extensionTestsPath=${runner}`,
      "--disable-updates",
      "--skip-release-notes",
    ],
    {
      timeout: 120_000,
      maxBuffer: 20 * 1024 * 1024,
      env: {
        ...hostEnvironment(),
        CSSDOC_VSCODE_VERSION: version,
        CSSDOC_VSIX_VERSION: expected.version,
        CSSDOC_SERVER_VERSION: expected.cssdoc.serverVersion,
        CSSDOC_VSIX_TARGET: target,
        CSSDOC_VSIX_EXTENSIONS: extensions,
        CSSDOC_VSIX_REPORT: report,
        CSSDOC_VSIX_DOCUMENT: document,
        CSSDOC_VSIX_PACKAGE: candidate,
      },
    },
  );
  stdout.write(result.stdout);
  if (result.stderr) console.error(result.stderr);
  const evidence = HostReport.assert(JSON.parse(readFileSync(report, "utf8")));
  if (
    evidence.vscodeVersion !== version ||
    evidence.version !== expected.version ||
    evidence.serverVersion !== expected.cssdoc.serverVersion
  ) {
    throw new Error("Installed VSIX evidence doesn't match the requested versions.");
  }
  return evidence;
}

/** Install and activate one immutable copy of the candidate in a separate VS Code profile. */
export async function checkVsix(
  path: string,
  target: VsixTarget = currentVsixTarget(),
): Promise<void> {
  if (!lstatSync(path).isFile()) throw new Error("VSIX candidate isn't a regular file.");
  const bytes = readFileSync(path);
  using temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-vsix-"));
  const candidate = join(temporary.path, "candidate.vsix");
  writeFileSync(candidate, bytes, { flag: "wx" });
  const expected = VsixManifest.assert(
    JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")),
  );
  const manifest = readVsixManifest(candidate);
  assertVsixTarget(candidate, target);
  if (target !== currentVsixTarget()) {
    throw new Error(`Cannot install ${target} VSIX on ${currentVsixTarget()}.`);
  }
  if (manifest.engines.vscode !== expected.engines.vscode) {
    throw new Error("VSIX engine doesn't match the source checkout.");
  }
  const server = type({ version: "string.semver" }).assert(
    JSON.parse(
      readFileSync(new URL("../../../language-server/package.json", import.meta.url), "utf8"),
    ),
  );
  if (
    manifest.version !== expected.version ||
    manifest.cssdoc.serverVersion !== expected.cssdoc.serverVersion ||
    manifest.cssdoc.serverVersion !== server.version
  ) {
    throw new Error("VSIX versions don't match the source checkout.");
  }
  const output = join(root, ".release-artifacts");
  mkdirSync(output, { recursive: true });
  if (!lstatSync(output).isDirectory()) throw new Error("Unsafe VSIX report directory.");
  const cache = join(output, "vscode-test");
  mkdirSync(cache, { recursive: true });
  if (!lstatSync(cache).isDirectory()) throw new Error("Unsafe VS Code download cache.");
  const evidence = await installedEvidence(candidate, expected, cache, target);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const destination = join(output, `vsix-${target}-${sha256}.json`);
  using reportDirectory = mkdtempDisposableSync(join(output, "vsix-report-"));
  const report = join(reportDirectory.path, "report.json");
  writeFileSync(
    report,
    JSON.stringify({
      ...evidence,
      sha256,
    }),
    { flag: "wx" },
  );
  renameSync(report, destination);
  stdout.write(`Verified installed candidate VSIX ${vsixFilename(target)}: ${destination}\n`);
}
