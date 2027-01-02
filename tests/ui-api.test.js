import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { repoRoot } from "../scripts/lib/fs.mjs";

test("UI API tables and catalogue regenerate together and report drift without writing", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "theme-ui-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const file of ["CHANGELOG.md", "schemas/ui-contract.mjs", "scripts/lib/ui-rules.mjs", "scripts/lib/ui-page-text.mjs", "scripts/lib/contrast.mjs", "scripts/lib/color.mjs", "exports/tokens.resolved.json", "scripts/lib/anchors.mjs", "scripts/lib/fs.mjs", "scripts/lib/ui-metadata.mjs", "packages/ui/src/metadata", "packages/ui/src/primitives/number.ts", "packages/ui/src/styles", "packages/ui/examples"]) {
    await cp(join(repoRoot, file), join(root, file), { recursive: true });
  }
  // The page text names the files each port ships.
  for (const { name: port } of (await readdir(join(repoRoot, "ports"), { withFileTypes: true })).filter((entry) => entry.isDirectory())) {
    await cp(join(repoRoot, "ports", port, "port.json"), join(root, "ports", port, "port.json"));
  }
  await symlink(join(repoRoot, "node_modules"), join(root, "node_modules"), "junction");
  const pkg = { name: "@j3w1/ui", version: "5.1.0-test.1" };
  await writeFile(join(root, "packages/ui/package.json"), JSON.stringify({ ...pkg, type: "module" }));
  const { uiMetadataGenerator } = await import(pathToFileURL(join(root, "scripts/lib/ui-metadata.mjs")));
  const manifest = JSON.parse(await readFile(join(repoRoot, "theme.json"), "utf8"));
  manifest.version = "1.0.0";
  const run = (check) => uiMetadataGenerator.run({ manifest, check });
  const api = "exports/ui/api.md";
  const json = "exports/ui/components.json";
  const orphan = "exports/ui/old.md";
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
    "J3DatePicker", "J3MonthPicker",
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
    "J3Dialog", "J3Drawer", "J3DockPanel", "J3NavRail", "J3ConfirmDialog",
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
    "J3Graph", "J3AgentGraph", "J3NodeChip",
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
  const twinPaths = names.map((name) => `exports/ui/components/${name.toLowerCase()}.md`);
  const briefPaths = names.map((name) => `exports/ui/briefs/${name.toLowerCase()}.md`);
  const contractPaths = names.map((name) => `exports/ui/contracts/${name.toLowerCase()}.json`);
  const strays = ["exports/ui/briefs/old.md", "exports/ui/contracts/old.json"];
  for (const path of strays) {
    await mkdir(join(root, path, ".."), { recursive: true });
    await writeFile(join(root, path), "retired");
  }
  assert.deepEqual((await run(true)).orphans, strays);
  assert.deepEqual((await run(true)).changed.sort(),
    [api, json, "exports/ui/pages.json", ...twinPaths, "exports/llms.txt", "exports/llms-full.txt", "exports/ui/focus.md", ...briefPaths, ...contractPaths].sort());
  await run(false);
  for (const path of strays) await assert.rejects(readFile(join(root, path)), { code: "ENOENT" });
  for (const path of [...briefPaths, ...contractPaths]) assert.ok((await readFile(join(root, path))).length);
  const read = (file) => readFile(join(root, file), "utf8");
  const tables = await read(api);
  assert.ok(tables.startsWith(`# ${pkg.name} ${pkg.version} `));
  assert.deepEqual(JSON.parse(await read(json)).package, pkg);
  assert.ok(tables.includes(`Theme ${pkg.version}`));
  assert.ok(tables.includes('| `variant` | `"primary" \\| "secondary" \\| "tertiary" \\| "danger"` | No | `"secondary"` |'));
  assert.ok(tables.includes('| `disabled` | `boolean` | No | `false` |'));
  assert.ok(tables.includes('| `click` | `event: MouseEvent` |'));
  assert.ok(tables.includes('| `default` | — |'));
  assert.ok(tables.split("## J3Provider")[1].includes('| `dev` | `boolean` | No | Inherited (fallback `false`) |'));
  assert.deepEqual((await run(true)).changed, []);

  await writeFile(join(root, api), "stale");
  await writeFile(join(root, orphan), "extra");
  const drift = await run(true);
  assert.deepEqual(drift.changed, [api]);
  assert.deepEqual(drift.orphans, [orphan]);
  assert.equal(await read(api), "stale");
  assert.equal(await read(orphan), "extra");
  await run(false);
  assert.equal(await read(api), tables);
  const docs = [...twinPaths, "exports/llms.txt", "exports/llms-full.txt"];
  for (const path of docs) await writeFile(join(root, path), "stale");
  assert.deepEqual((await run(true)).changed.sort(), docs.sort());
  await run(false);
  const nav = "packages/ui/src/metadata/navigation.json";
  const rows = JSON.parse(await read(nav));
  for (const invalid of [rows.slice(1), [...rows, { id: "j3missing", group: "Other", route: "/components/j3missing/" }], [...rows, rows[0]]]) {
    await writeFile(join(root, nav), JSON.stringify(invalid));
    await assert.rejects(run(false), /navigation/i);
  }
  await writeFile(join(root, nav), JSON.stringify(rows));
  assert.deepEqual((await run(true)).orphans, []);
});
