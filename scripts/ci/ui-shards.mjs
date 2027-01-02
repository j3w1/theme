#!/usr/bin/env node
// Duration-balanced Playwright sharding for packages/ui/tests/browser/*.spec.mjs.
// Greedy LPT bin-packing keeps every shard near equal runtime; unlisted new
// specs receive DEFAULT_SPEC_WEIGHT so nothing can ever be dropped.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RESPONSIVE_NARROW_SPECS } from "../../packages/ui/playwright.config.mjs";

export const UI_BROWSER_DIR = "packages/ui/tests/browser";
export const DEFAULT_SPEC_WEIGHT = 15;
const RESPONSIVE_SET = new Set(RESPONSIVE_NARROW_SPECS);

// Measured summed test-seconds (desktop + narrow) from hosted CI run 53272348988.
export const SPEC_WEIGHTS = {
  "amount-paste.spec.mjs": 4,
  "app-bar.spec.mjs": 142,
  "balance-hero.spec.mjs": 16,
  "barcode.spec.mjs": 11,
  "board.spec.mjs": 4,
  "busy-switch.spec.mjs": 14,
  "button.spec.mjs": 42,
  "charts.spec.mjs": 43,
  "chat-messages.spec.mjs": 71,
  "chat-row.spec.mjs": 18,
  "checkbox.spec.mjs": 18,
  "choices.spec.mjs": 42,
  "cjk.spec.mjs": 17,
  "code-editor.spec.mjs": 11,
  "code.spec.mjs": 19,
  "color-field.spec.mjs": 13,
  "command-palette.spec.mjs": 18,
  "component-fixes.spec.mjs": 12,
  "composables.spec.mjs": 8,
  "confirm-dialog.spec.mjs": 20,
  "copy-button.spec.mjs": 29,
  "date-picker-range.spec.mjs": 13,
  "date-picker.spec.mjs": 13,
  "dialog-drawer.spec.mjs": 43,
  "diff-terminal.spec.mjs": 10,
  "disclosure-tree.spec.mjs": 9,
  "display.spec.mjs": 11,
  "docs-chrome.spec.mjs": 2,
  "docs-kit.spec.mjs": 6,
  "docs-nav.spec.mjs": 10,
  "document-gallery.spec.mjs": 4,
  "document-viewer.spec.mjs": 25,
  "example-frame.spec.mjs": 4,
  "field.spec.mjs": 10,
  "file-browser.spec.mjs": 10,
  "file-input.spec.mjs": 45,
  "filled-ring.spec.mjs": 9,
  "finance-planning.spec.mjs": 6,
  "flame-graph.spec.mjs": 15,
  "focus.spec.mjs": 123,
  "follow-up-picker.spec.mjs": 9,
  "graph.spec.mjs": 21,
  "held-focus.spec.mjs": 5,
  "hovercard.spec.mjs": 52,
  "icon-button.spec.mjs": 12,
  "image-viewer.spec.mjs": 23,
  "inline-edit.spec.mjs": 6,
  "kit-scroll-bars.spec.mjs": 20,
  "labels.spec.mjs": 15,
  "layout.spec.mjs": 8,
  "ledger-reconcile.spec.mjs": 16,
  "link-download.spec.mjs": 2,
  "link.spec.mjs": 12,
  "list.spec.mjs": 7,
  "lists.spec.mjs": 22,
  "markets.spec.mjs": 36,
  "marks.spec.mjs": 4,
  "menu.spec.mjs": 14,
  "messages.spec.mjs": 12,
  "money.spec.mjs": 59,
  "month-picker.spec.mjs": 10,
  "multi-select.spec.mjs": 24,
  "multiselect-golden.spec.mjs": 3,
  "multiselect.spec.mjs": 27,
  "number-field.spec.mjs": 22,
  "operations-charts.spec.mjs": 18,
  "overlay-frame.spec.mjs": 1,
  "page.spec.mjs": 19,
  "pagination-toolbar.spec.mjs": 9,
  "popover.spec.mjs": 121,
  "progress.spec.mjs": 10,
  "prose.spec.mjs": 46,
  "provider-icon.spec.mjs": 4,
  "radio-group.spec.mjs": 8,
  "range-slider.spec.mjs": 3,
  "range.spec.mjs": 3,
  "remote-frame.spec.mjs": 11,
  "runtime-tools.spec.mjs": 11,
  "scroll-area.spec.mjs": 41,
  "scroll-directive.spec.mjs": 23,
  "scroll-memory-gaps.spec.mjs": 18,
  "scroll-memory-late.spec.mjs": 35,
  "scroll-memory-limit.spec.mjs": 12,
  "scroll-memory-refresh.spec.mjs": 22,
  "scroll-memory-short.spec.mjs": 14,
  "scroll-memory.spec.mjs": 26,
  "search-field.spec.mjs": 9,
  "segmented.spec.mjs": 35,
  "select.spec.mjs": 11,
  "settings-panel.spec.mjs": 15,
  "sheet-filter.spec.mjs": 17,
  "sheet-viewer.spec.mjs": 28,
  "shortcuts-dialog.spec.mjs": 7,
  "sidebar-nav.spec.mjs": 92,
  "skip-breadcrumbs.spec.mjs": 34,
  "small-text.spec.mjs": 73,
  "sparkline.spec.mjs": 17,
  "split-button.spec.mjs": 52,
  "splitter.spec.mjs": 12,
  "states.spec.mjs": 15,
  "stats.spec.mjs": 12,
  "status-charts.spec.mjs": 11,
  "surface.spec.mjs": 22,
  "switch.spec.mjs": 16,
  "tables.spec.mjs": 80,
  "tabs.spec.mjs": 10,
  "tag-input.spec.mjs": 12,
  "text-field.spec.mjs": 23,
  "text-viewer.spec.mjs": 18,
  "text.spec.mjs": 16,
  "thumbnail.spec.mjs": 12,
  "time-picker.spec.mjs": 14,
  "timeline.spec.mjs": 3,
  "toggle-button.spec.mjs": 32,
  "tooltip.spec.mjs": 21,
  "ui.spec.mjs": 2,
  "viewer-dialog.spec.mjs": 18,
  "virtual-list.spec.mjs": 16,
  "visual.spec.mjs": 2,
  "wizard.spec.mjs": 6,
  "workspace-switcher.spec.mjs": 13,
};

