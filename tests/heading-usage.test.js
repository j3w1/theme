import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import postcss from "postcss";
import { readText } from "../scripts/lib/fs.mjs";

const NON_TEXT_PROPS = new Set([
  "outline",
  "outline-color",
  "border",
  "border-color",
  "border-top-color",
  "stroke",
  "caret-color",
  "background",
  "background-color",
  "box-shadow",
]);

const HEADING_VALUE = /var\(\s*--(color-v5-heading|heading|color-v5-icon)\b/;

// Interactive, selected, current, active, focus, and text-selection states
// allowed by rule 2 & 3 of #1051. Evaluated per :is()/:where() alternative so
// :is(:hover, .idle) or [aria-current="false"] cannot bypass review.
const INTERACTIVE_TOKEN =
  /:hover|:active|:focus(?:-visible|-within)?|\[aria-selected="true"\]|\[aria-current(?:="(?:page|step|location|date|time|true)")?\]|\[aria-pressed="true"\]|\[aria-checked="true"\]|\[aria-expanded="true"\]|\[data-current="true"\]|::selection|--selected\b|--active\b|--current\b|--hot\b|--hi\b|--focused\b|--copied\b|j3-plot-hot/;

const stripNot = (selector) => {
  let out = selector;
  while (/:not\([^()]*\)/.test(out)) {
    out = out.replace(/:not\([^()]*\)/g, "");
  }
  return out;
};

const splitTopLevelCommas = (input) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts.filter(Boolean);
};

// Expand top-level :is(...) / :where(...) so every branch must independently satisfy INTERACTIVE_TOKEN.
const isStrictlyInteractive = (selector) => {
  const cleaned = stripNot(selector);
  const match = cleaned.match(/:(is|where)\(([^()]*)\)/);
  if (!match) return INTERACTIVE_TOKEN.test(cleaned);
  const branches = splitTopLevelCommas(match[2]);
  if (branches.length === 0) {
    const expanded = cleaned.slice(0, match.index) + cleaned.slice(match.index + match[0].length);
    return isStrictlyInteractive(expanded);
  }
  return branches.every((branch) => {
    const expanded = cleaned.slice(0, match.index) + branch + cleaned.slice(match.index + match[0].length);
    return isStrictlyInteractive(expanded);
  });
};

