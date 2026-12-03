<script setup lang="ts">
import CodeEditor from "./CodeEditor.vue";

defineProps<{ modelValue: string; schema: string; error: string | undefined }>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
</script>

<template>
  <div class="pg__row pg__row--config">
    <div class="pg__cell">
      <CodeEditor
        :model-value="modelValue"
        lang="json"
        @update:model-value="emit('update:modelValue', $event)"
      />
      <p v-if="error" class="pg__error">⚠ Invalid JSON — {{ error }}</p>
    </div>
    <div class="pg__cell">
      <CodeEditor :model-value="schema" lang="json" readonly />
    </div>
  </div>
</template>

<style scoped src="../../styles/playground.css"></style>
