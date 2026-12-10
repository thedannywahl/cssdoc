/// <reference types="vite-plus/client" />

// VitePress theme styles and raw imports.
declare module "*.css";

declare module "*?raw" {
  const content: string;
  export default content;
}

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}