// Reviewed allowlist of at-rest CSS rules that may reference color.v5.heading or color.v5.icon (#1051).
const ALLOWED_AT_REST = new Map([
  // 1. Page, section, dialog, sheet, viewer and card titles
  ["packages/ui/src/docs/vitepress.css :: .docs-page-head h1", "title: docs page heading"],
  ["packages/ui/src/styles/components/j3allocationsplit.css :: .j3-allocation-split .j3-plot-title", "title: chart title"],
  ["packages/ui/src/styles/components/j3allocationsplit.css :: .j3-allocation-split .j3-allocation-split-head > strong", "title: section header"],
  ["packages/ui/src/styles/components/j3appbar.css :: .j3-app-bar .j3-app-bar-brand", "title: app bar title"],
  ["packages/ui/src/styles/components/j3board.css :: .j3-board .j3-board-title", "title: board column title"],
  ["packages/ui/src/styles/components/j3budget.css :: .j3-budget .j3-budget-title > strong", "title: budget section title"],
  ["packages/ui/src/styles/components/j3cashflow.css :: .j3-cash-flow .j3-plot-title", "title: chart title"],
  ["packages/ui/src/styles/components/j3chart.css :: .j3-plot-top > .j3-plot-title", "title: chart title"],
  ["packages/ui/src/styles/components/j3commandpalette.css :: .j3-command-palette .j3-command-palette-title", "title: dialog title"],
  ["packages/ui/src/styles/components/j3dialog.css :: .j3-dialog .j3-dialog-title", "title: dialog title"],
  ["packages/ui/src/styles/components/j3diffview.css :: .j3-diff-view--split > .j3-diff-side > .j3-diff-side-label", "title: split diff pane heading"],
  ["packages/ui/src/styles/components/j3documentviewer.css :: .j3-doc-viewer-title", "title: viewer title"],
  ["packages/ui/src/styles/components/j3documentviewer.css :: .j3-doc-viewer-sheet-head > strong", "title: sheet title"],
  ["packages/ui/src/styles/components/j3emptystate.css :: .j3-empty-state--card .j3-empty-state-title", "title: empty state title"],
  ["packages/ui/src/styles/components/j3emptystate.css :: .j3-empty-state--inline .j3-empty-state-title", "title: empty state title"],
  ["packages/ui/src/styles/components/j3errorstate.css :: .j3-error-state .j3-error-state-copy > .j3-error-state-title", "title: error state title"],
  ["packages/ui/src/styles/components/j3fieldset.css :: .j3-fieldset > .j3-fieldset-legend", "title: fieldset section legend"],
  ["packages/ui/src/styles/components/j3hovercard.css :: .j3-hovercard .j3-hovercard-title", "title: explicit hovercard title"],
  ["packages/ui/src/styles/components/j3hovercard.css :: .j3-hovercard :is(h1, h2, h3, h4):where(:not(.j3-text))", "title: semantic hovercard heading"],
  ["packages/ui/src/styles/components/j3hovercard.css :: .j3-hovercard-sheet-head strong", "title: hovercard sheet title"],
  ["packages/ui/src/styles/components/j3imageviewer.css :: .j3-image-viewer .j3-image-viewer-title", "title: image viewer title"],
  ["packages/ui/src/styles/components/j3imageviewer.css :: .j3-image-viewer .j3-image-viewer-info-title", "title: image info title"],
  ["packages/ui/src/styles/components/j3lightbox.css :: .j3-lightbox .j3-lightbox-name", "title: lightbox dialog title"],
  ["packages/ui/src/styles/components/j3pageheader.css :: .j3-page-header :is(h1, h2, h3, h4).j3-page-header-title", "title: page header"],
  ["packages/ui/src/styles/components/j3pnlcalendar.css :: .j3-pnl-calendar .j3-pnl-cal-head > strong", "title: calendar section title"],
  ["packages/ui/src/styles/components/j3pnlcalendar.css :: .j3-pnl-calendar .j3-plot-title", "title: chart title"],
  ["packages/ui/src/styles/components/j3pricechart.css :: .j3-price-chart .j3-price-chart-title", "title: chart title"],
  ["packages/ui/src/styles/components/j3prose.css :: .j3-prose", "title: --_j3-prose-heading for h1-h6"],
  ["packages/ui/src/styles/components/j3reconcile.css :: .j3-reconcile .j3-reconcile-title", "title: reconcile section title"],
  ["packages/ui/src/styles/components/j3remoteframe.css :: .j3-remote-frame-label", "title: remote frame header title"],
  ["packages/ui/src/styles/components/j3remoteframe.css :: .j3-remote-frame-heading", "title: remote frame overlay title"],
  ["packages/ui/src/styles/components/j3settingspanel.css :: .j3-settings-panel-title", "title: settings panel title"],
  ["packages/ui/src/styles/components/j3sheetviewer.css :: .j3-sheet-viewer-title", "title: sheet viewer title"],
  ["packages/ui/src/styles/components/j3stat.css :: .j3-stat:not(.j3-stat--has-status) > strong.j3-stat-value--heading", "kpi headline figure: explicit tone='heading' on J3Stat (#1160)"],
  ["packages/ui/src/styles/components/j3statlist.css :: .j3-stat-list > .j3-stat-list-head .j3-stat-list-heading", "title: stat list section heading"],
  ["packages/ui/src/styles/components/j3text.css :: .j3-text--normal:is(h1, h2, h3, h4)", "title: heading elements"],
  ["packages/ui/src/styles/components/j3textviewer.css :: .j3-text-viewer-title", "title: text viewer title"],
  ["packages/ui/src/styles/components/j3waitstate.css :: .j3-wait-state .j3-wait-state-title", "title: wait state title"],

  // 2. Current, selected, active, search matches and terminal ANSI/selection
  ["packages/ui/src/styles/components/j3breadcrumbs.css :: .j3-breadcrumbs .j3-breadcrumbs-current", "current: current breadcrumb"],
  ["packages/ui/src/styles/components/j3chatrow.css :: .j3-chat-row mark.j3-match", "match: search match highlight"],
  ["packages/ui/src/styles/components/j3commandpalette.css :: .j3-command-palette .j3-command-palette-mark", "match: search match highlight"],
  ["packages/ui/src/styles/components/j3filebrowser.css :: .j3-ex-head > [aria-sort=\"ascending\"] > .j3-ex-sort", "active: sorted column header"],
  ["packages/ui/src/styles/components/j3filebrowser.css :: .j3-ex-head > [aria-sort=\"descending\"] > .j3-ex-sort", "active: sorted column header"],
  ["packages/ui/src/styles/components/j3match.css :: .j3-match-text mark.j3-match", "match: search match highlight"],
  ["packages/ui/src/styles/components/j3terminal.css :: .j3-terminal .j3-terminal-t-hi", "ansi: explicit bright-white ANSI highlight"],
  ["packages/ui/src/styles/components/j3terminal.css :: .j3-terminal .j3-terminal-t-select", "selected: terminal text selection"],
  ["packages/ui/src/styles/components/j3status.css :: .j3-status--review", "status: Review status uses heading white (D-109)"],
  ["packages/ui/src/styles/components/j3waitstate.css :: .j3-wait-state--review", "status: Review status uses heading white (D-109)"],
  ["packages/ui/src/styles/components/j3flamegraph.css :: .j3-flame-graph .j3-flame-graph-bar[data-tone=\"review\"]", "status: Review status tone uses heading white (D-109)"],
  ["packages/ui/src/styles/components/j3tree.css :: .j3-tree .j3-tree-mark", "match: search match highlight"],

  // 3. Transient tooltips, hover readouts, copy feedback and focus-only skip link
  ["packages/ui/src/styles/components/j3cashflow.css :: .j3-cash-flow .j3-cash-flow-inspect", "tooltip: hover inspect readout"],
  ["packages/ui/src/styles/components/j3chart.css :: .j3-plot-tip", "tooltip: chart hover tooltip"],
  ["packages/ui/src/styles/components/j3code.css :: .j3-code--copy-result", "transient: copy result toast"],
  ["packages/ui/src/styles/components/j3pnlcalendar.css :: .j3-pnl-calendar .j3-plot-tip", "tooltip: calendar hover tooltip"],
  ["packages/ui/src/styles/components/j3pricechart.css :: .j3-price-chart .j3-price-chart-tip", "tooltip: price chart hover tooltip"],
  ["packages/ui/src/styles/components/j3skiplink.css :: .j3-skip-link", "focus-only: visually hidden until focused"],
  ["packages/ui/src/styles/components/j3tooltip.css :: .j3-tooltip > .j3-tooltip-tip", "tooltip: hover/focus tooltip"],

  // 4. Filled surfaces where no rose role reaches 4.5:1 contrast (and device/media overlays)
  ["packages/ui/src/styles/components/j3button.css :: .j3-button--primary > .j3-button-arc", "fill: busy arc on primary red fill"],
  ["packages/ui/src/styles/components/j3chatrow.css :: .j3-chat-row .j3-chat-row-count", "fill: unread count on control red fill"],
  ["packages/ui/src/styles/components/j3confirmdialog.css :: .j3-dialog.j3-confirm-dialog .j3-dialog-footer", "fill: danger confirm button on danger red fill"],
  ["packages/ui/src/styles/components/j3currencycoin.css :: .j3-currency-coin > .j3-currency-coin-mark--chf", "identity: CHF near-white currency coin mark (D-108)"],
  ["packages/ui/src/styles/components/j3currencycoin.css :: .j3-currency-coin > .j3-currency-coin-mark--usd", "identity: USD near-white currency coin mark (D-108)"],
  ["packages/ui/src/styles/components/j3diffview.css :: .j3-diff-view .j3-diff-word", "fill: word-diff highlight on green/red fill"],
  ["packages/ui/src/styles/components/j3heatmap.css :: .j3-heatmap .j3-heatmap-calendar .j3-heatmap-cell[data-contrast=\"high\"]", "fill: high-intensity positive heatmap cell (>38% money-in on black, where even bright rose falls below 4.5:1)"],
  ["packages/ui/src/styles/components/j3messagebubble.css :: .j3-message-bubble .j3-message-bubble-media-more", "fill: +N count on photo scrim (D-072)"],
  ["packages/ui/src/styles/components/j3messagelist.css :: .j3-message-list .j3-message-list-latest-count", "fill: latest count badge on red fill (D-071)"],
  ["packages/ui/src/styles/components/j3pnlcalendar.css :: .j3-pnl-calendar .j3-heat-calendar .j3-heat-cell[data-contrast=\"high\"]", "fill: high-intensity positive PnL calendar cell (>38% money-in on black, where even bright rose falls below 4.5:1)"],
  ["packages/ui/src/styles/components/j3remoteframe.css :: .j3-remote-frame-status", "fill: phone status bar over remote screen image"],
  ["packages/ui/src/styles/components/j3sidebarnav.css :: .j3-sidebar-nav > .j3-sidebar-nav-item > .j3-sidebar-nav-count", "fill: unread count badge on red fill"],
  ["packages/ui/src/styles/components/j3splitbutton.css :: .j3-split-button[data-variant=\"primary\"] :is(.j3-split-button-main, .j3-split-button-trigger):not(:disabled)", "fill: primary filled split button on control red fill"],
  ["packages/ui/src/styles/components/j3splitbutton.css :: .j3-split-button[data-variant=\"primary\"] .j3-split-button-trigger:not(:disabled) :is(.j3-split-button-chevron-wrap, .j3-split-button-chevron)", "fill: primary filled split button chevron on control red fill"],
]);

