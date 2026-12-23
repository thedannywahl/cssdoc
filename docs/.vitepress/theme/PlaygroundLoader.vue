<script setup lang="ts">
import { onErrorCaptured, onMounted, shallowRef, type Component } from "vue";

defineOptions({ inheritAttrs: false });

const playground = shallowRef<Component>();
const failed = shallowRef(false);

function reportFailure(error: unknown): void {
  console.error("Failed to load the CSSDoc playground:", error);
  failed.value = true;
}

onErrorCaptured((error) => {
  reportFailure(error);
  return false;
});

onMounted(async () => {
  try {
    await import("./playground-polyfills.ts");
    playground.value = (await import("./VersionedPlayground.vue")).default;
  } catch (error) {
    reportFailure(error);
  }
});
</script>

<template>
  <p v-if="failed" role="alert">The playground couldn't load. Reload the page and try again.</p>
  <component :is="playground" v-else-if="playground" v-bind="$attrs" />
  <p v-else role="status">Loading playground...</p>
</template>