export function effectiveWeight(spec, narrowMode = process.env.PW_NARROW) {
  const base = SPEC_WEIGHTS[spec] ?? DEFAULT_SPEC_WEIGHT;
  if (narrowMode === "responsive" && !RESPONSIVE_SET.has(spec)) {
    return Math.max(1, Math.round(base * 0.58));
  }
  return base;
}

export function uiShardSpecs(part, files = readdirSync(UI_BROWSER_DIR), narrowMode = process.env.PW_NARROW) {
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(part ?? "");
  if (!match) throw new Error(`Invalid UI browser shard: ${part}`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (index > total) throw new Error(`Invalid UI browser shard: ${part}`);

  const specs = files.filter((file) => file.endsWith(".spec.mjs"));
  const ordered = [...specs].sort((a, b) => {
    const diff = effectiveWeight(b, narrowMode) - effectiveWeight(a, narrowMode);
    return diff !== 0 ? diff : a.localeCompare(b);
  });

  const buckets = Array.from({ length: total }, () => []);
  const loads = Array.from({ length: total }, () => 0);
  for (const spec of ordered) {
    let best = 0;
    for (let i = 1; i < total; i += 1) {
      if (loads[i] < loads[best]) best = i;
    }
    buckets[best].push(spec);
    loads[best] += effectiveWeight(spec, narrowMode);
  }

  const chosen = buckets[index - 1].sort();
  if (!chosen.length) throw new Error(`Empty UI browser shard: ${part}`);
  return chosen.map((file) => `tests/browser/${file}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const part = process.argv[2];
  const specs = uiShardSpecs(part);
  console.log(`ui-browser shard ${part} (${specs.length} specs):\n${specs.join("\n")}`);
  const res = spawnSync(
    "pnpm",
    ["--filter", "@j3w1/ui", "exec", "playwright", "test", "--config", "playwright.config.mjs", ...specs],
    { stdio: "inherit" },
  );
  if (res.error) throw res.error;
  process.exit(res.status ?? 1);
}
