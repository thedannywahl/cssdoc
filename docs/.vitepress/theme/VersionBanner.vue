<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, toRef } from "vue";

const props = defineProps<{
  kind: "next";
}>();
const kind = toRef(props, "kind");
const banner = ref<HTMLElement>();

onMounted(() => {
  const nav = document.querySelector(".VPNav");
  const navBar = nav?.querySelector(".VPNavBar");
  if (banner.value && navBar) navBar.after(banner.value);
});

onBeforeUnmount(() => {
  banner.value?.remove();
});
</script>

<template>
  <div
    ref="banner"
    class="docs-version-banner"
    :class="`docs-version-banner--${kind}`"
    role="status"
  >
    <template v-if="kind === 'next'">
      <strong>Preview</strong>
      <span> You’re viewing next-release documentation.</span>
      <a href="/">View the current release.</a>
    </template>
  </div>
</template>

<style scoped>
:global(.Layout:has(.docs-version-banner)) {
  --vp-nav-height: 6.375rem;
}

:global(.VPNavBar) {
  --vp-nav-height: 4rem;
}

.has-sidebar + .docs-version-banner {
  margin-left: calc(var(--vp-sidebar-width) + 2px);
}

.docs-version-banner {
  z-index: var(--vp-z-index-nav);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 2.25rem;
  padding-block: 0.5rem;
  padding-inline: 1.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.875rem;
  text-align: center;
}

.docs-version-banner--next strong {
  color: var(--vp-c-important-1);
}

.docs-version-banner--archive strong {
  color: var(--vp-c-warning-1);
}

.docs-version-banner a {
  margin-left: 0.35rem;
  font-weight: 600;
}
</style>
