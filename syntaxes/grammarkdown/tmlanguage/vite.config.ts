import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { libraryConfig } from "../../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  libraryConfig,
  defineConfig({
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        check: "vp check",
        "type-check": "tsc --noEmit",
        publint: "publint",
        attw: "node ../../../scripts/package/check-package-types.mts",
        generate: {
          command:
            "vp run -t build && node scripts/generate.mts && vp fmt grammarkdown.tmLanguage.json",
          cache: false,
        },
      },
    },
    pack: {
      // Hand-managed: we expose an extra ./grammarkdown.tmLanguage.json subpath that auto-exports drops.
      exports: false,
    },
  }),
);
export default config;
