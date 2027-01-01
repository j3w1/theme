import assert from "node:assert/strict";
import test from "node:test";
import { readJson, readText } from "../scripts/lib/fs.mjs";
import { loadPageText, renderComponentTwinText } from "../scripts/lib/ui-page-text.mjs";
import { focusRings } from "../packages/ui/src/metadata/focus.ts";

const manifest = await readJson("theme.json");
const pkg = await readJson("packages/ui/package.json");
for (const id of ["j3textfield", "j3textarea"]) {
  test(`${id} documents default input timing and the supported string modifiers`, async () => {
    const { component } = await readJson(`exports/ui/contracts/${id}.json`);
    assert.match(component.keyboard, /by default.*update:modelValue.*input/i);
    assert.match(component.keyboard, /\.lazy.*change/);
    assert.match(component.keyboard, /\.trim/);
    assert.match(component.keyboard, /:model-modifiers=/);
    assert.match(component.keyboard, /omit \.number/i);
  });
}

test("J3Multiselect exports its disabled frame, chevron and chip border roles", async () => {
  const { component } = await readJson("exports/ui/contracts/j3multiselect.json");
  for (const token of ["--color-v5-edge", "--color-v5-disabled-border", "--color-v5-line"]) {
    assert.ok(component.tokens.includes(token), token);
  }
});

