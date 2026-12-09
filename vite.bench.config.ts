import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import rootConfig from "./vite.config.ts";

const config: UserConfig = mergeConfig(
  rootConfig,
  defineConfig({
    test: {
      experimental: { viteModuleRunner: false },
      benchmark: { exclude: rootConfig.test?.exclude },
    },
  }),
);

export default config;
