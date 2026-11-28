<script setup lang="ts">
defineProps<{ active: string; presets: Record<string, { label: string }> }>();
const emit = defineEmits<{ select: [key: string] }>();
</script>

<template>
  <div class="pg__presets" role="group" aria-label="Convention preset">
    <button
      v-for="(preset, key) in presets"
      :key="key"
      type="button"
      class="pg__preset"
      :class="{ 'is-active': active === key }"
      @click="emit('select', key)"
    >
      {{ preset.label }}
    </button>
  </div>
</template>

<style scoped src="./playground.css"></style>
