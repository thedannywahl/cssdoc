import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { standardLibraryConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(
  standardLibraryConfig,
  defineConfig({ pack: { entry: ["src/index.ts", "src/output.ts"] } }),
);

export default config;
