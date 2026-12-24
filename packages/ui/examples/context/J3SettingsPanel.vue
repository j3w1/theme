<script setup lang="ts">
import { ref } from "vue";
import { J3SettingsPanel, type J3SettingsChange, type J3SettingsSection } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";

const sections = ref<J3SettingsSection[]>([
  {
    id: "general", group: "workspace", label: "General", icon: "sys", rows: [
      { id: "display-name", title: "Workspace name", help: "Shown in exported ledgers and document headers.", control: "text", value: "North Pier Desk" },
      { id: "density", title: "Density", help: "Keep controls compact across tables and forms.", control: "segmented", value: "Compact", options: ["Compact", "Standard"] },
      { id: "break-interval", title: "Break reminders", help: "Prompt a short pause during long reconciliation sessions.", control: "duration", value: "1 h" },
    ],
  },
  {
    id: "capabilities", group: "workspace", label: "Capabilities", icon: "grid", rows: [
      { id: "preview-pane", title: "Inline previews", help: "Render PDFs and spreadsheets beside the ledger without leaving the view.", control: "switch", value: true, locked: true, lockedNote: "Required for “Create and edit files”" },
      { id: "file-tools", title: "Create and edit files", tag: "Local only", help: "Export packing lists, invoices and reconciliation reports directly to disk.", control: "switch", value: true },
      { id: "file-network", title: "Fetch reference rates while exporting", help: "Pull latest desk quotes into generated workbooks. Disable for air-gapped runs.", control: "switch", value: true, parent: "file-tools" },
      { id: "allowed-hosts", title: "Allowed hosts", help: "Standard export destinations only.", control: "button", actionLabel: "Manage", parent: "file-tools" },
      { id: "language", title: "Spoken language", help: "Used for voice summaries and date phrasing.", control: "select", value: "English", options: ["English", "Spanish", "Mandarin"] },
    ],
  },
  {
    id: "notifications", group: "account", label: "Notifications", icon: "inbox", rows: [
      { id: "settlement-alerts", title: "Settlement confirmations", help: "Notify when a wire matches a bank receipt.", control: "switch", value: true },
      { id: "digest-cadence", title: "Summary cadence", help: "Group non-urgent reconciliation notes into one digest.", control: "select", value: "Daily", options: ["Off", "Hourly", "Daily", "Weekly"] },
    ],
  },
  {
    id: "privacy", group: "account", label: "Privacy", icon: "lock", rows: [
      { id: "mask-default", title: "Mask amounts on open", tag: "Session", help: "Hide monetary figures until the eye control is toggled.", control: "switch", value: false },
      { id: "audit-export", title: "Export audit trail", help: "Download a local JSON snapshot of session activity.", control: "button", actionLabel: "Export" },
    ],
  },
  {
    id: "extensions", group: "extensions", label: "Extensions", icon: "code", variant: "list", rows: [
      { id: "ext-csv", title: "Statement CSV bridge", kind: "Connectors", tag: "Local", source: "North Pier Kit", status: "Enabled", icon: "file" },
      { id: "ext-fx", title: "Desk FX quote feed", kind: "Connectors", tag: "Verified", source: "Alderstone Feed", status: "Enabled", icon: "globe" },
      { id: "ext-ocr", title: "Receipt OCR helper", kind: "Skills", tag: "Beta", source: "Local Worker", status: "Paused", icon: "search" },
      { id: "ext-pdf", title: "Carton label exporter", kind: "Skills", tag: "Verified", source: "North Pier Kit", status: "Enabled", icon: "box" },
    ],
    includedItems: ["Wire matcher", "PDF redactor", "Sheet normaliser", "FX cache", "Label checksum", "Batch verifier"],
  },
]);
const footerLink = { label: "API keys", href: "#main", external: true };
const preferences = ref("capabilities");
const extensions = ref("extensions");

function change({ id, value }: J3SettingsChange): void {
  sections.value = sections.value.map((section) => ({
    ...section,
    rows: section.rows?.map((row) => (row.id === id ? { ...row, value } : row)),
  }));
}
</script>

<template>
  <ExampleGroup caption="Search preferences or change a capability">
    <J3SettingsPanel v-model:active-section="preferences" :sections="sections" :footer-link="footerLink" @change="change" />
  </ExampleGroup>
  <ExampleGroup caption="Filter and sort extensions">
    <J3SettingsPanel v-model:active-section="extensions" :sections="sections" :footer-link="footerLink" @change="change" />
  </ExampleGroup>
</template>
