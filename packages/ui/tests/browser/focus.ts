import { createApp, defineComponent, h, nextTick, provide, ref } from "vue";
import UI, {
  J3Button, J3Cluster, J3Grid, J3Icon, J3Kbd, J3Match, J3Popover, J3Provider, J3ScrollArea, J3Stack, J3Status,
  J3Thumbnail, J3Tooltip, J3VirtualList,
} from "../../src/index";
// C1 components: one import statement each (C1 coordinator).
import { J3Field, J3Fieldset } from "../../src/index";
import { J3Checkbox, J3Switch } from "../../src/index";
import { J3Textarea, J3TextField } from "../../src/index";
import { J3NumberField, J3SearchField } from "../../src/index";
import { J3Wizard } from "../../src/index";
import { J3RadioGroup, J3Segmented } from "../../src/index";
import { J3FileInput } from "../../src/index";
import { J3CopyButton } from "../../src/index";
import { J3ToggleButton } from "../../src/index";
import { J3ButtonGroup } from "../../src/index";
import { J3Select } from "../../src/index";
import { J3TimePicker } from "../../src/index";
import { J3Range, J3RangeSlider } from "../../src/index";
import { J3Multiselect } from "../../src/index";
import { J3InlineEdit, J3TagInput } from "../../src/index";
import { J3DatePicker, J3FollowUpPicker, J3MonthPicker } from "../../src/index";
import { J3ColorField } from "../../src/index";
import { J3SplitButton } from "../../src/index";
import { J3IconButton } from "../../src/index";
import { J3Link } from "../../src/index";
// C2 components: one import statement each (C2 coordinator).
import { J3RelativeTime, J3Text } from "../../src/index";
import { J3Breadcrumbs, J3SkipLink } from "../../src/index";
import { J3SidebarNav, J3NavRail } from "../../src/index";
import { J3Splitter } from "../../src/index";
import { J3Page, J3PageHeader } from "../../src/index";
import { J3CommandPalette } from "../../src/index";
import { J3Tabs } from "../../src/index";
import { J3AppBar } from "../../src/index";
import { J3WorkspaceSwitcher } from "../../src/index";
import { J3Disclosure, J3Tree } from "../../src/index";
import { J3Menu } from "../../src/index";
import { J3Card, J3Panel } from "../../src/index";
import { J3ConfirmDialog, J3Dialog, J3DockPanel, J3Drawer } from "../../src/index";
import { J3Prose } from "../../src/index";
import { J3Pagination, J3Toolbar } from "../../src/index";
import { J3HoverCard } from "../../src/index";
import { J3ShortcutsDialog } from "../../src/index";
// C3 components: one import statement each (C3 coordinator).
import { J3Avatar, J3Badge, J3Chip } from "../../src/index";
import { J3LoadingIndicator, J3Progress, J3RouteProgress, J3Skeleton } from "../../src/index";
import { J3CurrencyCoin, J3Money } from "../../src/index";
import { J3EmptyState, J3ErrorState, J3WaitState } from "../../src/index";
import { J3DescriptionList, J3Stat, J3StatList } from "../../src/index";
import { J3Board, J3Timeline } from "../../src/index";
import { J3Alert, J3Banner, J3Toast } from "../../src/index";
import { J3Chart, J3Sparkline } from "../../src/index";
import { J3ActivityRow, J3List, J3ListRow } from "../../src/index";
import { J3Gauge, J3Latency, J3StackBar } from "../../src/index";
import { J3Funnel, J3Gantt, J3Heatmap, J3MilestoneTrack, J3UptimeBar } from "../../src/index";
import { J3DataTable, J3FilterBar, J3Table } from "../../src/index";
import { J3Graph, J3Handoff, J3NodeChip } from "../../src/index";
import { J3AssetRow, J3FxConverter, J3FxRate, J3PriceChart, J3TimeRange, J3Watchlist } from "../../src/index";
import { J3Ledger, J3Reconcile } from "../../src/index";
import { J3AmountField, J3BalanceHero, J3QuickActions } from "../../src/index";
import { J3AllocationSplit, J3Budget, J3CashFlow, J3PnLCalendar } from "../../src/index";
// C5 components: one import statement each (C5 coordinator).
import { J3PlatformMark } from "../../src/index";
import { J3BarcodeLabel } from "../../src/index";
import { J3DocumentCard, J3DocumentGallery } from "../../src/index";
import { J3DocumentViewer } from "../../src/index";
import { J3SheetViewer } from "../../src/index";
import { J3FileBrowser } from "../../src/index";
import { J3ImageViewer, J3Lightbox } from "../../src/index";
import { J3RemoteFrame } from "../../src/index";
import { J3TextViewer } from "../../src/index";
// C6 components: one import statement each (C5/C6 coordinator).
import { J3Code, J3CodeEditor, J3Diagnostics, J3DiffView, J3EditorSearch, J3JsonViewer, J3LogViewer, J3SettingsPanel, J3Terminal } from "../../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DocsSearch,
  J3DosAndDonts,
  J3ExampleFrame,
  J3PageActions,
  J3Pager,
  J3VersionSwitch,
} from "../../src/docs";
// C4 components: one import statement each (C4 coordinator).
import { J3MessageBubble, J3MessageList } from "../../src/index";
import { J3ChatRow, J3Composer } from "../../src/index";
import "./long-version.css";

