import { defineClientComponent } from "vitepress";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { h } from "vue";

import VitePressMermaid from "../plugins/vitepress-mermaid/index.vue";
import VersionSwitcher from "./VersionSwitcher.vue";

import "./custom.css";

/** Site theme with Mermaid rendering and a client-only playground. */
const theme: Theme = {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      "nav-bar-content-after": () => h(VersionSwitcher),
    }),
  enhanceApp({ app }): void {
    // Renders ```mermaid fences (rewritten to <vitepress-mermaid> by the markdown-it plugin).
    app.component("vitepress-mermaid", VitePressMermaid);

    // Client-only: the playground imports the browser-native parser/linter; keep it out of SSR so
    // css-tree never loads on the server and the editable textarea can't cause hydration mismatches.
    app.component(
      "CssdocPlayground",
      defineClientComponent(() => import("./CssdocPlayground.vue")),
    );
  },
};

export default theme;
