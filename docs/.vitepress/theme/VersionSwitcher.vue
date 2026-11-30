<script setup lang="ts">
import { useData, useRoute } from "vitepress";
import { computed } from "vue";

import { CURRENT_DOCS_VERSION, LEGACY_DOCS_VERSION, docsVersionPath } from "./docs-version.ts";

const route = useRoute();
const { site } = useData();
const currentPath = computed(() =>
  globalThis.location === undefined ? route.path : globalThis.location.pathname,
);
</script>

<template>
  <details class="docs-version-switcher">
    <summary>{{ CURRENT_DOCS_VERSION }}</summary>
    <div class="docs-version-switcher-menu">
      <a
        :href="docsVersionPath(currentPath, site.base, '1.0.0')"
        :aria-current="!route.path.startsWith('/0.20.0/') ? 'page' : undefined"
      >
        <span>{{ CURRENT_DOCS_VERSION }}</span>
        <span class="docs-version-status">current</span>
      </a>
      <a
        :href="docsVersionPath(currentPath, site.base, '0.20.0')"
        :aria-current="route.path.startsWith('/0.20.0/') ? 'page' : undefined"
      >
        <span>{{ LEGACY_DOCS_VERSION }}</span>
      </a>
    </div>
  </details>
</template>