// One instance of every component in the focus table, each in a box named after it, so the check can find each part the focus
// table lists. A standalone J3Button is the reference for the popover's default trigger.
const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";
const lines = Array.from({ length: 40 }, (_, index) => h("p", { style: "margin: 0" }, `Line ${index + 1}`));
const paletteItems = Array.from({ length: 24 }, (_, index) => ({
  label: `Command item ${index + 1}`,
  group: "Commands",
  details: `Action ${index + 1}`,
}));
const paletteOpen = ref(false);
const gallerySelected = ref(["doc-w12", "doc-w15"]);
(window as unknown as { __setFocusPaletteOpen?: (value: boolean) => void }).__setFocusPaletteOpen = (value) => {
  paletteOpen.value = value;
};
// C2 components (C2 coordinator): dialog and drawer focus fixture setters.
const dialogOpen = ref(false);
const drawerOpen = ref(false);
(window as unknown as { __setFocusDialogOpen?: (value: boolean) => void }).__setFocusDialogOpen = (value) => {
  dialogOpen.value = value;
};
(window as unknown as { __setFocusDrawerOpen?: (value: boolean) => void }).__setFocusDrawerOpen = (value) => {
  drawerOpen.value = value;
};
const confirmDialogOpen = ref(false);
(window as unknown as { __setFocusConfirmDialogOpen?: (value: boolean) => void }).__setFocusConfirmDialogOpen = (value) => {
  confirmDialogOpen.value = value;
};
// C5 components (C5 coordinator): the lightbox shown inline, as the docs show it.
const LightboxSpecimen = defineComponent(() => {
  provide("j3-specimen", true);
  return () => h(J3Lightbox, { open: true, title: "Parcel preview", alt: "Parcel outline", src: image, index: 1, total: 3 });
});
const shortcutsOpen = ref(false);
(window as unknown as { __setFocusShortcutsOpen?: (value: boolean) => void }).__setFocusShortcutsOpen = (value) => {
  shortcutsOpen.value = value;
};
const box = (name: string, child: unknown) => h("div", { "data-c0": name, style: "margin: 0 0 24px; width: 320px" }, [child as never]);

