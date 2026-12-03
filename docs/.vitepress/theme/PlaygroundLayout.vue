<script setup lang="ts">
import CodeEditor from "./CodeEditor.vue";
import type { PlaygroundDiagnostic } from "./playground/model/playground-types.ts";
import type { Preset } from "./playground/model/presets.ts";
import PlaygroundConfigEditor from "./PlaygroundConfigEditor.vue";
import PlaygroundHtmlOutput from "./PlaygroundHtmlOutput.vue";
import PlaygroundPresetBar from "./PlaygroundPresetBar.vue";

defineProps<{
  active: string;
  presets: Record<string, Preset>;
  schemaJson: string;
  config: string;
  configError: string | undefined;
  css: string;
  html: string;
  version?: "0.18" | "0.19" | "0.20";
  bases: string[];
  diagnostics: PlaygroundDiagnostic[];
}>();
const emit = defineEmits<{
  select: [key: string];
  "update:config": [value: string];
  "update:css": [value: string];
  "update:html": [value: string];
}>();
</script>

<template>
  <div class="pg">
    <PlaygroundPresetBar :active="active" :presets="presets" @select="emit('select', $event)" />
    <h2 class="pg__label">cssdoc.jsonc</h2>
    <PlaygroundConfigEditor
      :model-value="config"
      :schema="schemaJson"
      :error="configError"
      @update:model-value="emit('update:config', $event)"
    />
    <h2 class="pg__label">tabs.css</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor
          :model-value="css"
          lang="css"
          :version="version"
          @update:model-value="emit('update:css', $event)"
        />
      </div>
      <slot />
    </div>
    <h2 class="pg__label">tabs.html</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor
          :model-value="html"
          lang="html"
          @update:model-value="emit('update:html', $event)"
        />
      </div>
      <PlaygroundHtmlOutput :bases="bases" :diagnostics="diagnostics" />
    </div>
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
