<script setup lang="ts">
import { reactive } from "vue";
import {
  J3NumberField, J3RadioGroup, J3Select, J3SettingsPanel, J3Switch, J3TextField, type J3SettingsItem,
} from "@j3w1/ui";

const items: J3SettingsItem[] = [
  { label: "Smart gaps", help: "Collapse outer gaps for a single window." },
  { label: "Wallpaper", help: "Choose the canvas." },
  { label: "Workspaces", help: "Limit open views." },
  { label: "Colour", help: "Choose an editor palette." },
  { label: "Layout", help: "Choose the view." },
  { label: "Config", help: "Local configuration folder." },
];
const values = reactive({
  gaps: true,
  wallpaper: "Black",
  workspaces: 14,
  colour: "Ember",
  layout: "Short",
  config: "~/.config/j3w1-theme",
});
</script>

<template>
  <J3SettingsPanel title="Appearance" :items="items">
    <template #control="{ item }">
      <J3Switch v-if="item.label === 'Smart gaps'" v-model="values.gaps" label="Smart gaps" />
      <J3Select v-else-if="item.label === 'Wallpaper'" v-model="values.wallpaper" label="Wallpaper" :options="['Black', 'Solid']" />
      <J3NumberField v-else-if="item.label === 'Workspaces'" v-model="values.workspaces" label="Count" :min="1" :max="20" />
      <J3Select v-else-if="item.label === 'Colour'" v-model="values.colour" label="Scheme" :options="['Ember']" />
      <J3RadioGroup
        v-else-if="item.label === 'Layout'"
        v-model="values.layout"
        label="Layout"
        orientation="horizontal"
        :items="['Short', 'Full', 'Hidden']"
      />
      <J3TextField v-else-if="item.label === 'Config'" v-model="values.config" label="Folder" />
    </template>
  </J3SettingsPanel>
</template>
