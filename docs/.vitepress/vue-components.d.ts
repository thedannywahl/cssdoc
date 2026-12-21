import type VitePressMermaid from "./plugins/mermaid/index.vue";

declare module "vue" {
  export interface GlobalComponents {
    VitepressMermaid: typeof VitePressMermaid;
  }
}
