import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { baseConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  baseConfig,
  defineConfig({
    root: import.meta.dirname,
    pack: {
      entry: "src/index.ts",
      dts: true,
    },
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        "fallow:mutation:plan": {
          cache: false,
          command:
            "vp exec fallow mutation src/definitions/tier-0-primitives.ts --config fallow.mutation.json --operators regex-literal --plan --max-mutants 5 --concurrency 1 --runner-config vite.mutation.config.ts --format json --quiet --no-cache",
        },
        "fallow:mutation": {
          cache: false,
          command:
            "vp exec fallow mutation src/definitions/tier-0-primitives.ts --config fallow.mutation.json --operators regex-literal --max-mutants 5 --time-budget 90s --concurrency 1 --setup-timeout 60s --runner-config vite.mutation.config.ts --format json --quiet --no-cache",
        },
        check: "vp check",
        publint: "publint",
        attw: "node ../../scripts/package/check-package-types.mts",
        "type-check": "tsc --noEmit",
      },
    },
  }),
);

export default config;
