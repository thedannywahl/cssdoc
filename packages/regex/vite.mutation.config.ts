import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import base from "./vite.config.ts";

const config: UserConfig = mergeConfig(
  base,
  defineConfig({ test: { include: ["tests/definitions.test.ts"] } }),
);

export default config;
