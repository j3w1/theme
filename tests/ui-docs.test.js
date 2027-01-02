import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import { listFiles, readJson, readText } from "../scripts/lib/fs.mjs";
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
// Their order is navigation.json's (A297).
const nameOf = new Map(names.map((name) => [name.toLowerCase(), name]));
const listed = (await readJson("packages/ui/src/metadata/navigation.json")).map(({ id }) => nameOf.get(id) ?? id);
// Derived token invariants replace the hand-maintained requiredTokens map (D-107).
function assertValidTokens(name, tokens, declaredVars, requiredCssThemeVars) {
  for (const token of tokens) {
    assert.ok(
      declaredVars.has(token) || token.startsWith("--j3-"),
      `${name} lists undeclared token ${token}`,
    );
  }
  for (const used of requiredCssThemeVars) {
    assert.ok(tokens.includes(used), `${name} CSS uses theme token ${used} missing from listed tokens`);
  }
}

test("every inventory entry lists only declared tokens and includes every theme token used in its CSS (D-107)", async () => {
  const resolved = (await readJson("exports/tokens.resolved.json")).profiles.default.tokens;
  const themeVars = new Set(Object.keys(resolved).map((key) => `--${key.replaceAll(".", "-")}`));
  const declaredVars = new Set(themeVars);
  const styleFiles = ["exports/tokens.css", ...(await listFiles("packages/ui/src/styles")).filter((f) => f.endsWith(".css"))];
  const cssTexts = [];
  for (const file of styleFiles) {
    const cssText = await readText(file);
    if (file.startsWith("packages/ui/src/styles/")) cssTexts.push(cssText);
    for (const m of cssText.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) declaredVars.add(m[1]);
  }
  for (const file of (await listFiles("packages/ui/src/components")).filter((f) => f.endsWith(".vue"))) {
    const vueText = await readText(file);
    for (const m of vueText.matchAll(/["'](--[a-zA-Z0-9_-]+)["']\s*:/g)) declaredVars.add(m[1]);
  }
  const parsedRoots = cssTexts.map((cssText) => postcss.parse(cssText));
  const { components } = await readJson("exports/ui/components.json");
  assert.deepEqual(components.map((c) => c.name).sort(), [...names].sort());
  for (const name of names) {
    const { tokens } = components.find((item) => item.name === name);
    const selector = new RegExp(`\\.j3-${name.slice(2).replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}(?=--|[^\\w-]|$)`);
    const usedThemeVars = new Set();
    for (const root of parsedRoots) {
      root.walkRules((rule) => {
        if (!selector.test(rule.selector)) return;
        rule.walkDecls(({ value }) => {
          for (const m of value.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
            if (themeVars.has(m[1])) usedThemeVars.add(m[1]);
          }
        });
      });
    }
    assertValidTokens(name, tokens, declaredVars, usedThemeVars);
  }
  // Negative proofs: undeclared tokens and omitted CSS theme tokens are rejected.
  assert.throws(
    () => assertValidTokens("J3Button", ["--color-v5-does-not-exist"], declaredVars, new Set()),
    /undeclared token --color-v5-does-not-exist/,
  );
  assert.throws(
    () => assertValidTokens("J3Button", [], declaredVars, new Set(["--color-v5-primary"])),
    /missing from listed tokens/,
  );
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
    "J3DatePicker", "J3MonthPicker",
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
    "J3Dialog", "J3Drawer", "J3DockPanel", "J3NavRail", "J3ConfirmDialog",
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
    "J3Graph", "J3AgentGraph", "J3NodeChip",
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
