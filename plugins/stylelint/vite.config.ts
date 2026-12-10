import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { libraryConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  libraryConfig,
  defineConfig({
    lint: { ignorePatterns: ["src/index.d.ts"] },
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        check: "vp check",
        "type-check": "tsc --noEmit",
        publint: "publint",
        attw: "node ../../scripts/package/check-package-types.mts",
      },
    },
  }),
);

export default config;
