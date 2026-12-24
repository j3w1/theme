import { computed, createApp, h, ref } from "vue";
import UI, {
  J3Provider, J3RadioGroup, J3SettingsPanel, J3Switch,
  type J3SettingsAction, type J3SettingsChange, type J3SettingsItem, type J3SettingsSection, type J3SettingsValue,
} from "../../src/index";

// Invented settings, with v1.38's sample texts so the two can be measured side by side.
const start: Record<string, J3SettingsValue> = {
  "display-name": "North Pier Desk", density: "Compact", "break-interval": "1 h", "preview-pane": true, "file-tools": true,
  "file-network": true, language: "English", "settlement-alerts": true, terms: false,
};
const sectionsOf = (values: Record<string, J3SettingsValue>): J3SettingsSection[] => [
  { id: "general", group: "workspace", label: "General", rows: [
    { id: "display-name", title: "Workspace name", help: "Shown in exported ledgers and document headers.", control: "text", value: values["display-name"] },
    { id: "density", title: "Density", help: "Keep controls compact across tables and forms.", control: "segmented", value: values.density, options: ["Compact", "Standard"] },
    { id: "break-interval", title: "Break reminders", help: "Prompt a short pause during long reconciliation sessions.", control: "duration", value: values["break-interval"] },
    { id: "terms", title: "Share usage notes", control: "checkbox", value: values.terms },
  ] },
  { id: "capabilities", group: "workspace", label: "Capabilities", icon: "grid", rows: [
    { id: "preview-pane", title: "Inline previews", help: "Render PDFs and spreadsheets beside the ledger without leaving the view.", control: "switch", value: values["preview-pane"], locked: true, lockedNote: "Required for “Create and edit files”" },
    { id: "file-tools", title: "Create and edit files", tag: "Local only", help: "Export packing lists, invoices and reconciliation reports directly to disk.", control: "switch", value: values["file-tools"] },
    { id: "file-network", title: "Fetch reference rates while exporting", help: "Pull latest desk quotes into generated workbooks. Disable for air-gapped runs.", control: "switch", value: values["file-network"], parent: "file-tools" },
    { id: "allowed-hosts", title: "Allowed hosts", help: "Standard export destinations only.", control: "button", actionLabel: "Manage", parent: "file-tools" },
    { id: "language", title: "Spoken language", help: "Used for voice summaries and date phrasing.", control: "select", value: values.language, options: ["English", "Spanish", "Mandarin"] },
  ] },
  { id: "notifications", group: "account", label: "Notifications", icon: "clock", rows: [
    { id: "settlement-alerts", title: "Settlement confirmations", help: "Notify when a wire matches a bank receipt.", control: "switch", value: values["settlement-alerts"] },
  ] },
  { id: "privacy", group: "account", label: "Privacy", icon: "lock", rows: [
    { id: "audit-export", title: "Export audit trail", help: "Download a local JSON snapshot of session activity.", control: "button", actionLabel: "Export" },
  ] },
  { id: "extensions", group: "extensions", label: "Extensions", icon: "code", variant: "list", rows: [
    { id: "ext-csv", title: "Statement CSV bridge", kind: "Connectors", tag: "Local", source: "North Pier Kit", status: "Enabled", icon: "file" },
    { id: "ext-fx", title: "Desk FX quote feed", kind: "Connectors", tag: "Verified", source: "Alderstone Feed", status: "Enabled" },
    { id: "ext-ocr", title: "Receipt OCR helper", kind: "Skills", tag: "Beta", source: "Local Worker", status: "Paused", icon: "search" },
    { id: "ext-pdf", title: "Carton label exporter", kind: "Skills", tag: "Verified", source: "North Pier Kit", status: "Enabled" },
  ], includedItems: ["Wire matcher", "PDF redactor", "Sheet normaliser", "FX cache", "Label checksum", "Batch verifier"] },
];

const drafts = ref({ ...start });
const kept = ref({ ...start });
const section = ref("capabilities");
const instant = ref({ ...start });
const changes = ref<J3SettingsChange[]>([]);
const actions = ref<J3SettingsAction[]>([]);
const count = computed(() => Object.keys(start).filter(id => drafts.value[id] !== kept.value[id]).length);
const updates = ref(true);
const simpleCount = ref(2);

const App = () => h(J3Provider, null, () => h("div", { id: "settings-fixture", style: "display: grid; gap: 16px; padding: 8px" }, [
  h("div", { id: "drafts" }, h(J3SettingsPanel, {
    sections: sectionsOf(drafts.value), activeSection: section.value, unsaved: count.value,
    footerLink: { label: "API keys", href: "#tokens", external: true },
    "onUpdate:activeSection": (id: string) => { section.value = id; },
    onChange: (change: J3SettingsChange) => { changes.value.push(change); drafts.value = { ...drafts.value, [change.id]: change.value }; },
    onAction: (row: J3SettingsAction) => actions.value.push(row),
    onSave: () => { kept.value = { ...drafts.value }; },
    onReset: () => { drafts.value = { ...kept.value }; },
  })),
  h("div", { id: "instant" }, h(J3SettingsPanel, {
    sections: sectionsOf(instant.value), activeSection: "extensions",
    footerLink: { label: "API keys", href: "javascript:alert(1)" },
    onChange: ({ id, value }: J3SettingsChange) => { instant.value = { ...instant.value, [id]: value }; },
    onAction: (row: J3SettingsAction) => actions.value.push(row),
  })),
  h("div", { id: "clean", style: "max-width: 359px" }, h(J3SettingsPanel, { title: "Notifications", unsaved: 0 },
    () => h(J3Switch, { label: "Updates", modelValue: updates.value, "onUpdate:modelValue": (on: boolean) => { updates.value = on; } }))),
  h("div", { id: "dirty", style: "max-width: 359px" }, h(J3SettingsPanel, {
    title: "Notifications", unsaved: simpleCount.value, onReset: () => { simpleCount.value = 0; }, onSave: () => { simpleCount.value = 0; },
  }, () => h(J3Switch, { label: "Updates", modelValue: updates.value }))),
  h("div", { id: "simple" }, h(J3SettingsPanel, {
    title: "Window", items: [{ label: "Smart gaps", help: "Collapse outer gaps for a single window." }, { label: "Focus follows pointer", help: "Move focus without a click." }],
  }, { control: ({ item }: { item: J3SettingsItem }) => h(J3Switch, { label: item.label, modelValue: true }) })),
  h("div", { id: "options" }, h(J3SettingsPanel, {
    title: "Layout", items: [{ label: "View", help: "Choose the view." }],
  }, { control: ({ item }: { item: J3SettingsItem }) => h(J3RadioGroup, { label: item.label, orientation: "horizontal", items: ["Short", "Full", "Hidden"], modelValue: "Short" }) })),
  h("output", { id: "log", hidden: true }, JSON.stringify({ changes: changes.value, actions: actions.value, section: section.value })),
]));

document.getElementById("app")?.setAttribute("hidden", "");
createApp(App).use(UI).mount(document.body.appendChild(document.createElement("section")));
