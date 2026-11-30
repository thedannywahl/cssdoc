<script setup lang="ts">
import { toRef } from "vue";

const props = defineProps<{
  kind: "next";
}>();
const kind = toRef(props, "kind");
</script>

<template>
  <div class="docs-version-banner" :class="`docs-version-banner--${kind}`" role="status">
    <template v-if="kind === 'next'">
      <strong>Preview</strong>
      <span> You’re viewing next-release documentation.</span>
    </template>
  </div>
</template>
