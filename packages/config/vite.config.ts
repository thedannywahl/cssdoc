import { mergeConfig, type UserConfig } from "vite-plus";

import { standardLibraryConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(standardLibraryConfig, {
  pack: { entry: ["src/index.ts", "src/migrate.ts"] },
});

export default config;
