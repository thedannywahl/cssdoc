<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  kind: "next" | "archive";
}>();
const latestLink = computed(() => "/");
</script>

<template>
  <div class="docs-version-banner" :class="`docs-version-banner--${props.kind}`" role="status">
    <template v-if="props.kind === 'next'">
      <strong>Preview</strong>
      <span> You’re viewing next-release documentation.</span>
    </template>
    <template v-else>
      <strong>Archived</strong>
      <span> You’re viewing archived documentation.</span>
      <a :href="latestLink">Latest version</a>
    </template>
  </div>
</template>
