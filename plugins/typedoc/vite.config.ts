import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { libraryConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  libraryConfig,
  defineConfig({
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        check: "vp check",
        "type-check": "node ../../node_modules/typescript/bin/tsc --noEmit",
        publint: "publint",
        attw: "node ../../scripts/package/check-package-types.mts",
      },
    },
  }),
);

export default config;
