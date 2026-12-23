<script setup lang="ts">
import type { PlaygroundDiagnostic } from "../model/playground-types.ts";
import type { Preset } from "../model/presets.ts";
import CodeEditor from "./CodeEditor.vue";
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
  version?: "0.20";
  source?: "embedded";
  bases: string[];
  diagnostics: PlaygroundDiagnostic[];
  usageError?: string;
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
    <h2 class="pg__label">{{ source === "embedded" ? "component.html" : "tabs.css" }}</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor
          :key="source ?? 'css'"
          :model-value="css"
          :lang="source === 'embedded' ? 'html' : 'css'"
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
      <PlaygroundHtmlOutput :bases="bases" :diagnostics="diagnostics" :error="usageError" />
    </div>
  </div>
</template>

<style scoped src="../../styles/playground.css"></style>