// Reviewed allowlist of dynamic Vue/TS references to --color-v5-heading.
const ALLOWED_DYNAMIC_FILES = new Map([
  ["packages/ui/src/components/J3Chart.vue", 1], // hot point fill
  ["packages/ui/src/components/J3Graph.vue", 5], // hot edge/label/marker + animated comet dot
]);

const EXACT_RULE = [
  "Rose is the default text colour. Near-white is a signal, not a text colour. All text and icons MUST use a rose role unless listed here.",
  "`color.v5.heading` (#f4eeee) is allowed only for:",
  "",
  "1. page, section and dialog titles",
  "2. the current, selected or active item",
  "3. an item while it is hovered or pressed",
  "4. text on a filled surface where no rose role reaches 4.5:1 contrast",
  "",
  "It MUST NOT be used for body text, labels, links, inactive navigation or tabs, parent folders in a path, table cells, metadata, or icons at rest. If unsure, use `color.v5.text`.",
  "Check before finishing: look at the screen with nothing hovered. Every near-white element must be a title, a current or selected item, or a contrast exception. Change everything else to rose.",
].join("\n");

const SHORT_RULE =
  "Rose (`color.v5.text`) is the default text colour. Near-white (`color.v5.heading`, `#f4eeee`) is a signal only: page/section/dialog titles, current/selected/active items, hovered/pressed items, or contrast exceptions on filled surfaces. Never use it for body text, labels, links, inactive nav/tabs, parent path folders, table cells, metadata or icons at rest.";