const target = document.body.appendChild(document.createElement("section"));
target.id = "focus-rings";
target.style.cssText = "padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  box("J3Cluster", h(J3Cluster, null, () => [h("span", "One"), h("span", "Two")])),
  box("J3Grid", h(J3Grid, { columns: 2 }, () => [h("span", "One"), h("span", "Two")])),
  box("J3Icon", h(J3Icon, { name: "incoming" })),
  box("J3Kbd", h(J3Kbd, null, () => "K")),
  box("J3Match", h(J3Match, { text: "Carton four", query: "four" })),
  box("J3Provider", h(J3Provider, null, () => h("span", "Provided"))),
  box("J3Stack", h(J3Stack, null, () => [h("span", "One"), h("span", "Two")])),
  box("J3Status", h(J3Status, { state: "ok" })),
  box("J3Tooltip", h(J3Tooltip, { text: "Packed in Lyon" }, () => h("span", "Origin"))),
  box("J3ScrollArea", h(J3ScrollArea, { label: "Log", style: "height: 120px" }, () => lines)),
  box("J3VirtualList", h(J3VirtualList, { label: "Rows", height: 120, items: Array.from({ length: 200 }, (_, id) => ({ id, label: `Row ${id + 1}` })) })),
  box("J3Thumbnail", h(J3Thumbnail, { src: image, alt: "Receipt" })),
  // Enough content that the open panel's own scroll area scrolls, so its viewport is a tab stop.
  box("J3Popover", h(J3Popover, { label: "Shipment" }, { default: () => Array.from({ length: 60 }, (_, index) => h("p", { style: "margin: 0" }, `Carton ${index + 1} shipped.`)) })),
  box("J3Button", [h(J3Button, null, () => "Reference"), h(J3Button, { variant: "primary", style: "margin-left: 16px" }, () => "Primary")]),
  // C1 components (C1 coordinator).
  // Neither adds a tab stop of its own: the field holds a control that takes no focus, the fieldset only text.
  box("J3Field", h(J3Field, { label: "Branch", hint: "Protected default." }, { default: ({ id }: { id: string }) => h("output", { id }, "main") })),
  box("J3Fieldset", h(J3Fieldset, { legend: "Release target" }, () => h("span", "Deploy docs"))),
  box("J3Checkbox", h(J3Checkbox, { label: "Wrap long lines" })),
  box("J3Switch", h(J3Switch, { label: "Auto-save", modelValue: true })),
  // A field draws no ring: its frame turns red on any focus. The bound value stays, so the clear × stays after a press.
  box("J3TextField", h(J3TextField, { label: "Tag", modelValue: "v5.0.0", "onUpdate:modelValue": () => undefined, clearable: true })),
  box("J3Textarea", h(J3Textarea, { label: "Notes", modelValue: "Plain notes." })),
  // The number field's steppers sit outside the tab order; the search field's bound query keeps its clear × after a press.
  box("J3NumberField", h(J3NumberField, { label: "Workers", modelValue: 5, min: 0, max: 10 })),
  box("J3SearchField", h(J3SearchField, { label: "Search tokens", modelValue: "red", "onUpdate:modelValue": () => undefined })),
  box("J3Wizard", h(J3Wizard, { steps: ["Prepare", "Verify", "Send"], modelValue: 1 })),
  // Each group is one tab stop: the chosen option; the disabled option and the others are skipped.
  box("J3RadioGroup", h(J3RadioGroup, { legend: "Sort order", modelValue: "Oldest first", items: ["Newest first", "Oldest first", { label: "Manual order (locked)", disabled: true }] })),
  box("J3Segmented", h(J3Segmented, { label: "View", modelValue: "New", items: ["All", "New", { label: "Changed", disabled: true }] })),
  box("J3FileInput", h(J3FileInput, { label: "Attachment", modelValue: [new File([], "release-notes-for-the-current-version.txt")], "onUpdate:modelValue": () => {} })),
  box("J3CopyButton", h(J3CopyButton, { value: "Copy a long command ".repeat(8), label: "Copy command" })),
  box("J3ToggleButton", h(J3ToggleButton, { label: "Check" })),
  box("J3ButtonGroup", h(J3ButtonGroup, { label: "History" }, () => [
    h(J3Button, null, () => "Back"), h(J3Button, { disabled: true }, () => "Next"),
  ])),
  box("J3Select", h(J3Select, { label: "Supplier", options: ["Lin", "Chen", "Yu"], modelValue: "Lin" })),
  box("J3TimePicker", h(J3TimePicker, { label: "Start", modelValue: "09:00" })),
  box("J3Range", h(J3Range, { label: "Preview volume", modelValue: 40 })),
  box("J3RangeSlider", h(J3RangeSlider, { label: "Reply delay", modelValue: [20, 70], unit: "s" })),
  box("J3Multiselect", h(J3Multiselect, { label: "Topics", options: ["Releases", "Guides"] })),
  // One bound tag keeps its remove button mounted after a mouse click, like J3TextField's clear button.
  box("J3TagInput", h(J3TagInput, { label: "Labels", modelValue: ["Review"], "onUpdate:modelValue": () => undefined })),
  // Controlled editing: false keeps the read-mode trigger mounted during the mouse-ring check.
  box("J3InlineEdit", h(J3InlineEdit, { label: "Name", modelValue: "Release", editing: false })),
  box("J3DatePicker", h(J3DatePicker, { label: "Release date", modelValue: "2026-12-12", "onUpdate:modelValue": () => undefined })),
  box("J3MonthPicker", h(J3MonthPicker, { label: "Billing months", modelValue: ["2026-11", "2026-12"], "onUpdate:modelValue": () => undefined })),
  box("J3FollowUpPicker", h(J3FollowUpPicker, { label: "Follow-up", now: { date: "2026-01-01", time: "10:30" }, modelValue: { date: "2026-01-02", time: "09:00" }, "onUpdate:modelValue": () => undefined })),
  // Controlled off-swatch hex keeps swatch 0 unchecked on mouse click so mouse-ring absence is verified cleanly.
  box("J3ColorField", h(J3ColorField, { label: "Accent", modelValue: "#123456", "onUpdate:modelValue": () => undefined })),
  box("J3SplitButton", h(J3SplitButton, { label: "Sync now", options: ["From a date", "Full history"] })),
  // Each a tab stop of its own; the disabled link is not.
  box("J3IconButton", h(J3IconButton, { label: "Refresh", icon: "reset" })),
  box("J3Link", [h(J3Link, { href: "#focus-rings", label: "Tokens reference" }), h(J3Link, { href: "#focus-rings", label: "Archived", disabled: true, style: "margin-left: 16px" })]),
  // C2 components (C2 coordinator).
  box("J3Text", h(J3Text, { text: "Packed in Lyon" })),
  box("J3RelativeTime", h(J3RelativeTime, { time: Date.now() - 180000 })),
  // The skip link is hidden and takes no pointer until it has focus, so the shared mouse-press step could never press it.
  // This box alone keeps it in its focused look at rest (setup only; the keyboard ring is the component's own), so the
  // press lands: it moves focus to the target, and the link shows no ring.
  box("J3SkipLink", [
    h("style", ".j3-skip-link-pressable .j3-skip-link:not(:focus) { clip-path: none; pointer-events: auto; }"),
    h("div", { class: "j3-skip-link-pressable", style: "position: relative; height: 32px" }, [h(J3SkipLink, { href: "#focus-skip-target" })]),
    h("p", { id: "focus-skip-target", style: "margin: 0" }, "Main content"),
  ]),
  // One level link: the walk names a stop by its part, so a second link would read as a repeat.
  box("J3Breadcrumbs", h(J3Breadcrumbs, { items: [
    { label: "Theme", href: "#focus-crumb-theme" },
    { hidden: ["Components"] },
    { label: "J3TimePicker" },
  ] })),
  // One of each part, so every table selector names one tab stop: a flat list of one item, then one group of one item.
  // Its title is the last part checked, since the check's press closes the group.
  box("J3SidebarNav", [
    h(J3SidebarNav, { label: "Views", items: ["Overview"] }),
    h(J3SidebarNav, { label: "Pages", groups: [{ id: "docs", label: "Docs", items: [{ label: "Tokens", href: "#tokens" }] }] }),
  ]),
  box("J3Splitter", h(J3Splitter, { modelValue: 40 }, { first: () => "Orders", second: () => "Order 14" })),
  // A page with a height and enough content that its scroll area scrolls, so the viewport is its one tab stop.
  box("J3Page", h(J3Page, { title: "Batch review", height: 120, role: "region", "aria-label": "Batch review" }, () => lines)),
  box("J3PageHeader", h(J3PageHeader, { title: "Shipments", level: 2 })),
  box("J3CommandPalette", h(J3CommandPalette, {
    open: paletteOpen.value,
    title: "Commands",
    items: paletteItems,
    "onUpdate:open": (value: boolean) => { paletteOpen.value = value; },
  })),
  box("J3Tabs", h(J3Tabs, { label: "Views", modelValue: "Overview", items: ["Overview", { label: "Review", disabled: true }, "Logs"] })),
  box("J3AppBar", [
    h(J3AppBar, { brand: "App" }),
    h(
      J3AppBar,
      { class: "long-version", style: "width: 166px; margin-top: 8px" },
      { brand: () => h("span", { style: "display: inline-block; width: 110px" }, "Workspace") },
    ),
  ]),
  box("J3WorkspaceSwitcher", h(J3WorkspaceSwitcher, { items: [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade" }], modelValue: "work" })),
  box("J3Disclosure", h(J3Disclosure, { label: "Details" }, { default: () => "No unresolved changes." })),
  box("J3Tree", h(J3Tree, {
    label: "Evidence",
    expanded: ["release"],
    modelValue: "draft",
    items: [
      { id: "release", label: "Release notes", children: [{ id: "draft", label: "draft.md" }, { id: "locked", label: "locked.md", disabled: true }] },
      { id: "report", label: "checks.json" },
    ],
  })),
  box("J3Menu", h(J3Menu, { label: "Commands", items: [{ label: "Rename", value: "rename" }, { label: "Delete", value: "delete" }] })),
  // Content taller than its height, so the browser makes the panel's scrolling content a tab stop.
  box("J3Panel", h(J3Panel, { height: 120, label: "Log" }, () => lines)),
  box("J3Card", h(J3Card, { href: "#shipments" }, () => "All shipments")),
  box("J3Dialog", h(J3Dialog, {
    open: dialogOpen.value,
    title: "Release notes",
    "onUpdate:open": (value: boolean) => { dialogOpen.value = value; },
  }, () => Array.from({ length: 60 }, (_, index) => h("p", { style: "margin: 0" }, `Dialog line ${index + 1}`)))),
  box("J3Drawer", h(J3Drawer, {
    open: drawerOpen.value,
    title: "Details",
    "onUpdate:open": (value: boolean) => { drawerOpen.value = value; },
  }, () => Array.from({ length: 80 }, (_, index) => h("p", { style: "margin: 0" }, `Drawer line ${index + 1}`)))),
  box("J3NavRail", h("div", { style: "display: grid; height: 64px" }, [
    h(J3NavRail, {
      mode: "wide",
      modelValue: "home",
      items: [{ id: "home", label: "Home", icon: "home" }],
    }),
  ])),
  box("J3DockPanel", h("div", { style: "display: grid; height: 180px" }, [
    h(J3DockPanel, {
      open: true,
      mode: "docked",
      persistent: true,
      title: "Inspector",
      width: 260,
    }, () => Array.from({ length: 60 }, (_, index) => h("p", { style: "margin: 0" }, `Dock line ${index + 1}`))),
  ])),
  box("J3ConfirmDialog", h(J3ConfirmDialog, {
    open: confirmDialogOpen.value,
    title: "Delete drafts?",
    danger: true,
    "onUpdate:open": (value: boolean) => { confirmDialogOpen.value = value; },
  }, () => Array.from({ length: 80 }, (_, index) => h("p", { style: "margin: 0" }, `Draft ${index + 1}`)))),
  // A link, an inline copyable code chip, and a table wider than the 320 px box, so the table's scroll area viewport is a tab stop.
  box("J3Prose", h(J3Prose, { markdown: "Read [the guide](#j3prose) and run `pnpm test`.\n\n| Reference | Note |\n| --- | --- |\n| R-1 | " + "a long note that never wraps ".repeat(4).trim() + " |" })),
  // One enabled page button: the walk names a stop by its part, so a second enabled button would read as a repeat.
  box("J3Pagination", h(J3Pagination, { modelValue: 1, pages: 1 })),
  box("J3Toolbar", h(J3Toolbar, { label: "Layout", modelValue: "List", items: ["List", "Grid"] })),
  box("J3HoverCard", h(J3HoverCard, { label: "Token accent" }, { default: () => h("span", "--accent"), card: () => h("p", "Primary accent token.") })),
  box("J3ShortcutsDialog", h(J3ShortcutsDialog, {
    open: shortcutsOpen.value,
    items: Array.from({ length: 60 }, (_, index) => ({ label: `Go to order ${index + 1}`, keys: ["G", String(index % 10)] })),
    "onUpdate:open": (value: boolean) => { shortcutsOpen.value = value; },
  })),
  // C3 components (C3 coordinator).
  box("J3Badge", [h(J3Badge, { label: "Alerts", pressed: false }), h(J3Badge, { label: "Draft", removable: true, style: "margin-left: 16px" })]),
  box("J3Chip", [h(J3Chip, { label: "Forms", pressed: false }), h(J3Chip, { label: "Peru", removable: true, style: "margin-left: 16px" })]),
  box("J3Avatar", h(J3Avatar, { name: "Ana", size: 28, presence: "online" })),
  box("J3Skeleton", h(J3Skeleton, { lines: 3 })),
  box("J3LoadingIndicator", h(J3LoadingIndicator, { label: "Checking status" })),
  box("J3Progress", h(J3Progress, { label: "uploaded", items: [{ id: "failed-1", label: "tokens.css", state: "failed" }] })),
  box("J3RouteProgress", h("div", { style: "position: relative; height: 8px" }, [h(J3RouteProgress, { inline: true, progress: 54 })])),
  box("J3Money", h(J3Money, { amount: 1240, signed: true })),
  box("J3CurrencyCoin", h(J3CurrencyCoin, { code: "USD", quote: "CNY", size: 24 })),
  box("J3EmptyState", h(J3EmptyState, { title: "No documents", inline: true, details: "filter=active", retry: true, closable: true })),
  box("J3ErrorState", [
    h(J3ErrorState, { title: "Request failed", message: "Check the connection.", details: "504 Gateway Timeout", retry: true, closable: true }),
    h(J3ErrorState, { title: "Could not load metrics", inline: true, retry: true }),
  ]),
  box("J3WaitState", h(J3WaitState, { title: "Awaiting confirmation", message: "Lin is reviewing the shipment.", state: "waiting", details: "job_id=4471", retry: true, closable: true })),
  box("J3Stat", h(J3Stat, { framed: true, label: "Components", value: 70 })),
  box("J3StatList", h(J3StatList, { title: "Treasury snapshot", items: [{ label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true }] })),
  box("J3DescriptionList", h(J3DescriptionList, { items: { Commit: "cd721daf", Status: "✓ verified" }, selectable: "all" })),
  box("J3Timeline", h(J3Timeline, { progress: true, current: "Verifying", items: [{ id: "Published", label: "Published", node: "done" }, { id: "Verifying", label: "Verifying" }, { id: "Notify", label: "Notify", node: "pending" }] })),
  box("J3Board", h(J3Board, {
    label: "Release work",
    columns: [
      { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
      { label: "Review", limit: 2, items: [] },
    ],
  })),
  box("J3Alert", h(J3Alert, { state: "warning", title: "Unsaved changes.", message: "Draft stays local.", details: "draft=local", retry: true, closable: true })),
  box("J3Banner", h(J3Banner, { state: "warning", title: "Read only", message: "Editing is paused.", details: "lock=maintenance", retry: true, closable: true })),
  box("J3Toast", h(J3Toast, { state: "error", title: "Upload timed out.", details: "ETIMEDOUT", retry: true, closable: true })),
  box("J3Chart", [
    h(J3Chart, {
      label: "Daily orders",
      type: "bar",
      height: 130,
      items: Array.from({ length: 18 }, (_, i) => ({ label: `Day ${i + 1}`, value: (i + 1) * 7 })),
    }),
    h(J3Chart, { label: "Daily trend", type: "bar", compact: true, items: [{ label: "Mon", value: 14 }, { label: "Tue", value: 27 }, { label: "Wed", value: 33 }] }),
    h(J3Chart, { label: "Cash bridge", type: "waterfall", compact: true, items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }] }),
    h(J3Chart, { label: "Aging", type: "hbar", compact: true, items: [{ label: "Current", value: 31480 }] }),
    h(J3Chart, { label: "Storage", type: "treemap", compact: true, items: [{ label: "Photos", value: 48 }] }),
    h(J3Chart, { label: "Split", type: "donut", compact: true, items: [{ label: "Photos", value: 60 }] }),
  ]),
  box("J3List", h(J3List, { sortable: true, items: [{ id: "default", label: "Default" }] })),
  box("J3ListRow", h(J3ListRow, { title: "Order R14", meta: "18 labels · Today", value: "$84", interactive: true }, { actions: () => h("span", "Row action") })),
  box("J3ActivityRow", h(J3ActivityRow, { title: "Packing list", meta: "Last sync", time: "14:25", state: "ok", interactive: true }, { actions: () => h("span", "Activity action") })),
  box("J3Sparkline", h(J3Sparkline, { label: "Latency", items: [7, 11, 10, 6, 9, 8] })),
  // One segment so the focus walk sees one legend button stop without a repeated part name.
  box("J3StackBar", h(J3StackBar, { label: "Capacity", items: [{ label: "Photos", value: 48 }] })),
  box("J3Gauge", h(J3Gauge, { label: "Disk storage", caption: "Resets monthly", value: 48, max: 100, marker: 70, markerLabel: "Limit" })),
  box("J3Latency", h(J3Latency, { label: "Sync API", value: 148, max: 500, items: [122, 135, 181, 115, 152, 142, 148] })),
  box("J3Heatmap", h(J3Heatmap, {
    label: "Deploys by hour",
    columns: 4,
    rowNames: ["Mon", "Tue"],
    items: [
      { label: "Mon 00:00", value: 3 },
      { label: "Tue 00:00", value: 8 },
      { label: "Mon 06:00", value: 12 },
      { label: "Tue 06:00", value: 6 },
      { label: "Mon 12:00", value: 18 },
      { label: "Tue 12:00", value: 11 },
      { label: "Mon 18:00", value: 9 },
      { label: "Tue 18:00", value: 5 },
    ],
  })),
  box("J3Funnel", h(J3Funnel, {
    label: "Order pipeline",
    items: [
      { label: "Quoted", value: 240 },
      { label: "Confirmed", value: 186 },
      { label: "Delivered", value: 84 },
    ],
  })),
  box("J3Gantt", h(J3Gantt, {
    label: "April schedule",
    today: 13,
    max: 30,
    items: [
      { label: "Purchase order", start: 0, end: 4, progress: 1, range: "Apr 1–4" },
      { label: "Production", start: 3, end: 14, progress: 0.85, range: "Apr 4–14" },
      { label: "Ocean freight", start: 16, end: 27, progress: 0, range: "Apr 17–27" },
    ],
  })),
  box("J3MilestoneTrack", h(J3MilestoneTrack, {
    label: "Container route",
    items: [
      { label: "Factory · Shenzhen", planned: "Apr 04", actual: "Apr 04", state: "ok" },
      { label: "Port · Callao", planned: "Apr 28", eta: "Apr 30", delay: 2, state: "warning" },
    ],
  })),
  box("J3UptimeBar", h(J3UptimeBar, {
    label: "Dispatch API",
    items: [
      { label: "Check #1", state: "up", value: 120 },
      { label: "Check #2", state: "degraded", value: 410 },
      { label: "Check #3", state: "down", value: 0 },
    ],
  })),
  // Wide 5-column table so J3ScrollArea's horizontal viewport overflows 320 px and becomes J3Table's one tab stop.
  box("J3Table", h(J3Table, {
    label: "Components",
    columns: [
      { key: "id", label: "Component" },
      { key: "family", label: "Family" },
      { key: "group", label: "Group" },
      { key: "priority", label: "Priority" },
      { key: "states", label: "States", numeric: true },
    ],
    rows: [
      { id: "j3datatable", family: "data-display", group: "Tables", priority: "R1", states: 8 },
      { id: "j3filterbar", family: "data-display", group: "Tables", priority: "R1", states: 3 },
    ],
  })),
  // Compact 2-column table with one sortable header, controlled selection (so Clear stays mounted), and 2 pages of 1 row
  // so every interactive stop is distinct and the table fits within 320 px without adding a horizontal scroll stop.
  box("J3DataTable", h(J3DataTable, {
    label: "Orders",
    columns: [
      { key: "id", label: "ID" },
      { key: "qty", label: "Qty", numeric: true, sortable: false },
    ],
    rows: [
      { id: "R14", qty: 18 },
      { id: "R15", qty: 8 },
    ],
    filterable: true,
    query: "",
    selectRows: true,
    selected: ["R14"],
    "onUpdate:selected": () => undefined,
    pageSize: 1,
  })),
  box("J3FilterBar", h(J3FilterBar, {
    modelValue: "",
    filters: ["All", "Open", "Failed"],
    active: "All",
    label: "Find a shipment",
  })),
  box("J3Graph", h(J3Graph, {
    label: "Review handoffs",
    height: 180,
    layout: "fixed",
    nodes: [
      { id: "plan", label: "Planner", state: "working", x: 0, y: 20, width: 140 },
      { id: "review", label: "Verifier", state: "review", x: 200, y: 20, width: 140 },
    ],
    links: [{ id: "review", from: "plan", to: "review", label: "Review" }],
    modelValue: "plan",
  })),
  box("J3NodeChip", h(J3NodeChip, {
    label: "Verifier",
    role: "Scout",
    model: "Neon",
    state: "review",
    counts: "4 checks",
  })),
  box("J3Handoff", h(J3Handoff, {
    label: "Release relay",
    stages: [
      { id: "plan", label: "Planner", role: "Coordinator", state: "ok", time: "14:00" },
      { id: "build", label: "Builder", role: "Worker", state: "working", time: "14:04" },
    ],
    handoffs: [
      {
        id: "h1",
        from: "plan",
        to: "build",
        time: "14:03",
        items: [
          { label: "Task brief", status: "passed", value: "Issue #1183" },
          { label: "Draft notes", status: "dropped", reason: "Context limit" },
        ],
      },
    ],
    modelValue: "plan",
  })),
  box("J3FxRate", h(J3FxRate, {
    base: "USD",
    quote: "CNY",
    rate: 7.2485,
    bid: 7.2473,
    ask: 7.2497,
    changePct: 0.42,
    asOf: "14:02",
    source: "Interbank mid",
    ageMinutes: 2,
    sparkline: [7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485],
  })),
  box("J3FxConverter", h(J3FxConverter, {
    amount: 10000,
    from: "USD",
    to: "CNY",
    rates: { "USD/CNY": 7.2485 },
    feePct: 0.25,
    asOf: "14:02",
    source: "Desk quote",
    ageMinutes: 3,
  })),
  box("J3TimeRange", h(J3TimeRange, { modelValue: "1M", label: "Time range" })),
  box("J3AssetRow", h(J3AssetRow, {
    code: "USD",
    name: "US Dollar Reserve",
    subtitle: "Alderstone Operating · USD",
    amount: 84240.5,
    currency: "USD",
    changePct: 1.84,
    sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
  })),
  box("J3Watchlist", h(J3Watchlist, {
    summary: [{ label: "USD / CNY", value: "7.2485", changePct: 0.42 }],
    items: [
      {
        code: "USD",
        name: "US Dollar Reserve",
        subtitle: "Alderstone Operating · USD",
        amount: 84240.5,
        currency: "USD",
        changePct: 1.84,
        watched: true,
      },
    ],
    asOf: "14:02",
    source: "Delayed 10 min",
  })),
  box("J3PriceChart", h(J3PriceChart, {
    title: "Treasury net value",
    currency: "USD",
    points: [
      { label: "Nov 15", value: 118200 },
      { label: "Nov 19", value: 119450 },
      { label: "Dec 14", value: 126480 },
    ],
    baseline: 119000,
    asOf: "14:02",
    source: "Desk mark",
  })),
  box("J3Ledger", h(J3Ledger, {
    height: 76,
    items: [
      {
        id: "mv-focus-1",
        day: "Today · Dec 14",
        title: "Container deposit settlement for port clearing",
        counterparty: "Bramblequay Freight Ltd",
        time: "14:08",
        kind: "out",
        amount: 18400,
        currency: "USD",
        status: "matched",
        statusLabel: "Matched · R12",
        evidence: "Wire #W12",
      },
    ],
    onEvidence: () => {},
  })),
  box("J3Reconcile", h(J3Reconcile, {
    left: { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: "Alderstone Sample Bank", date: "Dec 13", amount: 4320.5, currency: "USD" },
    right: { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: "East Bay Bank", date: "Dec 13", amount: 4295.5, currency: "USD" },
    state: "partial",
    note: "$25.00 intermediary lifting fee deducted before credit.",
  })),
  box("J3BalanceHero", h(J3BalanceHero, {
    label: "Treasury balance",
    amount: 126480.5,
    currency: "USD",
    approxAmount: 916793.9,
    approxCurrency: "CNY",
    asOf: "14:02",
  })),
  box("J3AmountField", h(J3AmountField, {
    label: "Transfer amount",
    modelValue: 12500,
    "onUpdate:modelValue": () => undefined,
    currency: "USD",
    currencies: ["USD", "CNY"],
    max: 50000,
    quickAmounts: [2500],
  })),
  box("J3QuickActions", h(J3QuickActions, {
    items: [
      { id: "add", label: "Add", icon: "add", tone: "in" },
      { id: "send", label: "Send", icon: "send", tone: "out", disabled: true },
    ],
  })),
  // One slice and one period so the focus walk sees one stop per repeated button part without a duplicate part name.
  box("J3AllocationSplit", h(J3AllocationSplit, {
    title: "December settlement split",
    currency: "USD",
    items: [{ id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" }],
  })),
  box("J3CashFlow", h(J3CashFlow, {
    title: "Monthly cash flow",
    currency: "USD",
    periods: [{ label: "Dec", in: 53400, out: 32700 }],
  })),
  box("J3Budget", h(J3Budget, {
    label: "Monthly freight budget",
    spent: 13200,
    limit: 26000,
    currency: "USD",
    period: "Dec 2026 · day 14 of 31",
    pacePct: 55,
  })),
  box("J3PnLCalendar", h(J3PnLCalendar, {
    month: "Dec 2026",
    currency: "USD",
    startOffset: 2,
    days: [
      { day: 1, amount: 1420 },
      { day: 2, amount: -380 },
      { day: 3, amount: 920 },
    ],
  })),
  // C5 components (C5 coordinator).
  box("J3PlatformMark", h(J3PlatformMark, { platform: "aliwangwang" })),
  box("J3BarcodeLabel", h(J3BarcodeLabel, { kind: "barcode", code: "NP00012345A", name: "Taza de cerámica roja 350 ml", category: "陶瓷杯", language: "zh" })),
  box("J3DocumentCard", h(J3DocumentCard, {
    id: "doc-w12",
    type: "PDF",
    title: "W12 · SWIFT transfer acknowledgment",
    parties: "Alderstone Sample Bank",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 18400,
    currency: "USD",
    status: "ok",
    statusLabel: "Matched · R12",
    redacted: true,
  })),
  box("J3DocumentGallery", h(J3DocumentGallery, {
    height: 120,
    selected: gallerySelected.value,
    "onUpdate:selected": () => {
      gallerySelected.value = ["doc-w12", "doc-w15"];
    },
    items: [{
      id: "doc-w12",
      type: "PDF",
      title: "W12 · SWIFT transfer acknowledgment",
      parties: "Alderstone Sample Bank",
      date: "Dec 14",
      account: "•••• 4812",
      amount: 18400,
      currency: "USD",
      status: "ok",
      statusLabel: "Matched · R12",
      redacted: false,
    }],
  })),
  box("J3FileBrowser", h(J3FileBrowser, {
    stack: false,
    places: ["Downloads"],
    items: [{ id: "tokens.css", label: "tokens.css" }, { id: "styles.css", label: "styles.css" }],
    modelValue: "tokens.css",
    footer: "2 items · 1 selected",
  }, { detail: () => "tokens.css · 18 KB" })),
  // The middle page, so Previous and Next both work; Find is opened below. The long thumbnail labels make the rail
  // scroll with three pages, one for each listed thumbnail. A second viewer shows Retry.
  box("J3DocumentViewer", [h(J3DocumentViewer, {
    docId: "focus-doc",
    title: "W12.pdf",
    initialPage: 2,
    pages: [1, 2, 3].map((page) => ({
      page, label: `Sheet ${page}: ${"charges, credits and settled amounts, ".repeat(6)}`, header: page === 2 ? "Middle sheet" : `Sheet ${page}`,
      blocks: [{ title: "Lines", lines: Array.from({ length: 30 }, (_, index) => `Line ${index + 1}`) }],
    })),
    comparePages: [{ page: 1, header: "Sheet 1, first draft" }],
  }), h(J3DocumentViewer, { error: "The file stream stopped." })]),
  // Both bodies are held short so their scroll areas scroll and become tab stops.
  box("J3ImageViewer", [
    h("style", "#focus-rings .j3-image-viewer-strip, #focus-rings .j3-lightbox .j3-dialog-body { height: 80px; }"),
    h(J3ImageViewer, {
      modelValue: 1,
      items: ["Front", "Side", "Back"].map(title => ({ title, src: image, meta: { Format: "SVG" } })),
    }),
  ]),
  box("J3Lightbox", h(LightboxSpecimen)),
  box("J3RemoteFrame", [
    h(J3RemoteFrame, { state: "connected", label: "Pixel 8", device: "phone" }),
    h(J3RemoteFrame, { state: "disconnected", label: "Office PC", device: "desktop" }),
  ]),
  // One long cell: Tab past the last cell leaves the grid, and the sheet still scrolls sideways.
  box("J3SheetViewer", h(J3SheetViewer, {
    title: "Notes.xlsx",
    sheets: [{ name: "Notes", columns: ["Note"], rows: [["Carton four waits for its label. ".repeat(12)]] }, { name: "Rates", columns: ["Rate"], rows: [[7.2485]] }],
  })),
  box("J3TextViewer", h(J3TextViewer, {
    title: "payment-instruction.txt",
    text: Array.from({ length: 24 }, (_, index) => `Line ${index + 1}`).join("\n"),
  })),
  // C6 components (C5/C6 coordinator).
  box("J3Code", [
    h(J3Code, {
      label: "routes.ts",
      language: "TypeScript",
      lineNumbers: true,
      tabs: [
        {
          label: "Script",
          lang: "ts",
          text: Array.from(
            { length: 24 },
            (_, index) => `export const shipmentRouteNumber${index + 1} = "https://example.invalid/routes/shipment-${index + 1}";`,
          ).join("\n"),
        },
        { label: "Style", lang: "css", text: ".route { display: flex; }" },
      ],
    }),
    h("p", { style: "margin: 8px 0 0" }, [h(J3Code, { inline: true, text: "count" })]),
  ]),
  box("J3DiffView", h(J3DiffView, {
    label: "Release diff",
    style: "max-height: 120px",
    lines: Array.from({ length: 20 }, (_, index) => ({
      kind: index % 3 === 0 ? ("add" as const) : index % 3 === 1 ? ("remove" as const) : ("context" as const),
      line: index + 1,
      text: `const line_${index + 1} = ${index + 1};`,
    })),
  })),
  box("J3Terminal", h(J3Terminal, {
    label: "Build log",
    height: 120,
    lines: Array.from({ length: 20 }, (_, index) => ({ level: "ok", text: `Checked step ${index + 1}` })),
  })),
  box("J3CodeEditor", h(J3CodeEditor, {
    label: "clamp.ts",
    rows: 4,
    modelValue: Array.from({ length: 12 }, (_, index) => `const line_${index + 1} = ${index + 1};`).join("\n"),
  })),
  box("J3EditorSearch", h(J3EditorSearch, {
    modelValue: "radius",
    replaceText: "border-radius",
    replaceOpen: true,
    count: 12,
    index: 2,
    modes: ["Aa"],
  })),
  box("J3LogViewer", h(J3LogViewer, {
    height: 120,
    items: Array.from({ length: 30 }, (_, index) => ({
      id: index + 1,
      level: ["info", "ok", "warning", "error"][index % 4],
      text: `19:01:${String(12 + index).padStart(2, "0")}  Log line ${index + 1}`,
    })),
  })),
  box("J3JsonViewer", h(J3JsonViewer, {
    label: "Order",
    value: { file: "draft", count: 2 },
    expandDepth: 2,
    copyable: true,
  })),
  box("J3Diagnostics", h(J3Diagnostics, {
    items: [{ file: "App.vue", line: 12, state: "error", message: "Missing label" }],
  })),
  // A phone shows either the sections or the open section's rows (settings-panel.spec.mjs covers that switch).
  // Here both stay visible at every width, so each listed part can be reached.
  box("J3SettingsPanel", [h("style", '[data-c0="J3SettingsPanel"] .j3-settings-panel-nav { display: flex; } [data-c0="J3SettingsPanel"] .j3-settings-panel-pane { display: flex; }'), h(J3SettingsPanel, {
    unsaved: 1,
    footerLink: { label: "API keys", href: "#api-keys" },
    sections: [{ id: "privacy", label: "Privacy", rows: [
      { id: "mask", title: "Mask amounts on open", control: "switch", value: true },
      { id: "export", title: "Export audit trail", control: "button", actionLabel: "Export" },
    ] }],
  })]),
  box("J3ExampleFrame", h(J3ExampleFrame, {
    code: '<J3Status state="ok" label="Delivered" />',
    playground: "playground-j3status",
  }, () => h(J3Status, { state: "ok", label: "Delivered" }))),
  box("J3DocsSearch", h(J3DocsSearch, {
    title: "Search docs",
    items: [{ label: "Tokens", group: "Foundations" }],
  })),
  box("J3VersionSwitch", h(J3VersionSwitch, {
    label: "5.0.0",
    options: [
      { id: "current", label: "5.0 · current", checked: true },
      { id: "previous", label: "4.0 · archive" },
    ],
  })),
  box("J3PageActions", h(J3PageActions, {
    text: "# Welcome",
    editHref: "#focus-page-edit",
    playground: "playground-j3status",
  })),
  box("J3DocsLayout", h(J3DocsLayout)),
  box("J3DocsOutline", h(J3DocsOutline, {
    items: [
      { id: "usage", text: "Usage" },
      { id: "api", text: "API" },
    ],
    active: "usage",
    prefix: "focus-outline-",
  })),
  box("J3Pager", h(J3Pager, {
    previous: { id: "focus-prev", label: "Getting started" },
    next: { id: "focus-next", label: "Reference" },
  })),
  box("J3ApiTable", h("div", { style: "width: 240px" }, [
    h(J3ApiTable, {
      name: "Shipment",
      rows: [["veryLongPropertyIdentifierNameForHorizontalScrollOverflowCheck", "string | undefined", "Public shipment reference."]],
    }),
  ])),
  box("J3DosAndDonts", h(J3DosAndDonts, { good: "Use precise dates.", bad: "Avoid vague ETAs." })),
  box("J3Callout", h(J3Callout, { kind: "tip", title: "Track", text: "Pin the container." })),
  // C4 components (C4 coordinator).
  box("J3MessageBubble", h(J3MessageBubble, {
    sender: "Ana",
    text: "Uploading build",
    time: "09:18",
    state: "failed",
    error: "Network timeout",
    quote: { sender: "Lin", text: "Ships today." },
    image,
    alt: "Receipt",
    link: { url: "#theme-guide", title: "Theme guide", description: "Tokens and components" },
    forward: true,
    reactions: ["✓ 2"],
    onZoom: () => {},
  })),
  box("J3MessageList", h(J3MessageList, {
    height: 80,
    hasMore: true,
    selection: true,
    unreadCount: 2,
    messages: [{
      id: 1,
      sender: "Ana",
      text: Array.from({ length: 8 }, (_, index) => `Line ${index + 1} of the scrollable thread message.`).join("\n"),
      time: "09:01",
    }],
  })),
  box("J3ChatRow", h(J3ChatRow, {
    name: "Lin · Yiwu supplier",
    time: "10:31",
    preview: "今天可以发货。",
    unread: true,
    count: 2,
    pinned: true,
  }, { actions: () => h("span", "Archive") })),
  box("J3Composer", h(J3Composer, {
    modelValue: "",
    emoji: true,
    attach: true,
    camera: true,
    voice: true,
  })),
]).use(UI).mount(target);

// Expand the single long J3Code specimen so both expand/collapse (.j3-code-expand) and fullscreen (.j3-code-screen)
// controls are mounted together on one block without duplicating wrap, copy or viewport stops.
(target.querySelector('[data-c0="J3Code"] button.j3-code-expand') as HTMLButtonElement | null)?.click();

// Open Find in the document viewer with a query that matches the middle page only, so its field and match buttons
// are there and the page stays. focus.spec.mjs presses every part and then Escape, and Clear and Escape empty the
// field, so the query is put back for the next part.
const documentViewer = target.querySelector('[data-c0="J3DocumentViewer"]');
const fillDocumentSearch = async () => {
  await nextTick();
  const field = documentViewer?.querySelector<HTMLInputElement>(".j3-doc-viewer-search input");
  if (!field || field.value) return;
  field.value = "Middle";
  field.dispatchEvent(new Event("input", { bubbles: true }));
};
documentViewer?.querySelector<HTMLButtonElement>("button.j3-doc-viewer-find")?.click();
await fillDocumentSearch();
documentViewer?.addEventListener("click", fillDocumentSearch);
documentViewer?.addEventListener("keyup", fillDocumentSearch);

// Open the overflowing table view on the first J3Chart so focus.spec.mjs verifies .j3-plot-table-wrap[tabindex="0"].
const chartToggle = target.querySelector('[data-c0="J3Chart"] button.j3-plot-toggle') as HTMLButtonElement | null;
chartToggle?.click();
await nextTick();
await nextTick();
(document.activeElement as HTMLElement | null)?.blur?.();
