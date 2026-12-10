import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { baseConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  baseConfig,
  defineConfig({
    root: import.meta.dirname,
    pack: { entry: ["src/index.ts", "src/docs.ts"], dts: true },
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        check: "vp check",
        publint: "publint",
        attw: "node ../../scripts/package/check-package-types.mts",
        "type-check": "tsc --noEmit",
      },
    },
  }),
);

export default config;
