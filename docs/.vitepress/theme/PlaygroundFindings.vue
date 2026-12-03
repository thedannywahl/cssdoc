<script setup lang="ts">
import type { PlaygroundDiagnostic } from "./playground/model/playground-types.ts";

defineProps<{
  diagnostics: PlaygroundDiagnostic[];
  error: string | undefined;
}>();
</script>

<template>
  <div class="pg__findings">
    <p v-if="!diagnostics.length && !error" class="pg__ok">✓ No lint issues</p>
    <p
      v-for="(diagnostic, index) in diagnostics"
      :key="index"
      class="pg__diag"
      :class="`pg__diag--${diagnostic.severity}`"
    >
      <code>{{ diagnostic.rule }}</code> {{ diagnostic.message }}
    </p>
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
