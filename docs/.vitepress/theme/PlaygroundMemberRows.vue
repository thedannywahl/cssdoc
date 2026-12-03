<script setup lang="ts">
import { inline } from "./playground/model/playground-prose.ts";

defineProps<{
  items: Array<{
    name: string;
    description: string | undefined;
    value: string | undefined;
    deprecated: string | undefined;
  }>;
}>();
</script>

<template>
  <div v-for="member in items" :key="member.name" class="pg__member">
    <code>{{ member.name }}</code>
    <span v-if="member.value !== undefined" class="pg__pill">{{ member.value }}</span>
    <span v-if="member.deprecated" class="pg__badge">{{ member.deprecated }}</span>
    <span v-if="member.description" class="pg__desc" v-html="inline(member.description)"></span>
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
