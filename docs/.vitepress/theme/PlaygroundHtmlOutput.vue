<script setup lang="ts">
import type { PlaygroundDiagnostic } from "./playground/model/playground-types.ts";

defineProps<{ bases: string[]; diagnostics: PlaygroundDiagnostic[] }>();
</script>

<template>
  <div class="pg__cell pg__resolved">
    <p v-if="bases.length" class="pg__meta">
      References <code v-for="base in bases" :key="base">.{{ base }}</code>
    </p>
    <div class="pg__findings">
      <p v-if="!diagnostics.length" class="pg__ok">✓ No usage findings</p>
      <p
        v-for="(diagnostic, index) in diagnostics"
        :key="index"
        class="pg__diag"
        :class="`pg__diag--${diagnostic.severity}`"
      >
        <code>{{ diagnostic.rule }}</code><br />{{ diagnostic.message }}
      </p>
    </div>
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