// Which components exist, in one block per batch.
const names = [
  "J3Provider", "J3ScrollArea", "J3Stack", "J3Cluster", "J3Grid", "J3Icon", "J3Kbd", "J3Match", "J3Button",
  // C1 components (C1 coordinator).
  "J3Field", "J3Fieldset",
  "J3Checkbox", "J3Switch",
  "J3TextField", "J3Textarea",
  "J3NumberField", "J3SearchField",
  "J3Wizard",
  "J3RadioGroup", "J3Segmented",
  "J3FileInput",
  "J3CopyButton",
  "J3ToggleButton", "J3ButtonGroup",
  "J3Select",
  "J3TimePicker",
  "J3Range", "J3RangeSlider",
  "J3Multiselect",
  "J3TagInput", "J3InlineEdit",
  "J3DatePicker", "J3DateRangePicker", "J3MonthPicker",
  "J3FollowUpPicker",
  "J3ColorField",
  "J3SplitButton",
  "J3IconButton", "J3Link",
  "J3VirtualList", "J3Status", "J3Thumbnail", "J3Tooltip", "J3Popover",
  // C2 components (C2 coordinator).
  "J3Text", "J3RelativeTime",
  "J3Splitter",
  "J3Page", "J3PageHeader",
  "J3CommandPalette",
  "J3Tabs",
  "J3AppBar",
  "J3WorkspaceSwitcher",
  "J3Disclosure", "J3Tree",
  "J3Menu",
  "J3Dialog", "J3Drawer", "J3ConfirmDialog",
  // C3 components (C3 coordinator).
  "J3Badge", "J3Chip", "J3Avatar",
  "J3Skeleton", "J3LoadingIndicator", "J3Progress", "J3RouteProgress",
  "J3Money", "J3CurrencyCoin",
  "J3EmptyState", "J3ErrorState", "J3WaitState",
  "J3Stat", "J3StatList", "J3DescriptionList",
  "J3Timeline", "J3Board",
  "J3Alert", "J3Banner", "J3Toast",
  "J3Chart",
  "J3List", "J3ListRow", "J3ActivityRow",
  "J3Sparkline",
  "J3StackBar", "J3Gauge", "J3Latency",
  "J3Heatmap", "J3Funnel", "J3Gantt", "J3MilestoneTrack", "J3UptimeBar",
  "J3Table", "J3DataTable", "J3FilterBar",
  "J3Graph", "J3NodeChip",
  "J3FxRate", "J3FxConverter", "J3AssetRow", "J3Watchlist", "J3TimeRange", "J3PriceChart",
  "J3Ledger", "J3Reconcile",
  "J3BalanceHero", "J3AmountField", "J3QuickActions",
  "J3AllocationSplit", "J3CashFlow", "J3Budget", "J3PnLCalendar",
  // C5 components (C5 coordinator).
  "J3PlatformMark",
  "J3BarcodeLabel",
  "J3DocumentGallery",
  "J3DocumentCard",
  "J3FileBrowser",
  "J3DocumentViewer",
  "J3ImageViewer",
  "J3Lightbox",
  "J3RemoteFrame",
  "J3SheetViewer",
  "J3TextViewer",
  // C6 components (C5/C6 coordinator).
  "J3Code", "J3DiffView", "J3Terminal",
  "J3CodeEditor", "J3EditorSearch",
  "J3LogViewer", "J3JsonViewer", "J3Diagnostics",
  "J3SettingsPanel",
  "J3ExampleFrame",
  "J3DocsSearch", "J3VersionSwitch", "J3PageActions",
  "J3DocsLayout", "J3DocsOutline", "J3Pager", "J3ApiTable", "J3DosAndDonts", "J3Callout",
  // C2 components (C2 coordinator), appended.
  "J3SkipLink", "J3Breadcrumbs",
  "J3Panel", "J3Card",
  "J3SidebarNav",
  "J3Prose",
  "J3Pagination", "J3Toolbar",
  "J3HoverCard",
  "J3ShortcutsDialog",
  // C4 components (C4 coordinator).
  "J3MessageList", "J3MessageBubble",
  "J3ChatRow", "J3Composer",
];
// Their order is navigation.json's (A297).
const nameOf = new Map(names.map((name) => [name.toLowerCase(), name]));
const listed = (await readJson("packages/ui/src/metadata/navigation.json")).map(({ id }) => nameOf.get(id) ?? id);
const requiredTokens = {
  J3Provider: ["--mono", "--selection"], // C0 row 1
  J3ScrollArea: ["--v5-size-gutter", "--v5-size-indicator", "--v5-size-expanded", "--color-v5-thumb-indicator", "--color-v5-thumb-expanded"], // C0 row 2
  J3Stack: ["--v5-size-gap"], // C0 row 3
  J3Cluster: ["--v5-size-gap"], // C0 row 4
  J3Grid: ["--v5-size-gap"], // C0 row 5
  J3Icon: ["--density-icon"], // C0 row 8
  J3Kbd: ["--v5-size-key-radius", "--color-v5-canvas", "--color-v5-line", "--color-v5-text", "--v5-type-font-caption", "--color-v5-key-legend-pressed", "--color-v5-cap"], // C0 row 6
  J3Match: ["--color-v5-heading"], // C0 row 7
  J3Button: ["--mono", "--color-v5-primary"], // C1 row 1
  // C1 components (C1 coordinator).
  J3Field: ["--v5-size-space-4", "--v5-size-space-8", "--color-v5-text", "--color-v5-muted", "--color-v5-active", "--color-v5-danger", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-mono"], // C1 row 26
  J3Fieldset: ["--v5-size-space-12", "--v5-size-space-4", "--v5-size-hair", "--color-v5-line", "--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-font-panel"], // C1 row 27
  J3Checkbox: ["--v5-size-space-4", "--v5-size-space-8", "--v5-size-control-height", "--v5-size-hair", "--color-v5-text", "--color-v5-control", "--color-v5-canvas", "--color-v5-bright", "--color-v5-primary", "--color-v5-danger", "--color-v5-active", "--color-v5-track", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-quick", "--v5-motion-slow", "--v5-motion-motion-ease"], // C1 row 14
  J3Switch: ["--v5-size-space-2", "--v5-size-space-8", "--v5-size-control-height", "--v5-size-hair", "--color-v5-text", "--color-v5-control", "--color-v5-canvas", "--color-v5-primary", "--color-v5-bright", "--color-v5-heading", "--color-v5-busy-ring", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-regular", "--v5-motion-motion-ease", "--v5-motion-busy-turn"], // C1 row 16
  J3TextField: ["--v5-size-hair", "--v5-size-control-height", "--color-v5-edge", "--color-v5-canvas", "--color-v5-text", "--color-v5-muted", "--color-v5-control", "--color-v5-active", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-size-arc-size"], // C1 row 8
  J3Textarea: ["--v5-size-hair", "--color-v5-edge", "--color-v5-canvas", "--color-v5-text", "--color-v5-bright", "--color-v5-muted", "--color-v5-active", "--color-v5-danger", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-leading-ui"], // C1 row 9
  J3NumberField: ["--v5-size-hair", "--v5-size-control-height", "--v5-size-space-4", "--v5-size-space-8", "--color-v5-edge", "--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-muted", "--color-v5-active", "--color-v5-hover", "--color-v5-select", "--color-v5-focus", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-mono"], // C1 row 10
  J3SearchField: ["--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--color-v5-text", "--color-v5-subtle", "--color-v5-active", "--color-v5-heading", "--v5-type-font-caption"], // C1 row 11
  J3Wizard: ["--v5-size-space-8", "--v5-size-space-12", "--color-v5-canvas", "--color-v5-line", "--color-v5-muted", "--color-v5-heading", "--color-v5-active", "--color-v5-money-in", "--v5-type-font-panel", "--v5-type-font-ui"], // C1 row 28
  J3RadioGroup: ["--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-16", "--v5-size-control-height", "--v5-size-hair", "--color-v5-text", "--color-v5-muted", "--color-v5-subtle", "--color-v5-control", "--color-v5-canvas", "--color-v5-bright", "--color-v5-danger", "--color-v5-active", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-mono", "--v5-motion-quick", "--v5-motion-motion-ease"], // C1 row 15
  J3Segmented: ["--color-v5-active", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-control-height", "--v5-size-hair", "--color-v5-structure", "--color-v5-canvas", "--color-v5-text", "--color-v5-muted", "--color-v5-heading", "--color-v5-select", "--color-v5-selected", "--color-v5-bright", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-regular", "--v5-motion-motion-ease"], // C1 row 17
  J3FileInput: ["--v5-size-space-12", "--color-v5-line", "--color-v5-canvas", "--color-v5-structure", "--color-v5-rose", "--color-v5-active", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-font-caption"], // C1 row 25
  J3CopyButton: ["--color-v5-rose", "--color-v5-bright", "--color-v5-edge", "--color-v5-green", "--color-v5-danger", "--v5-type-font-panel", "--v5-motion-motion-fast", "--color-v5-code-surface", "--color-v5-hairline"], // C1 row 6
  J3ToggleButton: ["--color-v5-line", "--color-v5-text", "--color-v5-select", "--color-v5-selected", "--color-v5-heading", "--color-v5-on-hover", "--color-v5-on-press"],
  J3ButtonGroup: ["--color-v5-structure", "--color-v5-canvas", "--v5-state-disabled-opacity", "--v5-type-font-panel"],
  J3Select: ["--color-v5-text", "--color-v5-edge", "--color-v5-active", "--color-v5-muted", "--color-v5-danger", "--color-v5-focus", "--color-v5-selected", "--v5-type-font-ui", "--v5-size-control-height", "--v5-state-disabled-opacity"],
  J3TimePicker: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-active", "--color-v5-control", "--color-v5-focus", "--color-v5-hover", "--color-v5-selected", "--color-v5-raised", "--color-v5-line", "--color-v5-frame-hover", "--color-v5-primary", "--color-v5-toggle-rest", "--color-v5-data-rule", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-heading", "--color-v5-text", "--color-v5-rose", "--color-v5-muted", "--color-v5-subtle", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-hair", "--v5-size-control-height", "--v5-size-option-height", "--v5-size-gutter", "--v5-type-font-ui", "--v5-type-mono"], // C1 row 21
  J3Range: ["--v5-size-control-height", "--v5-size-space-8", "--v5-size-space-6", "--v5-size-space-4", "--v5-size-space-2", "--v5-size-space-10", "--v5-size-hair", "--v5-size-icon-size", "--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-bright", "--color-v5-control", "--color-v5-active", "--color-v5-accent", "--color-v5-focus", "--color-v5-danger", "--v5-state-disabled-opacity", "--v5-type-mono", "--v5-type-font-ui", "--v5-motion-quick"], // C1 row 23
  J3RangeSlider: ["--v5-size-control-height", "--v5-size-space-8", "--v5-size-space-6", "--v5-size-space-4", "--v5-size-space-2", "--v5-size-space-10", "--v5-size-hair", "--v5-size-icon-size", "--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-bright", "--color-v5-control", "--color-v5-active", "--color-v5-accent", "--color-v5-focus", "--color-v5-danger", "--v5-state-disabled-opacity", "--v5-type-mono", "--v5-type-font-ui", "--v5-motion-quick"], // C1 row 24
  J3Multiselect: ["--color-v5-rose", "--color-v5-control", "--color-v5-primary", "--color-v5-bright", "--v5-state-disabled-opacity"],
  J3TagInput: ["--color-v5-text", "--color-v5-edge", "--color-v5-canvas", "--color-v5-heading", "--color-v5-muted", "--color-v5-active", "--color-v5-control", "--color-v5-danger", "--color-v5-hover", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-option-height", "--v5-size-option-inset", "--v5-size-check-slot", "--v5-type-font-ui", "--v5-type-leading-ui", "--v5-type-font-panel", "--v5-type-mono", "--v5-state-disabled-opacity"], // C1 row 12
  J3InlineEdit: ["--color-v5-text", "--color-v5-line", "--color-v5-danger", "--v5-size-hair", "--v5-size-control-height", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-ui", "--v5-type-mono"], // C1 row 13
  J3DatePicker: ["--color-v5-canvas", "--color-v5-line", "--color-v5-active", "--color-v5-focus", "--color-v5-hover", "--color-v5-heading", "--color-v5-bright", "--color-v5-text", "--color-v5-rose", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-hair", "--v5-size-option-height", "--v5-size-option-inset", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono"], // C1 row 20
  J3DateRangePicker: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-line", "--color-v5-active", "--color-v5-focus", "--color-v5-hover", "--color-v5-select", "--color-v5-primary", "--color-v5-on-hover", "--color-v5-heading", "--color-v5-bright", "--color-v5-text", "--color-v5-rose", "--color-v5-muted", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-hair", "--v5-size-option-height", "--v5-size-option-inset", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono"],
  J3MonthPicker: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-line", "--color-v5-active", "--color-v5-focus", "--color-v5-hover", "--color-v5-select", "--color-v5-primary", "--color-v5-on-hover", "--color-v5-heading", "--color-v5-bright", "--color-v5-text", "--color-v5-rose", "--color-v5-muted", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-hair", "--v5-size-option-height", "--v5-size-option-inset", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono"],
  J3FollowUpPicker: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-line", "--color-v5-control", "--color-v5-active", "--color-v5-focus", "--color-v5-hover", "--color-v5-selected", "--color-v5-heading", "--color-v5-bright", "--color-v5-text", "--color-v5-rose", "--color-v5-muted", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-hair", "--v5-size-control-height", "--v5-size-option-height", "--v5-size-option-inset", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono"],
  J3ColorField: ["--v5-size-space-8", "--v5-size-space-6", "--v5-size-panel-padding", "--v5-size-hair", "--color-v5-text", "--color-v5-bright", "--color-v5-heading", "--color-v5-canvas", "--color-v5-optical-white", "--color-v5-line", "--color-v5-active", "--color-v5-focus", "--color-v5-danger", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-type-mono", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-ui"], // C1 row 22
  J3SplitButton: ["--color-v5-structure", "--color-v5-canvas", "--color-v5-text", "--color-v5-control", "--color-v5-active", "--color-v5-primary", "--color-v5-primary-hover", "--color-v5-select", "--color-v5-selected", "--color-v5-rose", "--color-v5-bright", "--color-v5-heading", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-size-hair", "--v5-size-control-height", "--v5-size-control-padding", "--v5-type-font-panel", "--v5-motion-motion-fast", "--v5-motion-motion-ease", "--v5-motion-motion-regular"], // C1 row 3
  J3IconButton: ["--color-v5-hover", "--color-v5-heading", "--color-v5-text"], // C1 row 2
  J3Link: ["--color-v5-link", "--color-v5-focus", "--hair", "--v5-size-link-icon-gap", "--v5-state-disabled-opacity", "--v5-type-mono"], // C1 row 7
  J3VirtualList: ["--v5-size-space-8", "--v5-size-hair", "--color-v5-muted", "--color-v5-track", "--v5-size-gutter"], // C0 row 10
  J3Status: ["--color-v5-status-quiet", "--color-v5-status-ok", "--v5-type-font-ui", "--v5-motion-progress-slide"], // C0 row 9
  J3Thumbnail: ["--v5-size-hair", "--color-v5-edge", "--color-v5-line", "--color-v5-canvas", "--color-v5-active", "--color-v5-focus", "--color-v5-muted", "--v5-type-font-caption", "--color-v5-disabled-border", "--v5-state-disabled-opacity"], // C0 row 13
  J3Tooltip: ["--color-v5-canvas", "--color-v5-control", "--color-v5-heading", "--v5-size-hair", "--v5-motion-motion-fast"], // C0 row 11
  J3Popover: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--v5-size-hair", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C0 row 12
  // C2 components (C2 coordinator).
  J3Text: ["--color-v5-text", "--color-v5-heading", "--color-v5-violet", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-sky", "--color-v5-muted", "--v5-type-font-h1", "--v5-type-font-h2", "--v5-type-font-h3", "--v5-type-font-h4", "--v5-type-font-caption", "--v5-type-leading-heading", "--v5-type-mono"], // C2 row 6
  J3RelativeTime: ["--color-v5-text", "--color-v5-time-rule", "--color-v5-focus", "--v5-size-hair"], // C2 row 8
  J3Splitter: ["--v5-size-hair", "--color-v5-track", "--color-v5-canvas", "--color-v5-text", "--v5-type-font-panel", "--color-v5-active", "--color-v5-accent", "--color-v5-focus", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C2 row 4
  J3Page: ["--v5-size-space-lg", "--color-v5-text", "--v5-size-hair", "--color-v5-line"], // C2 row 1
  J3PageHeader: ["--v5-size-gap", "--density-row-height", "--color-v5-heading", "--v5-type-font-h1", "--v5-type-leading-heading", "--v5-type-font-caption", "--color-v5-title-line"], // C2 row 2
  J3CommandPalette: ["--color-v5-canvas", "--color-v5-control", "--color-v5-line", "--color-v5-edge", "--color-v5-active", "--color-v5-focus", "--color-v5-backdrop", "--color-v5-title-line", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-bright", "--color-v5-muted", "--color-v5-subtle", "--color-v5-hover", "--v5-size-control-height", "--v5-size-option-height", "--v5-size-option-inset", "--v5-size-check-slot", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono"], // C2 row 20
  J3Tabs: ["--color-v5-text", "--color-v5-muted", "--color-v5-heading", "--color-v5-bright", "--color-v5-canvas", "--color-v5-accent", "--color-v5-hover", "--color-v5-ghost-hover", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-control-height", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-gutter", "--v5-size-hair", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-leading-reading", "--v5-type-mono", "--v5-motion-motion", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C2 row 13
  J3AppBar: ["--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-muted", "--color-v5-line", "--color-v5-focus", "--v5-size-hair", "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-10", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-mono"], // C2 row 9
  J3WorkspaceSwitcher: [], // C2 row 10: J3Select draws it
  J3Disclosure: ["--color-v5-text", "--color-v5-heading", "--color-v5-rose", "--color-v5-subtle", "--color-v5-selected", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-space-16", "--v5-size-space-24", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-leading-ui", "--v5-type-leading-reading", "--v5-type-measure", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C2 row 17
  J3Tree: ["--color-v5-text", "--color-v5-muted", "--color-v5-rose", "--color-v5-heading", "--color-v5-hover", "--color-v5-active", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-hair", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C2 row 18
  J3Menu: ["--color-v5-text", "--color-v5-hover", "--color-v5-heading", "--color-v5-selected", "--color-v5-focus", "--color-v5-danger", "--color-v5-line", "--color-v5-bright", "--color-v5-muted", "--v5-size-option-height", "--v5-size-option-inset", "--v5-size-check-slot", "--v5-size-hair", "--v5-state-disabled-opacity", "--v5-type-font-ui", "--v5-type-font-caption", "--color-v5-structure"], // C2 row 19
  J3Dialog: ["--color-v5-canvas", "--color-v5-control", "--color-v5-line", "--color-v5-backdrop", "--color-v5-title-line", "--color-v5-text", "--color-v5-heading", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-space-16", "--v5-type-font-panel", "--v5-type-mono", "--v5-motion-motion", "--v5-motion-motion-fast", "--v5-motion-motion-regular", "--v5-motion-motion-ease"], // C2 row 21
  J3Drawer: ["--color-v5-canvas", "--color-v5-control", "--color-v5-line", "--color-v5-backdrop", "--v5-motion-motion", "--v5-motion-motion-ease"], // C2 row 23
  J3ConfirmDialog: ["--color-v5-danger-fill", "--color-v5-danger-fill-border", "--color-v5-heading", "--color-v5-danger-fill-hover", "--color-v5-bright"], // C2 row 22
  // C3 components (C3 coordinator).
  J3Badge: ["--color-v5-canvas", "--color-v5-line", "--color-v5-muted", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-sky", "--color-v5-accent", "--color-v5-track", "--color-v5-heading", "--color-v5-focus", "--v5-size-hair", "--v5-size-space-4", "--v5-type-font-caption", "--v5-type-mono"], // C3 row 1
  J3Chip: ["--color-v5-canvas", "--color-v5-line", "--color-v5-edge", "--color-v5-text", "--color-v5-heading", "--color-v5-raised", "--color-v5-hover", "--color-v5-ghost-hover", "--color-v5-select", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-selected", "--color-v5-chip-remove", "--color-v5-accent", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-chip-height", "--v5-size-hair", "--v5-type-font-caption", "--v5-type-font-h3", "--v5-type-mono"], // C3 row 2
  J3Avatar: ["--color-v5-canvas", "--color-v5-line", "--color-v5-text", "--color-v5-muted", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--v5-size-hair", "--v5-type-mono"], // C3 row 3
  J3Skeleton: ["--v5-size-gap", "--color-v5-skeleton", "--color-v5-track"], // C3 row 33
  J3LoadingIndicator: ["--v5-size-gap", "--color-v5-text", "--v5-type-font-ui", "--v5-type-leading-ui", "--color-v5-track", "--color-v5-accent", "--v5-motion-busy-turn"], // C3 row 32
  J3Progress: ["--color-v5-text", "--v5-type-font-ui", "--v5-type-leading-ui", "--v5-size-gap", "--v5-size-space-16", "--v5-type-font-caption", "--v5-size-progress-height", "--color-v5-track", "--color-v5-accent", "--v5-motion-progress-slide", "--v5-motion-motion-fast", "--v5-size-hair", "--color-v5-line", "--color-v5-muted"], // C3 row 30
  J3RouteProgress: ["--v5-motion-collapse-time", "--v5-motion-motion-ease", "--color-v5-accent", "--v5-motion-motion-regular", "--v5-motion-motion-fast", "--color-v5-danger"], // C3 row 31
  J3Money: ["--color-v5-money-neutral", "--color-v5-money-in", "--color-v5-money-out", "--color-v5-money-label", "--color-v5-money-note", "--color-v5-canvas", "--color-v5-surface", "--color-v5-hover", "--color-v5-line", "--color-v5-text", "--v5-type-font-lead", "--v5-type-font-caption", "--v5-state-disabled-opacity", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6"], // C3 row 37
  J3CurrencyCoin: ["--v5-size-hair", "--color-v5-line", "--color-v5-rose", "--color-v5-canvas", "--color-v5-money-in", "--color-v5-accent", "--color-v5-money-out", "--color-v5-violet", "--color-v5-bright", "--color-v5-heading"], // C3 row 38
  J3EmptyState: ["--color-v5-canvas", "--color-v5-line", "--color-v5-structure", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-active", "--v5-size-hair", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-motion-motion-fast"], // C3 row 34
  J3ErrorState: ["--color-v5-canvas", "--color-v5-line", "--color-v5-track", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-muted", "--color-v5-danger", "--color-v5-active", "--color-v5-accent", "--v5-size-hair", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-mono", "--v5-motion-motion-fast"], // C3 row 35
  J3WaitState: ["--color-v5-canvas", "--color-v5-line", "--color-v5-selected", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-focus", "--v5-size-hair", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-font-ui", "--v5-type-font-panel", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C3 row 36
  J3Stat: ["--v5-size-space-4", "--v5-size-space-12", "--v5-size-hair", "--v5-size-gap", "--color-v5-text", "--color-v5-canvas", "--color-v5-line", "--color-v5-active", "--color-v5-money-out", "--color-v5-money-in", "--color-v5-money-label", "--color-v5-danger", "--color-v5-gold", "--color-v5-green", "--color-v5-status-info", "--color-v5-muted"], // C3 row 4
  J3StatList: ["--v5-size-gap", "--v5-size-space-12", "--v5-size-space-8", "--v5-size-space-6", "--v5-size-space-10", "--v5-size-hair", "--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-heading", "--color-v5-title-line", "--color-v5-data-rule", "--color-v5-subtle", "--color-v5-money-in", "--color-v5-money-out", "--color-v5-money-label", "--color-v5-gold", "--v5-type-font-h2", "--v5-type-leading-heading"], // C3 row 5
  J3DescriptionList: ["--v5-size-space-8", "--v5-size-space-16", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-hair", "--color-v5-canvas", "--color-v5-line", "--color-v5-text", "--color-v5-muted"], // C3 row 9
  J3Timeline: ["--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-muted", "--color-v5-edge", "--color-v5-line", "--color-v5-active", "--color-v5-accent", "--color-v5-green", "--color-v5-money-in", "--color-v5-track", "--v5-size-hair", "--v5-size-gap", "--v5-size-control-height", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-mono"], // C3 row 10
  J3Board: ["--color-v5-text", "--color-v5-heading", "--color-v5-subtle", "--color-v5-line", "--color-v5-hover", "--v5-size-hair", "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono"], // C3 row 11
  J3Alert: ["--color-v5-sky", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-canvas", "--color-v5-rose", "--color-v5-selected", "--color-v5-focus", "--color-v5-text", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C3 row 27
  J3Banner: ["--color-v5-sky", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-canvas", "--color-v5-rose", "--color-v5-selected", "--color-v5-focus", "--color-v5-text", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-leading-ui", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C3 row 28
  J3Toast: ["--color-v5-sky", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-canvas", "--color-v5-rose", "--color-v5-selected", "--color-v5-focus", "--color-v5-text", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-motion", "--v5-motion-motion-ease", "--v5-motion-motion-fast", "--v5-motion-motion-regular"], // C3 row 29
  J3Chart: [
    "--color-v5-canvas", "--color-v5-data-rule", "--color-v5-track", "--color-v5-text", "--color-v5-bright", "--color-v5-focus", "--color-v5-raised",
    "--color-v5-accent", "--color-v5-gold", "--color-v5-green", "--color-v5-violet", "--color-v5-money-in", "--color-v5-money-out",
    "--color-v5-rose", "--color-v5-heading", "--color-v5-muted", "--color-v5-subtle", "--color-v5-line", "--color-v5-structure",
    "--color-v5-header-separator", "--color-v5-hairline", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8",
    "--v5-type-font-panel", "--v5-type-font-caption",
  ], // C3 row 15
  J3List: ["--color-v5-text", "--color-v5-selected", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-control-height", "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-hair", "--v5-type-font-panel", "--v5-type-mono"], // C3 row 6
  J3ListRow: ["--color-v5-line", "--color-v5-text", "--color-v5-bright", "--color-v5-heading", "--color-v5-muted", "--color-v5-hover", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-10", "--v5-size-hair", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C3 row 7
  J3ActivityRow: ["--color-v5-line", "--color-v5-text", "--color-v5-bright", "--color-v5-heading", "--color-v5-hover", "--color-v5-focus", "--color-v5-disabled-border", "--v5-state-disabled-opacity", "--v5-size-gap", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-10", "--v5-size-hair", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C3 row 8
  J3Sparkline: [
    "--color-v5-text", "--color-v5-raised", "--color-v5-accent", "--color-v5-gold", "--color-v5-bright", "--color-v5-heading",
    "--color-v5-focus", "--color-v5-money-in", "--v5-size-hair", "--v5-size-space-4", "--v5-type-font-panel", "--v5-type-font-caption",
  ], // C3 row 16
  J3StackBar: [
    "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-12", "--color-v5-text", "--color-v5-raised", "--color-v5-money-label",
    "--color-v5-data-rule", "--color-v5-subtle", "--color-v5-accent", "--color-v5-gold", "--color-v5-green", "--color-v5-violet",
    "--color-v5-bright", "--color-v5-money-out-fill", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption",
    "--v5-type-leading-reading",
  ], // C3 row 17
  J3Gauge: [
    "--v5-size-space-2", "--v5-size-space-6", "--v5-size-space-10", "--v5-size-space-16", "--v5-size-space-20",
    "--color-v5-text", "--color-v5-gold", "--color-v5-heading", "--color-v5-subtle", "--color-v5-track", "--color-v5-accent",
    "--color-v5-danger", "--color-v5-canvas", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption",
    "--v5-motion-slow", "--v5-motion-motion-ease",
  ], // C3 row 24
  J3Latency: [
    "--v5-size-gap", "--v5-type-mono", "--v5-type-font-ui", "--v5-type-leading-ui", "--color-v5-text",
  ], // C3 row 25
  J3Heatmap: [
    "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-hair",
    "--color-v5-canvas", "--color-v5-line", "--color-v5-track", "--color-v5-rose", "--color-v5-heading",
    "--color-v5-subtle", "--color-v5-focus", "--color-v5-money-in", "--color-v5-money-out",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 18
  J3Funnel: [
    "--v5-size-space-4", "--v5-size-space-8", "--v5-size-hair",
    "--color-v5-canvas", "--color-v5-line", "--color-v5-track", "--color-v5-hover",
    "--color-v5-rose", "--color-v5-heading", "--color-v5-subtle", "--color-v5-focus", "--color-v5-money-in",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 19
  J3Gantt: [
    "--v5-size-space-4", "--v5-size-space-8", "--v5-size-hair",
    "--color-v5-canvas", "--color-v5-line", "--color-v5-track", "--color-v5-hover",
    "--color-v5-rose", "--color-v5-heading", "--color-v5-subtle", "--color-v5-focus", "--color-v5-money-in",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 22
  J3MilestoneTrack: [
    "--v5-size-space-4", "--v5-size-space-8", "--v5-size-hair",
    "--color-v5-canvas", "--color-v5-line", "--color-v5-hover",
    "--color-v5-rose", "--color-v5-heading", "--color-v5-subtle", "--color-v5-focus", "--color-v5-money-out",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 23
  J3UptimeBar: [
    "--v5-size-space-2", "--v5-size-space-8", "--v5-size-hair",
    "--color-v5-canvas", "--color-v5-line", "--color-v5-track",
    "--color-v5-rose", "--color-v5-heading", "--color-v5-subtle", "--color-v5-focus",
    "--color-v5-money-in", "--color-v5-money-out", "--color-v5-violet",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 26
  J3Table: ["--color-v5-canvas", "--color-v5-text", "--color-v5-subtle", "--color-v5-structure", "--color-v5-hairline", "--color-v5-header-separator", "--color-v5-zebra", "--color-v5-selected", "--color-v5-rose", "--color-v5-focus", "--color-v5-line", "--color-v5-skeleton", "--color-v5-track", "--v5-size-hair", "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-ui", "--v5-type-mono", "--v5-state-disabled-opacity"], // C3 row 12
  J3DataTable: ["--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-hover", "--color-v5-focus", "--v5-size-hair", "--v5-size-gap", "--v5-size-control-height", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-ui", "--v5-type-leading-ui"], // C3 row 13
  J3FilterBar: ["--v5-size-gap"], // C3 row 14
  J3Graph: [
    "--color-v5-canvas", "--color-v5-line", "--color-v5-surface", "--color-v5-muted", "--color-v5-bright",
    "--color-v5-heading", "--color-v5-edge", "--color-v5-hover", "--color-v5-accent", "--color-v5-focus",
    "--color-v5-rose", "--color-v5-data-rule", "--color-v5-danger", "--color-v5-gold", "--color-v5-selected",
    "--v5-size-hair", "--v5-size-space-8", "--v5-type-mono", "--v5-type-leading-ui",
    "--v5-motion-motion-fast", "--v5-motion-motion-ease",
  ], // C3 row 20
  J3NodeChip: [
    "--color-v5-text", "--color-v5-heading", "--color-v5-muted", "--color-v5-line", "--color-v5-surface",
    "--color-v5-raised", "--color-v5-hover", "--color-v5-message-own", "--color-v5-accent", "--color-v5-focus",
    "--color-v5-selected", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8",
    "--v5-type-mono", "--v5-type-leading-ui",
  ], // C3 row 21
  J3FxRate: [
    "--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-subtle",
    "--color-v5-gold", "--color-v5-hairline", "--color-v5-data-rule", "--color-v5-raised",
    "--color-v5-money-in", "--color-v5-money-out", "--color-v5-money-label",
    "--v5-size-gap", "--v5-size-hair", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
  ], // C3 row 42
  J3FxConverter: [
    "--color-v5-canvas", "--color-v5-control", "--color-v5-edge", "--color-v5-focus", "--color-v5-text",
    "--color-v5-subtle", "--color-v5-gold",
    "--v5-size-gap", "--v5-size-hair", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono",
    "--v5-motion-motion-fast", "--v5-motion-motion-ease",
  ], // C3 row 43
  J3AssetRow: [
    "--color-v5-text", "--color-v5-bright", "--color-v5-heading", "--color-v5-subtle",
    "--color-v5-hover", "--color-v5-select", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-focus",
    "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12",
    "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption",
    "--v5-motion-motion-fast", "--v5-motion-motion-ease",
  ], // C3 row 44
  J3Watchlist: [
    "--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-subtle",
    "--color-v5-gold", "--color-v5-data-rule", "--color-v5-money-label",
    "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-space-20",
    "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption",
  ], // C3 row 45
  J3TimeRange: [
    "--color-v5-structure", "--color-v5-canvas", "--color-v5-text", "--color-v5-muted", "--color-v5-heading",
    "--color-v5-select", "--color-v5-selected", "--color-v5-bright", "--color-v5-on-hover", "--color-v5-on-press",
    "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-size-control-height", "--v5-size-hair", "--v5-size-space-8",
    "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-mono", "--v5-motion-regular", "--v5-motion-motion-ease",
  ], // C3 row 46
  J3PriceChart: [
    "--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-rose", "--color-v5-heading",
    "--color-v5-subtle", "--color-v5-gold", "--color-v5-focus", "--color-v5-data-rule", "--color-v5-structure",
    "--color-v5-edge", "--color-v5-line", "--color-v5-track", "--color-v5-hairline",
    "--color-v5-money-in", "--color-v5-money-out", "--color-v5-money-label",
    "--v5-size-gap", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6",
    "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-size-space-20",
    "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption",
  ], // C3 row 47
  J3Ledger: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-strip", "--color-v5-data-rule", "--color-v5-subtle", "--color-v5-hairline", "--color-v5-hover", "--color-v5-focus", "--color-v5-rose", "--color-v5-heading", "--color-v5-accent", "--color-v5-money-label", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-control-height", "--v5-size-link-icon-gap", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-size-space-20", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C3 row 17
  J3Reconcile: ["--color-v5-data-rule", "--color-v5-text", "--color-v5-canvas", "--color-v5-control", "--color-v5-subtle", "--color-v5-heading", "--color-v5-line", "--color-v5-money-in", "--color-v5-gold", "--color-v5-accent", "--color-v5-hairline", "--color-v5-money-label", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-20", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-leading-reading"], // C3 row 17
  J3BalanceHero: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-subtle", "--color-v5-gold", "--color-v5-line", "--color-v5-data-rule", "--color-v5-money-label", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-panel", "--v5-type-font-caption"], // C3 row 39
  J3AmountField: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-focus", "--color-v5-accent", "--color-v5-text", "--color-v5-heading", "--color-v5-subtle", "--color-v5-select", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-caption", "--v5-type-mono", "--v5-state-disabled-opacity", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C3 row 40
  J3QuickActions: ["--color-v5-text", "--color-v5-canvas", "--color-v5-line", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-type-font-panel", "--v5-type-mono"], // C3 row 41
  J3AllocationSplit: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-money-label", "--color-v5-subtle", "--color-v5-data-rule", "--color-v5-track", "--color-v5-bright", "--color-v5-select", "--color-v5-hover", "--color-v5-focus", "--color-v5-money-in", "--color-v5-gold", "--color-v5-violet", "--color-v5-accent", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-control-height", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C3 row 18
  J3CashFlow: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-subtle", "--color-v5-select", "--color-v5-hover", "--color-v5-focus", "--color-v5-hairline", "--color-v5-money-in", "--color-v5-money-out", "--color-v5-data-rule", "--color-v5-money-label", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-control-height", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-20", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-motion-motion-fast", "--v5-motion-motion-regular", "--v5-motion-motion-ease"], // C3 row 18
  J3Budget: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-heading", "--color-v5-subtle", "--color-v5-track", "--color-v5-data-rule", "--color-v5-money-label", "--color-v5-money-in", "--color-v5-gold", "--color-v5-accent", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-16", "--v5-size-space-20", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-motion-motion-slow", "--v5-motion-motion-ease"], // C3 row 18
  J3PnLCalendar: ["--color-v5-canvas", "--color-v5-control", "--color-v5-text", "--color-v5-heading", "--color-v5-subtle", "--color-v5-rose", "--color-v5-focus", "--color-v5-line", "--color-v5-hairline", "--color-v5-data-rule", "--color-v5-money-label", "--color-v5-money-in", "--color-v5-money-out", "--color-v5-track", "--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--v5-size-control-height", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-20", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption"], // C3 row 18
  // C5 components (C5 coordinator).
  J3PlatformMark: ["--v5-size-space-16", "--v5-type-mono", "--color-v5-1688-brand", "--color-v5-aliwangwang", "--color-v5-wechat", "--color-v5-whatsapp", "--color-v5-taobao", "--color-v5-active", "--color-v5-facebook", "--color-v5-instagram", "--color-v5-xiaohongshu", "--color-v5-pinduoduo", "--color-v5-jd", "--color-v5-telegram"], // C5 row 1
  J3BarcodeLabel: ["--color-v5-print-surface", "--color-v5-line", "--color-v5-rose", "--color-v5-danger", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-font-caption", "--v5-type-font-panel", "--v5-type-leading-reading", "--v5-type-mono"], // C5 row 11
  J3DocumentGallery: ["--color-v5-raised", "--color-v5-line", "--color-v5-text", "--color-v5-data-rule", "--color-v5-subtle", "--v5-size-hair", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-type-font-caption"], // C5 row 3
  J3DocumentCard: ["--color-v5-focus", "--color-v5-select", "--color-v5-raised", "--color-v5-data-rule", "--color-v5-subtle", "--color-v5-canvas", "--color-v5-heading", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-caption", "--font-weight-bold", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C5 row 4
  J3FileBrowser: ["--color-v5-line", "--color-v5-canvas", "--color-v5-text", "--color-v5-muted", "--color-v5-hover", "--color-v5-heading", "--color-v5-focus", "--color-v5-control", "--color-v5-active", "--color-v5-subtle", "--color-v5-bright", "--color-v5-explorer-selected", "--color-v5-explorer-selected-border", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-type-mono", "--v5-type-font-caption", "--v5-type-font-panel", "--v5-state-disabled-opacity"], // C5 row 2
  J3DocumentViewer: ["--color-v5-bright", "--color-v5-document-page", "--color-v5-data-rule", "--color-v5-heading", "--color-v5-line", "--color-v5-raised", "--color-v5-rose", "--color-v5-select", "--color-v5-strip", "--color-v5-subtle", "--color-v5-text", "--font-weight-bold", "--v5-size-hair", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-size-space-20", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-caption"], // C5 row 5
  J3ImageViewer: ["--color-v5-accent", "--color-v5-canvas", "--color-v5-data-rule", "--color-v5-focus", "--color-v5-heading", "--color-v5-hover", "--color-v5-raised", "--color-v5-rose", "--color-v5-select", "--color-v5-subtle", "--color-v5-text", "--font-weight-bold", "--v5-motion-motion-fast", "--v5-motion-motion-regular", "--v5-size-hair", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-caption", "--v5-type-font-ui"], // C5 row 6
  J3Lightbox: ["--color-v5-canvas", "--color-v5-focus", "--color-v5-heading", "--color-v5-hover", "--color-v5-line", "--color-v5-muted", "--color-v5-rose", "--color-v5-subtle", "--font-weight-bold", "--v5-motion-motion-regular", "--v5-size-hair", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-24", "--v5-size-space-8", "--v5-type-font-caption"], // C5 row 7
  J3RemoteFrame: ["--v5-size-hair", "--color-v5-line", "--color-v5-canvas", "--color-v5-text", "--v5-type-mono", "--v5-type-font-panel", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-space-4", "--color-v5-heading", "--font-weight-bold", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-muted", "--v5-size-space-10", "--color-v5-device-bezel", "--v5-size-space-6", "--color-v5-active", "--v5-motion-progress-slide", "--color-v5-track", "--v5-type-font-caption", "--v5-size-space-16", "--color-v5-remote-scrim", "--v5-motion-motion-fast", "--color-v5-rose"], // C5 row 10
  J3SheetViewer: ["--color-v5-active", "--color-v5-canvas", "--color-v5-data-rule", "--color-v5-focus", "--color-v5-hairline", "--color-v5-header-separator", "--color-v5-heading", "--color-v5-raised", "--color-v5-rose", "--color-v5-select", "--color-v5-strip", "--color-v5-structure", "--color-v5-subtle", "--color-v5-text", "--color-v5-zebra", "--font-weight-bold", "--hair", "--v5-size-hair", "--v5-size-space-10", "--v5-size-space-12", "--v5-size-space-16", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-type-font-caption", "--v5-type-font-ui", "--v5-type-mono"], // C5 row 8
  J3TextViewer: ["--color-v5-canvas", "--color-v5-data-rule", "--color-v5-focus", "--color-v5-gold", "--color-v5-heading", "--color-v5-raised", "--color-v5-select", "--color-v5-subtle", "--color-v5-text", "--v5-size-gap", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-10", "--v5-size-space-12", "--v5-type-font-caption", "--v5-type-mono", "--font-weight-bold"], // C5 row 9
  // C6 components (C5/C6 coordinator).
  J3Code: ["--color-v5-line", "--color-v5-code-surface", "--color-v5-text", "--color-v5-terminal-text", "--color-v5-strip", "--color-v5-subtle", "--color-v5-title-line", "--color-v5-muted", "--color-v5-selected", "--color-v5-heading", "--color-v5-active", "--color-v5-focus", "--color-v5-hint", "--color-v5-bright", "--color-v5-inline-frame", "--color-v5-structure", "--color-v5-canvas", "--color-v5-hairline", "--color-v5-green", "--color-v5-danger", "--color-v5-syntax-plain", "--color-v5-syntax-keyword", "--color-v5-syntax-string", "--color-v5-syntax-number", "--color-v5-syntax-function", "--color-v5-syntax-type", "--color-v5-syntax-property", "--color-v5-syntax-tag", "--color-v5-syntax-bracket", "--color-v5-syntax-operator", "--color-v5-syntax-comment", "--v5-type-mono", "--v5-type-font-ui", "--v5-type-font-inline", "--v5-type-font-caption", "--v5-motion-motion-fast", "--v5-motion-copy-hold"], // C6 row 11
  J3DiffView: ["--color-v5-canvas", "--color-v5-track", "--color-v5-text", "--color-v5-muted", "--color-v5-line", "--color-v5-heading", "--color-v5-green", "--color-v5-bright", "--color-v5-diff-add", "--color-v5-diff-remove", "--color-v5-diff-change", "--color-v5-diff-remove-text", "--color-v5-diff-word-add", "--color-v5-diff-word-remove", "--v5-size-hair", "--v5-size-gap", "--v5-type-font-caption", "--v5-type-mono"], // C6 row 14
  J3Terminal: ["--color-v5-canvas", "--color-v5-track", "--color-v5-terminal-text", "--color-v5-text", "--color-v5-muted", "--color-v5-heading", "--color-v5-accent", "--color-v5-active", "--color-v5-bright", "--color-v5-money-in", "--color-v5-money-out", "--color-v5-gold", "--color-v5-danger", "--color-v5-green", "--color-v5-sky", "--color-v5-select", "--color-v5-syntax-property", "--color-v5-syntax-string", "--color-v5-syntax-number", "--v5-size-hair", "--v5-size-gutter", "--v5-size-progress-height", "--v5-motion-progress-slide", "--v5-type-mono"], // C6 row 15
  J3CodeEditor: ["--color-v5-canvas", "--color-v5-edge", "--color-v5-active", "--color-v5-hover", "--color-v5-select", "--color-v5-heading", "--color-v5-bright", "--color-v5-text", "--color-v5-muted", "--color-v5-subtle", "--color-v5-line", "--color-v5-danger", "--color-v5-money-out", "--color-v5-gold", "--color-v5-sky", "--color-v5-disabled-border", "--color-v5-syntax-plain", "--v5-size-hair", "--v5-size-gap", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono", "--v5-state-disabled-opacity"], // C6 row 12
  J3EditorSearch: ["--color-v5-canvas", "--color-v5-tool-frame", "--color-v5-text", "--color-v5-subtle", "--color-v5-heading", "--color-v5-active", "--color-v5-focus", "--color-v5-select", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-money-out", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8", "--v5-type-mono"], // C6 row 13
  J3LogViewer: ["--color-v5-canvas", "--color-v5-line", "--color-v5-text", "--color-v5-terminal-text", "--color-v5-muted", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-sky", "--v5-size-hair", "--v5-size-gap", "--v5-size-gutter", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-mono"], // C6 row 16
  J3JsonViewer: ["--color-v5-canvas", "--color-v5-line", "--color-v5-text", "--color-v5-hover", "--color-v5-focus", "--color-v5-muted", "--color-v5-syntax-property", "--color-v5-syntax-string", "--color-v5-syntax-number", "--color-v5-syntax-bracket", "--color-v5-syntax-operator", "--color-v5-sky", "--v5-size-hair", "--v5-size-gap", "--v5-size-space-16", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono"], // C6 row 17
  J3Diagnostics: ["--color-v5-canvas", "--color-v5-line", "--color-v5-track", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-muted", "--color-v5-subtle", "--color-v5-hover", "--color-v5-focus", "--color-v5-sky", "--color-v5-money-out", "--color-v5-gold", "--color-v5-money-in", "--v5-size-hair", "--v5-size-gap", "--v5-size-control-height", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono"], // C6 row 18
  J3SettingsPanel: [
    "--color-v5-canvas", "--color-v5-line", "--color-v5-data-rule", "--color-v5-title-line", "--color-v5-control", "--color-v5-track",
    "--color-v5-raised", "--color-v5-hover", "--color-v5-heading", "--color-v5-rose", "--color-v5-text", "--color-v5-subtle", "--color-v5-muted",
    "--color-v5-status-ok", "--color-v5-gold", "--color-v5-active", "--color-v5-focus", "--v5-size-hair", "--v5-type-font-h3", "--v5-type-font-panel",
    "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono", "--v5-motion-quick",
  ], // C6 row 19
  J3ExampleFrame: ["--color-v5-line", "--color-v5-canvas", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-focus", "--v5-size-hair", "--v5-size-panel-padding", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12", "--v5-size-link-icon-gap", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-type-leading-reading", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C6 row 7
  J3DocsSearch: ["--v5-size-control-padding", "--v5-size-control-icon-gap"], // C6 row 3
  J3VersionSwitch: ["--v5-size-space-6", "--v5-size-hair", "--color-v5-line", "--color-v5-bright", "--color-v5-structure", "--color-v5-text", "--v5-type-font-caption"], // C6 row 4
  J3PageActions: ["--v5-size-space-8", "--v5-size-control-icon-gap", "--v5-size-hair", "--color-v5-line", "--color-v5-canvas", "--color-v5-text", "--v5-type-mono", "--v5-type-font-ui", "--v5-type-font-caption", "--font-weight-regular", "--v5-motion-motion-fast", "--v5-motion-motion-ease", "--color-v5-heading", "--color-v5-green", "--color-v5-active", "--color-v5-focus"], // C6 row 6
  J3DocsLayout: ["--v5-size-space-16", "--v5-size-space-8", "--v5-size-space-6", "--color-v5-text", "--color-v5-subtle", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-leading-reading"], // C6 row 1
  J3DocsOutline: ["--color-v5-rose", "--color-v5-line", "--color-v5-active", "--color-v5-heading", "--color-v5-focus", "--v5-size-hair", "--v5-size-space-2", "--v5-size-space-10", "--v5-size-space-20", "--v5-type-leading-reading", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-mono", "--v5-type-font-caption", "--v5-type-font-ui", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C6 row 2
  J3Pager: ["--color-v5-line", "--color-v5-text", "--color-v5-subtle", "--color-v5-active", "--color-v5-heading", "--color-v5-focus", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-mono", "--v5-type-font-panel", "--v5-type-font-caption", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C6 row 5
  J3ApiTable: ["--color-v5-text", "--color-v5-canvas", "--color-v5-structure", "--color-v5-inline-tint", "--v5-type-font-ui", "--v5-type-font-caption", "--color-v5-subtle", "--color-v5-header-separator", "--color-v5-zebra", "--color-v5-inline-frame", "--color-v5-bright", "--v5-type-font-reading", "--v5-type-leading-reading", "--color-v5-muted", "--color-v5-rose", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-mono", "--v5-type-font-inline"], // C6 row 8
  J3DosAndDonts: ["--color-v5-line", "--color-v5-green", "--color-v5-danger", "--color-v5-text", "--v5-size-hair", "--v5-size-space-6", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-mono"], // C6 row 9
  J3Callout: ["--color-v5-sky", "--color-v5-green", "--color-v5-gold", "--color-v5-danger", "--color-v5-canvas", "--color-v5-rose", "--v5-size-hair", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-12", "--v5-type-mono", "--v5-type-font-reading", "--v5-type-leading-reading", "--v5-size-space-6"], // C6 row 10
  // C2 components (C2 coordinator), appended.
  J3SkipLink: ["--v5-size-space-4", "--v5-size-space-10", "--v5-size-control-height", "--v5-size-hair", "--v5-size-link-icon-gap", "--color-v5-heading", "--color-v5-primary", "--color-v5-control", "--color-v5-focus", "--color-v5-message-own", "--v5-type-mono", "--v5-motion-quick"], // C2 row 12
  J3Breadcrumbs: ["--v5-size-space-4", "--v5-size-space-8", "--v5-size-hair", "--v5-size-link-icon-gap", "--color-v5-muted", "--color-v5-link", "--color-v5-heading", "--color-v5-focus", "--v5-type-font-caption", "--v5-type-font-ui", "--v5-type-mono", "--v5-size-control-height", "--hair"], // C2 row 14
  J3Panel: ["--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--color-v5-line", "--color-v5-canvas", "--color-v5-focus"], // C2 row 3
  J3Card: ["--v5-size-gap", "--v5-size-panel-padding", "--v5-size-hair", "--color-v5-control", "--color-v5-surface", "--color-v5-hover", "--color-v5-edge", "--color-v5-focus", "--color-v5-line", "--color-v5-text", "--v5-type-font-panel", "--font-weight-regular"], // C2 row 5
  J3SidebarNav: ["--v5-size-hair", "--color-v5-track", "--color-v5-canvas", "--color-v5-text", "--color-v5-rose", "--color-v5-heading", "--color-v5-hover", "--color-v5-subtle", "--color-v5-muted", "--color-v5-active", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-type-font-panel", "--v5-type-font-ui", "--v5-type-font-caption", "--v5-type-mono", "--v5-motion-motion-fast", "--color-v5-latest-count"], // C2 row 11
  J3Prose: ["--color-v5-text", "--color-v5-bright", "--color-v5-heading", "--color-v5-subtle", "--color-v5-link", "--color-v5-primary", "--color-v5-inline-tint", "--color-v5-inline-frame", "--color-v5-focus", "--measure", "--v5-type-font-reading", "--v5-type-leading-reading", "--color-v5-title-line"], // C2 row 7
  J3Pagination: ["--radius-none", "--color-v5-text", "--font-weight-regular", "--v5-type-font-panel", "--v5-type-mono", "--v5-size-hair", "--color-v5-edge", "--color-v5-canvas", "--v5-size-control-icon-gap", "--v5-size-space-8", "--v5-state-disabled-opacity", "--color-v5-structure", "--color-v5-select", "--color-v5-heading", "--font-weight-bold", "--color-v5-hover", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-focus"], // C2 row 15
  J3Toolbar: ["--v5-size-hair", "--color-v5-tool-frame", "--radius-none", "--color-v5-canvas", "--color-v5-text", "--font-weight-regular", "--v5-type-font-panel", "--v5-type-mono", "--color-v5-structure", "--v5-size-space-4", "--v5-size-space-8", "--color-v5-muted", "--color-v5-select", "--color-v5-heading", "--font-weight-bold", "--v5-state-disabled-opacity", "--color-v5-hover", "--v5-motion-motion-regular", "--color-v5-selected", "--color-v5-bright", "--color-v5-on-hover", "--color-v5-on-press", "--color-v5-focus", "--v5-type-font-caption"], // C2 row 16
  J3HoverCard: ["--color-v5-canvas", "--color-v5-text", "--color-v5-heading", "--color-v5-active", "--color-v5-control", "--color-v5-backdrop", "--color-v5-bright", "--color-v5-link", "--color-v5-focus", "--v5-size-hair", "--v5-size-gap", "--v5-size-space-4", "--v5-size-space-8", "--v5-size-space-10", "--v5-type-mono", "--v5-type-font-caption", "--v5-motion-motion-regular", "--v5-motion-motion-fast", "--v5-motion-motion-ease"], // C2 row 21
  J3ShortcutsDialog: ["--v5-size-space-2", "--v5-size-space-4", "--v5-size-space-8", "--v5-type-leading-ui"], // C2 row 24
  // C4 components (C4 coordinator).
  J3MessageList: ["--color-v5-text", "--v5-type-mono", "--v5-type-font-reading", "--v5-size-gutter", "--color-v5-track", "--color-v5-line", "--color-v5-hairline", "--color-v5-rose", "--color-v5-typing-pill", "--color-v5-bright", "--v5-motion-progress-slide", "--color-v5-canvas", "--color-v5-latest-count", "--color-v5-heading", "--color-v5-focus"], // C4 row 2
  J3MessageBubble: ["--color-v5-raised", "--color-v5-line", "--color-v5-message-own", "--color-v5-frame-hover", "--color-v5-danger", "--color-v5-track", "--color-v5-canvas", "--color-v5-media-scrim", "--color-v5-backdrop", "--color-v5-green", "--color-v5-focus", "--v5-type-font-sans", "--v5-type-mono", "--v5-size-bubble", "--v5-size-joined"], // C4 row 3
  J3ChatRow: ["--color-v5-text", "--color-v5-heading", "--color-v5-rose", "--color-v5-muted", "--color-v5-bright", "--color-v5-accent", "--color-v5-green", "--color-v5-control", "--color-v5-hover", "--color-v5-selected", "--color-v5-track", "--color-v5-line", "--color-v5-typing-pill", "--color-v5-focus", "--v5-state-disabled-opacity", "--v5-type-mono", "--v5-type-font-sans", "--v5-type-font-reading", "--v5-type-font-caption", "--v5-motion-progress-slide"], // C4 row 1
  J3Composer: ["--color-v5-text", "--color-v5-heading", "--color-v5-rose", "--color-v5-muted", "--color-v5-green", "--color-v5-violet", "--color-v5-gold", "--color-v5-track", "--color-v5-line", "--color-v5-active", "--color-v5-ghost-hover", "--v5-state-disabled-opacity", "--v5-type-mono", "--v5-type-font-lead", "--v5-type-font-caption", "--v5-motion-regular"], // C4 row 4
};

function assertTokens(name, tokens) {
  for (const token of requiredTokens[name]) assert.ok(tokens.includes(token), `${name} needs ${token}`);
}

test("every inventory entry rejects missing required tokens", async () => {
  assert.deepEqual(Object.keys(requiredTokens), names);
  const { components } = await readJson("exports/ui/components.json");
  for (const name of names) {
    const { tokens } = components.find(item => item.name === name);
    assertTokens(name, tokens);
    for (const missing of requiredTokens[name]) {
      assert.throws(() => assertTokens(name, tokens.filter(token => token !== missing)),
        { message: `${name} needs ${missing}` });
    }
  }
});

const pathOf = (name) => `exports/ui/components/${name.toLowerCase()}.md`;
const title = `${pkg.name} ${pkg.version}`;

test("J3NumberField documents where End and Increase stop on grids with an unrepresentable last step", async () => {
  const { component } = await readJson("exports/ui/contracts/j3numberfield.json");
  assert.match(component.keyboard, /exact last step, End and Increase reach the highest step it can represent/);
  assert.doesNotMatch(component.keyboard, /#326/);
});

test("generated UI headers use @j3w1/ui package version and never emit 4.0.0 (A49.3)", async () => {
  const catalogue = await readJson("exports/ui/components.json");
  assert.equal(catalogue.version, pkg.version);
  for (const file of ["exports/ui/api.md", "exports/ui/focus.md", "exports/llms-full.txt"]) {
    const header = (await readText(file)).split("\n").slice(0, 6).join("\n");
    assert.ok(!header.includes("4.0.0"), `${file} header must not contain 4.0.0:\n${header}`);
    assert.ok(header.includes(`Theme ${pkg.version}`), `${file} header must include Theme ${pkg.version}`);
  }
  for (const name of names) {
    const id = name.toLowerCase();
    for (const file of [`exports/ui/components/${id}.md`, `exports/ui/briefs/${id}.md`]) {
      const header = (await readText(file)).split("\n").slice(0, 4).join("\n");
      assert.ok(!header.includes("4.0.0"), `${file} header must not contain 4.0.0:\n${header}`);
      assert.ok(header.includes(`Theme ${pkg.version}`), `${file} header must include Theme ${pkg.version}`);
    }
    const contract = await readJson(`exports/ui/contracts/${id}.json`);
    assert.equal(contract.version, pkg.version, `exports/ui/contracts/${id}.json version must match ${pkg.version}`);
  }
});

test("J3FileInput documents what a form reset does and how to restore default files (A239)", async () => {
  const { component } = await readJson("exports/ui/contracts/j3fileinput.json");
  assert.match(component.accessibility, /A form reset empties the list\. To restore default files, set them after update:modelValue reports the empty list\./);
  assert.doesNotMatch(component.accessibility, /#315/);
});

test("the toggle contract asks the caller to announce the busy action outside the button", async () => {
  const { component } = await readJson("exports/ui/contracts/j3togglebutton.json");
  assert.match(component.accessibility, /announce.*action.*polite.*status.*outside.*button/i);
});

test("the toggle contract says the bold width follows child-owned slot text", async () => {
  const { component } = await readJson("exports/ui/contracts/j3togglebutton.json");
  assert.match(component.accessibility, /slotted child changes its own text, the reserved bold width follows it/);
  assert.doesNotMatch(component.accessibility, /#306/);
});

test("catalogue and Markdown twins share the public API, examples and usage notes", async () => {
  const catalogue = await readJson("exports/ui/components.json");
  assert.equal(catalogue.version, pkg.version, "components.json top-level version must match @j3w1/ui package version (A49.3)");
  const { components } = catalogue;
  assert.deepEqual(components.map((item) => item.name), listed);
  assert.deepEqual(components.map((item) => item.name).sort(), [...names].sort());
  const api = await readText("exports/ui/api.md");
  const pageText = await loadPageText();
  const shippedIds = new Set(components.map((item) => item.id));
  const twinCtx = { pageText, shippedIds, siteUrl: manifest.site.url };
  for (const item of components) {
    const url = `${manifest.site.url}components/${item.name.toLowerCase()}/`;
    assert.equal(item.docsUrl, url);
    assert.equal(item.markdownUrl, url.slice(0, -1) + ".md");
    assert.equal(item.import, ["J3ExampleFrame", "J3DocsSearch", "J3VersionSwitch", "J3PageActions", "J3DocsLayout", "J3DocsOutline", "J3Pager", "J3ApiTable", "J3DosAndDonts", "J3Callout"].includes(item.name) ? `${pkg.name}/docs` : pkg.name);
    assertTokens(item.name, item.tokens);
    assert.ok(item.tokens.every((token) => !token.startsWith("--_")));
    assert.ok(item.keyboard && item.accessibility && item.purpose && item.usage && item.onPhones && item.states.length > 0);
    const example = await readText(`packages/ui/examples/${item.name}.vue`);
    const section = api.split(`## ${item.name}\n`)[1].split("\n## ")[0].trim();
    const { usageLines, statesLines, relatedLines, changeLines } = renderComponentTwinText(item, twinCtx);
    assert.equal(await readText(pathOf(item.name)), [
      `# ${title} — ${item.name}`, "", `Theme ${pkg.version} · ${item.group}`, "",
      `[Documentation](${url})`, "", item.purpose, "", "## Example", "", "```vue", example.trimEnd(), "```", "",
      ...usageLines, ...statesLines,
      "## Keyboard", "", item.keyboard, "", "## Accessibility", "", item.accessibility, "",
      ...focusSection(item.name),
      "## API", "", section, "", "## Tokens", "", ...item.tokens.map((token) => `- \`${token}\``), "",
      ...relatedLines, ...changeLines,
    ].join("\n"));
  }
});

// Every focus-table component's twin states its focus rings, one line per part of the table; others state none.
const focusSection = (name) => {
  const parts = focusRings[name];
  if (!parts) return [];
  if (!parts.length) return ["## Focus ring", "", "It adds no focusable element of its own, so it draws no focus ring.", ""];
  return ["## Focus ring", "", parts.map(({ part, ring }) => `- ${part}: ${ring === null ? "no ring, as a programmatic focus target"
    : typeof ring === "string" ? `${ring}'s ring`
    : "frame" in ring ? "no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer"
    : "border" in ring ? ring.border
    : `1 px solid v5 ${ring.ink === "heading" ? "heading" : "focus red"}, ${Math.abs(ring.offset)} px ${ring.offset < 0 ? "inside" : "outside"} its edge`}.`).join("\n"), ""];
};

test("the focus table covers every shipped component in it and only them", async () => {
  const c0 = ["J3Cluster", "J3Grid", "J3Icon", "J3Kbd", "J3Match", "J3Popover", "J3Provider", "J3ScrollArea", "J3Stack", "J3Status", "J3Thumbnail", "J3Tooltip", "J3VirtualList"];
  const c1 = [
    // C1 components (C1 coordinator).
    "J3Button",
    "J3Field", "J3Fieldset",
    "J3Checkbox", "J3Switch",
    "J3TextField", "J3Textarea",
    "J3NumberField", "J3SearchField",
    "J3Wizard",
    "J3RadioGroup", "J3Segmented",
    "J3FileInput",
    "J3CopyButton",
    "J3ToggleButton", "J3ButtonGroup",
    "J3Select",
    "J3TimePicker",
    "J3Range", "J3RangeSlider",
    "J3Multiselect",
    "J3TagInput", "J3InlineEdit",
    "J3DatePicker", "J3DateRangePicker", "J3MonthPicker",
    "J3FollowUpPicker",
    "J3ColorField",
    "J3SplitButton",
    "J3IconButton", "J3Link",
  ];
  const c2 = [
    // C2 components (C2 coordinator).
    "J3Text", "J3RelativeTime",
    "J3Splitter",
    "J3Page", "J3PageHeader",
    "J3CommandPalette",
    "J3Tabs",
    "J3AppBar",
    "J3WorkspaceSwitcher",
    "J3SkipLink", "J3Breadcrumbs",
    "J3SidebarNav",
    "J3Disclosure", "J3Tree",
    "J3Menu",
    "J3Panel", "J3Card",
    "J3Dialog", "J3Drawer", "J3ConfirmDialog",
    "J3Prose",
    "J3Pagination", "J3Toolbar",
    "J3HoverCard",
    "J3ShortcutsDialog",
  ];
  const c3 = [
    // C3 components (C3 coordinator).
    "J3Badge", "J3Chip", "J3Avatar",
    "J3Skeleton", "J3LoadingIndicator", "J3Progress", "J3RouteProgress",
    "J3Money", "J3CurrencyCoin",
    "J3EmptyState", "J3ErrorState", "J3WaitState",
    "J3Stat", "J3StatList", "J3DescriptionList",
    "J3Timeline", "J3Board",
    "J3Alert", "J3Banner", "J3Toast",
    "J3Chart",
    "J3List", "J3ListRow", "J3ActivityRow",
    "J3Sparkline",
    "J3StackBar", "J3Gauge", "J3Latency",
    "J3Heatmap", "J3Funnel", "J3Gantt", "J3MilestoneTrack", "J3UptimeBar",
    "J3Table", "J3DataTable", "J3FilterBar",
    "J3Graph", "J3NodeChip",
    "J3FxRate", "J3FxConverter", "J3AssetRow", "J3Watchlist", "J3TimeRange", "J3PriceChart",
    "J3Ledger", "J3Reconcile",
    "J3BalanceHero", "J3AmountField", "J3QuickActions",
    "J3AllocationSplit", "J3CashFlow", "J3Budget", "J3PnLCalendar",
  ];
  const c4 = [
    // C4 components (C4 coordinator).
    "J3MessageList", "J3MessageBubble",
    "J3ChatRow", "J3Composer",
  ];
  const c5 = [
    // C5 components (C5 coordinator).
    "J3PlatformMark",
    "J3BarcodeLabel",
    "J3DocumentGallery",
    "J3DocumentCard",
    "J3FileBrowser",
    "J3DocumentViewer",
    "J3ImageViewer",
    "J3Lightbox",
    "J3RemoteFrame",
    "J3SheetViewer",
    "J3TextViewer",
  ];
  const c6 = [
    // C6 components (C5/C6 coordinator).
    "J3Code", "J3DiffView", "J3Terminal",
    "J3CodeEditor", "J3EditorSearch",
    "J3LogViewer", "J3JsonViewer", "J3Diagnostics",
    "J3SettingsPanel",
    "J3ExampleFrame",
    "J3DocsSearch", "J3VersionSwitch", "J3PageActions",
    "J3DocsLayout", "J3DocsOutline", "J3Pager", "J3ApiTable", "J3DosAndDonts", "J3Callout",
  ];
  const listed = [...c0, ...c1, ...c2, ...c3, ...c4, ...c5, ...c6].sort();
  assert.deepEqual(Object.keys(focusRings).sort(), listed);
  const table = await readText("exports/ui/focus.md");
  for (const name of listed) assert.match(table, new RegExp(`^\\| ${name} \\|`, "m"));
  assert.match(table, /\| J3ScrollArea \| .* \| 1 px solid v5 focus red, 3 px inside its edge \|/);
  assert.match(table, /\| J3Thumbnail \| .* \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  // C1 components (C1 coordinator).
  assert.match(table, /\| J3Button \| The button \(secondary, tertiary and danger\) \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3Button \| A primary button, whose frame clears while the ring shows \| 1 px solid v5 focus red, 1 px outside its edge \|/);
  assert.match(table, /\| J3CopyButton \| The copy button, icon-only or labelled \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3ToggleButton \| .* \| 1 px solid v5 focus red, 1 px outside its edge \|/);
  assert.match(table, /\| J3ButtonGroup \| .* \| 1 px solid v5 focus red, 3 px inside its edge \|/);
  assert.match(table, /\| J3Select \| .* \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3Range \| .* \| 1 px solid v5 focus red, 1 px outside its edge \|/);
  assert.match(table, /\| J3RangeSlider \| .*lower handle.* \| 1 px solid v5 focus red, 1 px outside its edge \|/);
  assert.match(table, /\| J3RangeSlider \| .*upper handle.* \| 1 px solid v5 focus red, 1 px outside its edge \|/);
  assert.match(table, /\| J3Multiselect \| .* \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3TagInput \| .* \| 1 px solid v5 focus red, 0 px outside its edge \|/);
  assert.match(table, /\| J3InlineEdit \| .* \| J3Button's ring \|/);
  // C2 components (C2 coordinator).
  assert.match(table, /\| J3SkipLink \| The link, shown while it has focus \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3Breadcrumbs \| Each level's link, or the parent link or button on a coarse pointer \| 1 px solid v5 focus red, 2 px outside its edge \|/);
  assert.match(table, /\| J3ColorField \| The open-picker button \| 1 px solid v5 focus red, 1 px inside its edge \|/);
  assert.match(table, /\| J3ColorField \| .*swatch.* \| 1 px solid v5 focus red, 3 px inside its edge \|/);
  assert.match(table, /\| J3SplitButton \| The main action button \(focus red on the outline variant\) \| 1 px solid v5 heading, 1 px inside its edge \|/);
  assert.match(table, /\| J3SplitButton \| The menu trigger button \(focus red on the outline variant\) \| 1 px solid v5 heading, 1 px inside its edge \|/);
  assert.match(table, /\| J3IconButton \| The button, a J3Button with no label \| J3Button's ring \|/);
  assert.match(table, /\| J3Link \| The link \(a disabled link has no destination and takes no focus\) \| 1 px solid v5 focus red, 2 px outside its edge \|/);
});

test("J3Graph encodes zoom as a non-callable readonly exposed property in its contract and docs (a4.8)", async () => {
  const { component } = await readJson("exports/ui/contracts/j3graph.json");
  assert.deepEqual(component.methods.zoom, {
    parameters: ["readonly property (not callable)"],
    returns: "number",
    description: "Current zoom ratio. 1 means 100%.",
  });
  const twin = await readText("exports/ui/components/j3graph.md");
  assert.match(twin, /\| Exposed property \| Access \| Type \|/);
  assert.match(twin, /\| `zoom` \| `readonly property \(not callable\)` \| `number` \|/);
  const methodTable = twin.split("| Method | Parameters | Returns |")[1].split("\n\n")[0];
  assert.ok(!methodTable.includes("| `zoom` |"), "zoom must not appear in the callable Method table");
});

test("llms links use the release tag and full text preserves exact twins in navigation order", async () => {
  const index = await readText("exports/llms.txt");
  const raw = manifest.sourceRevision.rawBase.replace("{rev}", `v${manifest.version}`);
  assert.deepEqual(index.split("\n").filter((line) => line.startsWith("- [J3")),
    listed.map((name) => `- [${name}](${raw}${pathOf(name)})`));
  const twins = await Promise.all(listed.map((name) => readText(pathOf(name))));
  assert.equal(await readText("exports/llms-full.txt"), twins.join("\n"));
});
