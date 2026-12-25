import { createApp, h, ref } from "vue";
import UI, { J3EmptyState, J3FileBrowser, J3Provider, type J3FileBrowserRow, type J3FileBrowserTab } from "../../src/index";

const selectedId = ref<string | number>("release-notes.md");
const navLog = ref<string[]>([]);
const cmdLog = ref<string[]>([]);
const openLog = ref<string[]>([]);
const tabs = ref<J3FileBrowserTab[]>([
  { id: "downloads", label: "Downloads", icon: "download" },
  { id: "docs", label: "Docs", icon: "folder" },
]);

const rows: J3FileBrowserRow[] = [
  { id: "release-notes.md", name: "release-notes.md", date: "Dec 12, 06:55", time: 1212.0655, type: "MD File", size: "341 KB", bytes: 349184, group: "Today", kind: "file" },
  { id: "customs-form.jpg", name: "customs-form.jpg", date: "Dec 4, 16:41", time: 1204.1641, type: "JPG File", size: "116 KB", bytes: 118784, group: "Last week", kind: "image" },
  { id: "Shipment photos", name: "Shipment photos", date: "Dec 4, 23:51", time: 1204.2351, type: "File folder", size: "", bytes: 0, group: "Last week", kind: "folder" },
];

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "file-browser-fixture";
host.style.cssText = "padding: 16px; max-width: 920px; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0" }, [
      h("output", { id: "fb-nav-log" }, () => JSON.stringify(navLog.value)),
      h("output", { id: "fb-cmd-log" }, () => JSON.stringify(cmdLog.value)),
      h("output", { id: "fb-open-log" }, () => JSON.stringify(openLog.value)),
      h(
        J3FileBrowser,
        {
          id: "fb-classic",
          places: ["Downloads"],
          items: [{ id: "tokens.css", label: "tokens.css" }, { id: "styles.css", label: "styles.css" }],
          modelValue: "tokens.css",
          footer: "2 items · 1 selected",
        },
        { detail: () => "tokens.css · 18 KB · Dec 10 08:58" },
      ),
      h(
        J3FileBrowser,
        {
          id: "fb-empty",
          items: [{ id: "styles", label: "styles" }],
          modelValue: "styles",
          footer: "0 items",
        },
        { detail: () => h(J3EmptyState, { title: "Folder is empty" }) },
      ),
      h(J3FileBrowser, {
        id: "fb-explorer",
        explorer: true,
        tabs: tabs.value,
        path: ["Home", "Downloads"],
        items: [{ id: "personal", label: "Personal", children: [{ id: "docs", label: "Documents" }] }],
        expanded: ["personal"],
        rows,
        selected: selectedId.value,
        pinned: [{ label: "Desktop", icon: "pc" }, { label: "Downloads", icon: "download" }],
        total: 546,
        "onUpdate:selected": (next: string | number) => {
          selectedId.value = next;
        },
        onNavigate: (target) => {
          navLog.value = [...navLog.value, typeof target === "string" ? target : target.label];
        },
        onCommand: (name: string) => {
          cmdLog.value = [...cmdLog.value, name];
        },
        onOpen: (row) => {
          const text = typeof row === "object" && row !== null ? ("name" in row ? row.name : row.label) : row;
          openLog.value = [...openLog.value, String(text ?? "")];
        },
        "onClose-tab": (closed: J3FileBrowserTab) => {
          const closedId = typeof closed === "string" ? closed : (closed.id ?? closed.label);
          if (tabs.value.length > 1) {
            tabs.value = tabs.value.filter((t) => (typeof t === "string" ? t : (t.id ?? t.label)) !== closedId);
          }
        },
      }),
      h("div", { style: "width: min(640px, 100%)" }, [
        h(J3FileBrowser, {
          id: "fb-explorer-medium",
          explorer: true,
          tabs: [{ label: "Downloads", icon: "download" }],
          path: ["Downloads"],
          rows,
          selected: "release-notes.md",
        }),
      ]),
      h("div", { style: "width: min(460px, 100%)" }, [
        h(J3FileBrowser, {
          id: "fb-explorer-narrow",
          explorer: true,
          tabs: [{ label: "Downloads", icon: "download" }],
          path: ["Downloads"],
          rows,
          selected: "release-notes.md",
        }),
      ]),
      h(J3FileBrowser, {
        id: "fb-explorer-empty",
        explorer: true,
        tabs: [{ label: "Empty", icon: "folder" }],
        path: ["Home", "Empty"],
        rows: [],
      }),
      h("div", { dir: "rtl", style: "width: min(760px, 100%)" }, [
        h(J3FileBrowser, {
          id: "fb-explorer-rtl",
          explorer: true,
          tabs: [{ label: "Downloads", icon: "download" }],
          path: ["Home", "Downloads"],
          rows,
          selected: "release-notes.md",
        }),
      ]),
    ]),
  ),
)
  .use(UI)
  .mount(host);
