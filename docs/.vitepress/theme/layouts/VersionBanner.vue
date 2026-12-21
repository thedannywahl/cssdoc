<script setup lang="ts">
import { useVersionSwitcher } from "@viteplus/versions/components/version-switcher.component.ts";
import { useData } from "vitepress";
import { banner, type BannerRule, type BannerThemeConfig } from "vitepress-plugin-banner";
import { computed } from "vue";

const props = defineProps<{
  kind: "next" | "archive" | "current-preview" | "current";
}>();
const { theme, frontmatter } = useData<
  BannerThemeConfig & { versioning: { latestVersion: string } }
>();
const { createVersionMenuItem } = useVersionSwitcher({});
const layout = computed(() => {
  const value: unknown = frontmatter.value.layout;
  return typeof value === "string" || typeof value === "boolean" ? value : undefined;
});

/** Keep release semantics and dynamic version links in the consuming site. */
function resolveRule(rule: Readonly<BannerRule>): BannerRule | false {
  if (rule.id === "next" || rule.id === "archive") {
    if (rule.id !== props.kind) return false;
    return {
      ...rule,
      link: {
        href: createVersionMenuItem(theme.value.versioning.latestVersion).link,
        text: rule.link?.text ?? "View the current release.",
      },
    };
  }
  if (rule.id === "current-preview" && props.kind !== "current-preview") return false;
  return { ...rule };
}
</script>

<template>
  <banner.Layout :layout="layout" :resolve-rule="resolveRule">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </banner.Layout>
</template>
