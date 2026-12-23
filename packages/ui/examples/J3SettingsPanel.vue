<script setup lang="ts">
import { computed, ref } from "vue";
import { J3SettingsPanel, type J3SettingsChange, type J3SettingsSection, type J3SettingsValue } from "@j3w1/ui";

// The caller owns the values: these are applied at once. Pass unsaved, and handle save and reset, to hold them as drafts.
const values = ref<Record<string, J3SettingsValue>>({
  "file-tools": true, "file-network": true, language: "English", "workspace-name": "North Pier Desk",
});
const section = ref("capabilities");
const sections = computed<J3SettingsSection[]>(() => [
  { id: "general", group: "workspace", label: "General", rows: [
    { id: "workspace-name", title: "Workspace name", help: "Shown in exported ledgers.", control: "text", value: values.value["workspace-name"] },
  ] },
  { id: "capabilities", group: "workspace", label: "Capabilities", icon: "grid", rows: [
    { id: "file-tools", title: "Create and edit files", tag: "Local only", help: "Export packing lists and invoices to disk.", control: "switch", value: values.value["file-tools"] },
    { id: "file-network", title: "Fetch reference rates while exporting", help: "Pull the latest quotes into workbooks.", control: "switch", value: values.value["file-network"], parent: "file-tools" },
    { id: "language", title: "Spoken language", help: "Used for voice summaries.", control: "select", value: values.value.language, options: ["English", "Spanish", "Mandarin"] },
  ] },
]);

function apply({ id, value }: J3SettingsChange) {
  values.value = { ...values.value, [id]: value };
}
</script>

<template>
  <J3SettingsPanel v-model:active-section="section" :sections="sections" :footer-link="{ label: 'API keys', href: '#api-keys' }" @change="apply" />
</template>
