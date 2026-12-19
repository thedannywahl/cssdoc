import { mergeConfig, type UserConfig } from "vite-plus";

import { standardLibraryConfig } from "../../vite.shared.ts";

const config: UserConfig = mergeConfig(standardLibraryConfig, {
  pack: { entry: ["src/index.ts", "src/migrate.ts"], exports: false },
});

export default config;
