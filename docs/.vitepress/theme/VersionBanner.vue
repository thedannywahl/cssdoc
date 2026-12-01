<script setup lang="ts">
import { useVersionSwitcher } from "@viteplus/versions/components/version-switcher.component";
import { useData } from "vitepress";
import VPLink from "vitepress/dist/client/theme-default/components/VPLink.vue";
import { computed, onBeforeUnmount, onMounted, ref, toRef } from "vue";

const props = defineProps<{
  kind: "next" | "archive" | "current-home";
}>();
const kind = toRef(props, "kind");
const bannerWrapper = ref<HTMLElement>();
const { theme } = useData<{
  versioning: { latestVersion: string };
  currentHomeBanner: { label: string; text: string; link: string; linkText: string };
}>();
const { createVersionMenuItem } = useVersionSwitcher({});
const currentReleaseLink = computed(
  () => createVersionMenuItem(theme.value.versioning.latestVersion).link,
);

onMounted(() => {
  const nav = document.querySelector(".VPNav");
  const navBar = nav?.querySelector(".VPNavBar");
  if (bannerWrapper.value && navBar) navBar.after(bannerWrapper.value);
});

onBeforeUnmount(() => {
  bannerWrapper.value?.remove();
});
</script>

<template>
  <div ref="bannerWrapper" class="docs-version-banner-wrapper">
    <div class="docs-version-banner" :class="`docs-version-banner--${kind}`" role="status">
      <template v-if="kind === 'next'">
        <span class="docs-version-banner__label">Preview</span>
        <span>: You're viewing next-release documentation.</span>
        <VPLink :href="currentReleaseLink">View the current release.</VPLink>
      </template>
      <template v-else-if="kind === 'archive'">
        <span class="docs-version-banner__label">Archived</span>
        <span>: You're viewing documentation for an older release.</span>
        <VPLink :href="currentReleaseLink">View the current release.</VPLink>
      </template>
      <template v-else>
        <span class="docs-version-banner__label">{{ theme.currentHomeBanner.label }}</span>
        <span>{{ ": " + theme.currentHomeBanner.text + " " }}</span>
        <VPLink :href="theme.currentHomeBanner.link">{{ theme.currentHomeBanner.linkText }}</VPLink>
      </template>
    </div>
  </div>
</template>

<style scoped>
/* Increase navbar height when the version banner is present, used to prevent content overlap */
:global(.Layout:has(.docs-version-banner)) {
  :global(&) {
    --vp-nav-height: 6.375rem;
  }

  :global(.VPNavBar) {
    --vp-nav-height: 4rem;
  }
}

:global(
  .Layout:has(.docs-version-banner--next, .docs-version-banner--archive)
    .VPSocialLinks
    li:has(a[href$="/llms.txt"])
) {
  display: none;
}

@media (min-width: 60rem) {
  :global(.VPNavBar.has-sidebar + .docs-version-banner-wrapper) {
    margin-left: calc(var(--vp-sidebar-width) + 2px);
  }
}

.docs-version-banner-wrapper {
  background: var(--vp-nav-bg-color);
}

.docs-version-banner {
  pointer-events: auto;
  min-height: 2.25rem;
  padding-block: 0.5rem;
  padding-inline: 1.5rem 0.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.875rem;
  text-align: center;
}

.docs-version-banner--next {
  background: var(--vp-c-important-soft);

  .docs-version-banner__label {
    color: var(--vp-c-important-1);
  }
}
.docs-version-banner--archive {
  background: var(--vp-c-warning-soft);

  .docs-version-banner__label {
    color: var(--vp-c-warning-1);
  }
}

.docs-version-banner--current-home {
  background: var(--vp-c-brand-soft);

  .docs-version-banner__label {
    color: var(--vp-c-brand-1);
  }
}

.docs-version-banner__label {
  font-weight: 700;
}

.docs-version-banner a {
  margin-left: 0.75rem;
  font-weight: 700;
}
</style>