test("color.v5.heading and color.v5.icon are refused at rest outside the reviewed allowlist (#1051)", async () => {
  const componentFiles = readdirSync("packages/ui/src/styles/components")
    .filter((file) => file.endsWith(".css"))
    .sort()
    .map((file) => join("packages/ui/src/styles/components", file));
  const files = [
    "packages/ui/src/styles/base.css",
    "packages/ui/src/docs/vitepress.css",
    ...componentFiles,
  ];

  const unexpected = [];

  for (const file of files) {
    const css = await readText(file);
    const root = postcss.parse(css, { from: file });
    root.walkRules((rule) => {
      const setsHeading = rule.nodes.some(
        (node) =>
          node.type === "decl" &&
          !NON_TEXT_PROPS.has(node.prop) &&
          HEADING_VALUE.test(node.value),
      );
      if (!setsHeading) return;
      for (const rawSelector of rule.selectors) {
        const selector = rawSelector.replace(/\s+/g, " ").trim();
        if (isStrictlyInteractive(selector)) continue;
        const key = `${file} :: ${selector}`;
        if (!ALLOWED_AT_REST.has(key)) unexpected.push(key);
      }
    });
  }

  assert.deepEqual(
    unexpected,
    [],
    `Unexpected at-rest color.v5.heading/icon usage outside the reviewed allowlist:\n${unexpected.join("\n")}`,
  );
  // Stale ALLOWED_AT_REST entries no longer fail when CSS removes a resting heading colour (D-107).
});

