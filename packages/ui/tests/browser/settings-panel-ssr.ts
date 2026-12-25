import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3SettingsPanel, J3Switch, type J3SettingsItem, type J3SettingsSection } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const sections: J3SettingsSection[] = [
  { id: "general", group: "workspace", label: "General", rows: [
    { id: "name", title: "Workspace name", help: "Shown in exports.", control: "text", value: "North Pier" },
    { id: "density", title: "Density", control: "segmented", value: "Compact", options: ["Compact", "Standard"] },
    { id: "breaks", title: "Break reminders", control: "duration", value: "1 h" },
    { id: "notes", title: "Share usage notes", control: "checkbox", value: true },
    { id: "files", title: "Edit files", control: "switch", value: false, locked: true, lockedNote: "Set by your team" },
    { id: "hosts", title: "Allowed hosts", control: "button", parent: "files" },
    { id: "language", title: "Spoken language", control: "select", value: "English", options: ["English", "Spanish"] },
  ] },
  { id: "extensions", label: "Extensions", icon: "code", variant: "list", includedItems: ["Wire matcher"], rows: [
    { id: "csv", title: "Statement CSV bridge", kind: "Connectors", tag: "Local", source: "North Pier Kit", status: "Enabled" },
  ] },
];

const App = {
  render: () => h(J3Provider, null, () => h("div", { style: "display: grid; gap: 12px" }, [
    h(J3SettingsPanel, { id: "ssr-dirty", sections, unsaved: 2, footerLink: { label: "API keys", href: "https://example.com/keys" } }),
    h(J3SettingsPanel, { id: "ssr-list", sections, activeSection: "extensions" }),
    h(J3SettingsPanel, { id: "ssr-simple", title: "Window", unsaved: 0, items: [{ label: "Smart gaps", help: "Collapse outer gaps." }] },
      { control: ({ item }: { item: J3SettingsItem }) => h(J3Switch, { label: item.label, modelValue: true }) }),
  ])),
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "settings-panel-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
