import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { baseConfig } from "../../vite.shared.ts";

// This package is bundled with esbuild (see the `build` task), not `vp pack`, because a VS Code
// extension client must ship as CommonJS and the server is a separate ESM bundle. Vite+ still handles
// format, lint, and typecheck via `vp check`.
const config: UserConfig = mergeConfig(
  baseConfig,
  defineConfig({
    run: {
      tasks: {
        build: "node scripts/build.mts",
        check: "vp check",
        "type-check":
          "tsc --noEmit && tsc --noEmit -p tsconfig.latest-vscode.json && tsc --noEmit -p examples/tsconfig.json",
        test: "vp test",
        "test:vsix": { command: "node tests/vsix/scripts/cli.mts", cache: false },
        icon: { command: "node scripts/gen-icon.mts", cache: false },
        package: {
          command: "vp run -t build && vsce package --no-dependencies -o cssdoc.vsix",
          cache: false,
        },
        "package:preview": {
          command: "vp run -t build && vsce package --no-dependencies --pre-release -o cssdoc.vsix",
          cache: false,
        },
      },
    },
  }),
);

export default config;