test("dynamic Vue/TS sources do not emit unreviewed color.v5.heading (#1051)", async () => {
  const dirs = ["packages/ui/src/components", "packages/ui/src/primitives"];
  const observed = new Map();
  for (const dir of dirs) {
    for (const entry of readdirSync(dir).sort()) {
      if (!entry.endsWith(".vue") && !entry.endsWith(".ts")) continue;
      const file = join(dir, entry);
      const text = await readText(file);
      const matches = text.match(/var\(\s*--(color-v5-heading|heading|color-v5-icon)\b/g);
      if (matches?.length) observed.set(file, matches.length);
    }
  }
  assert.deepEqual(
    Object.fromEntries(observed),
    Object.fromEntries(ALLOWED_DYNAMIC_FILES),
    "Dynamic Vue/TS references to --color-v5-heading/--color-v5-icon must match the reviewed allowlist",
  );
});

test("J3FileBrowser breadcrumb parents rest in rose; only current, hover and press use heading", async () => {
  const css = await readText("packages/ui/src/styles/components/j3filebrowser.css");
  const root = postcss.parse(css, { from: "j3filebrowser.css" });
  const colorOf = new Map();
  root.walkRules((rule) => {
    const colorDecl = rule.nodes.find((n) => n.type === "decl" && n.prop === "color");
    if (!colorDecl) return;
    for (const rawSel of rule.selectors) {
      colorOf.set(rawSel.replace(/\s+/g, " ").trim(), colorDecl.value.trim());
    }
  });
  assert.equal(colorOf.get(".j3-ex-crumb-btn"), "var(--color-v5-text)");
  assert.equal(colorOf.get('.j3-ex-crumb-btn[aria-current="location"]'), "var(--color-v5-heading)");
  assert.equal(colorOf.get(".j3-ex-crumb-btn:hover"), "var(--color-v5-heading)");
  assert.equal(colorOf.get(".j3-ex-crumb-btn:active"), "var(--color-v5-heading)");
});

test("near-white rule appears word for word in consume guide and skill, complete short form in llms.txt, and no stale v5 heading input prose", async () => {
  for (const file of ["agents/consume.md", "skills/j3w1-ui/SKILL.md", "packages/ui/skills/j3w1-ui/SKILL.md"]) {
    const text = await readText(file);
    assert.ok(text.includes(EXACT_RULE), `${file} must contain the exact #1051 near-white rule`);
  }
  const llms = await readText("exports/llms.txt");
  assert.ok(llms.includes(SHORT_RULE), "exports/llms.txt must contain the complete #1051 short rule");

  const fullText = await readText("exports/llms-full.txt");
  assert.doesNotMatch(
    fullText,
    /(the value in v5 heading|text in v5 heading|the query in v5 heading|tabular-nums v5 heading readout|stage totals in v5 heading|bold v5 heading initials|bright v5 heading|heading icon\.|v5 icon glyph|v5 icon dots|keeps the v5 icon colour|the same ink as bright|both keeping v5 heading ink)/,
    "Generated component prose must not contradict the #1051 near-white rule",
  );
});

test("calendar cells use three contrast bands (rose <=32%, bright rose 33-38%, heading >38% where no rose role reaches 4.5:1)", async () => {
  const specs = [
    {
      cssFile: "packages/ui/src/styles/components/j3heatmap.css",
      vueFile: "packages/ui/src/components/J3Heatmap.vue",
      baseSel: ".j3-heatmap .j3-heatmap-calendar .j3-heatmap-cell",
      levelRe: /level > 38 \? "high" : level > 32 \? "bright" : undefined/,
    },
    {
      cssFile: "packages/ui/src/styles/components/j3pnlcalendar.css",
      vueFile: "packages/ui/src/components/J3PnLCalendar.vue",
      baseSel: ".j3-pnl-calendar .j3-heat-calendar .j3-heat-cell",
      levelRe: /paint\.level > 38 \? "high" : paint\.level > 32 \? "bright" : undefined/,
    },
  ];

  for (const { cssFile, vueFile, baseSel, levelRe } of specs) {
    const css = await readText(cssFile);
    const root = postcss.parse(css, { from: cssFile });
    const colorOf = new Map();
    root.walkRules((rule) => {
      const colorDecl = rule.nodes.find((n) => n.type === "decl" && n.prop === "color");
      if (!colorDecl) return;
      for (const rawSel of rule.selectors) {
        colorOf.set(rawSel.replace(/\s+/g, " ").trim(), colorDecl.value.trim());
      }
    });
    assert.equal(colorOf.get(baseSel), "var(--color-v5-text)", `${cssFile} base cell must use v5.text`);
    assert.equal(colorOf.get(`${baseSel}[data-contrast="bright"]`), "var(--color-v5-bright)", `${cssFile} intermediate fill must use v5.bright`);
    assert.equal(colorOf.get(`${baseSel}[data-contrast="high"]`), "var(--color-v5-heading)", `${cssFile} >38% fill must use v5.heading`);

    const vue = await readText(vueFile);
    assert.match(vue, levelRe, `${vueFile} must classify >38% as high and 33-38% as bright`);
  }
});
