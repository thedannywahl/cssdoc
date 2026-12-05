import type { DefaultTheme } from "vitepress";

/** Search remains local and isolated by VitePress locale. */
export const search: DefaultTheme.Config["search"] = { provider: "local" };
