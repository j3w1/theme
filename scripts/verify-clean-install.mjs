#!/usr/bin/env node
/* Clean-install proof for @j3w1/ui:
   1. Inspects the packed tarball (no workspace:* specifiers, zero runtime deps,
      optional shiki peer, Shiki absent from core, clean index.d.ts without CSS
      side-effect import, styles.css within its gzip limit
      (A51), tokens.css density contract).
   2. Creates a fresh Vite + Vue 3.5 + TypeScript app in os.tmpdir() outside
      the workspace and installs the packed tarball.
   3. Runs vue-tsc --noEmit with skipLibCheck: false (including GlobalComponents
      usage), vite build, and executes the consumer app's real client mount with
      built CSS loaded in a headless Chromium browser, asserting mounted DOM,
      computed token/density styles, and a real user interaction.
   4. Verifies optional @j3w1/ui/code fallback when Shiki is not installed. */

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";
import postcss from "postcss";
import { execPnpmAsync, pnpmLaunch } from "./tooling/npm.mjs";
import { focusRings } from "../packages/ui/src/metadata/focus.ts";
import { STYLES_GZIP_LIMIT_BYTES, assertSizeLimit } from "./lib/package-modules.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE_SIZE_REPORT_FILE = path.join(repoRoot, ".cache/packages/core-size-last.json");
// Last recorded whole-entry dist/index.js gzip size on v5 (5f8ea23e), used as fallback on clean CI checkouts.
export const BASELINE_CORE_GZIP_BYTES = 33119;
const STYLES_SIZE_REPORT_FILE = path.join(repoRoot, ".cache/packages/styles-size-last.json");
// Last recorded whole-file dist/styles.css gzip size on v5 (6f1c82a0), used as fallback on clean CI checkouts.
export const BASELINE_STYLES_GZIP_BYTES = 19633;
// Star-16 target for dist/styles.css (report flag only, never a gate: A51).
export const STYLES_STAR16_TARGET_BYTES = 60 * 1024;
// What a single named import of each component in the focus table costs a consumer: the component re-exported alone from
// @j3w1/ui, built by Vite as a library with Vue external, fully minified (whitespace removed) with no comments, so
// the size does not depend on where the tarball sits, then gzip level 9. Each budget is the size
// measured from the first production pack plus 10 %, rounded up to the next KiB (#181). A budget catches
// accidental growth; any later raise needs its reason in the pull request.
export const COMPONENT_GZIP_BUDGET_BYTES = {
  // C0 components.
  J3Cluster: 3 * 1024, // measured 2042 B
  J3Grid: 3 * 1024, // measured 2233 B
  J3Icon: 7 * 1024, // measured 5915 B
  J3Kbd: 3 * 1024, // measured 1992 B
  J3Match: 3 * 1024, // measured 2556 B
  J3Popover: 20 * 1024, // 19553 B in run 51775951619 with the scroll memory that waits for late content (#1028), 18707 B without; next KiB only, not +10 %. Before, 19 KiB: measured 18397 B on v5 (theme5/batch-29, 90a2e856), 35 B under 18 KiB, and 18488 B with the docs' open-panel mode (#798, A357; hosted job 159429434599 on 446adf57); next KiB only, not +10 %: its default trigger is a J3Button, whose icon prop brings J3Icon's path data and whose row look adds the row observers; in a real app J3Icon's data is shared with J3Icon itself
  J3Provider: 3 * 1024, // measured 2261 B
  J3ScrollArea: 9 * 1024, // measured 7960 B
  J3Stack: 3 * 1024, // measured 2051 B
  J3Status: 3 * 1024, // measured 2720 B
  J3Thumbnail: 3 * 1024, // measured 2403 B
  J3Tooltip: 4 * 1024, // measured 3486 B
  J3VirtualList: 14 * 1024, // measured 13791 B hosted CI 53115583906 (composes J3Checkbox, J3SelectionBar and useMultiSelect for #1133; next KiB only, not +10 %; before: 9140 B)
  // C1 components (C1 coordinator).
  J3Button: 9 * 1024, // measured 7647 B, the row look included
  J3Field: 3 * 1024, // measured 2531 B
  J3Fieldset: 3 * 1024, // measured 2069 B
  J3Checkbox: 4 * 1024, // measured 2942 to 2983 B across hosts (+10 % = 3282 B, next KiB)
  J3Switch: 3 * 1024, // measured 2519 to 2563 B across hosts (+10 % = 2820 B)
  J3TextField: 8 * 1024, // measured 7365 B
  J3Textarea: 9 * 1024, // measured 8186 B
  J3NumberField: 10 * 1024, // measured 8749 B
  J3SearchField: 9 * 1024, // measured 7648 B
  J3Wizard: 10 * 1024, // measured 8720 B including J3Button, +10 % to the next KiB
  J3RadioGroup: 4 * 1024, // measured 3556 B
  J3Segmented: 12 * 1024, // 11304 B in run 51775951619 with the scroll memory that waits for late content (#1028), 10475 B without; next KiB only, not +10 %. Before, 11 KiB: measured 9908 B (J3ScrollArea, the coarse-pointer rail, included)
  J3FileInput: 14 * 1024, // measured 12275 B
  J3CopyButton: 17 * 1024, // 16642 B in run 51775951619 with the scroll memory that waits for late content (#1028), 15787 B without; next KiB only, not +10 %. Before, 16 KiB: measured 14810 B including J3Button, J3Icon and the optional value’s J3ScrollArea
  J3ToggleButton: 9 * 1024, // measured 8067 B
  J3ButtonGroup: 7 * 1024, // measured 5748 B with the kit scrollbar (#734) (+10 % = 6323 B, next KiB)
  J3Select: 26 * 1024, // measured 23880 B in hosted clean-install-proof (run 51534281613; #583 keeps scroll places per page entry; +10 % = 26268.0 B, next KiB); before, 23 KiB: measured 21030 B including J3Popover and its scroll area
  J3TimePicker: 24 * 1024, // measured 21443 B in hosted clean-install-proof (+10 % = 23588 B, next KiB; composes J3Popover and J3ScrollArea)
  J3Range: 5 * 1024, // measured 3930 B (+10 % = 4323 B, next KiB)
  J3RangeSlider: 5 * 1024, // measured 4442 B (+10 % = 4887 B, next KiB)
  J3Multiselect: 27 * 1024, // measured 26688 B in hosted CI 53279186836 (+D-109 status/PR icon helpers #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 26 KiB)
  J3TagInput: 21 * 1024, // 21000 B in run 51800246986 with explicit refresh scroll memory (#1034), 20409 B without (run 51799530126); next KiB only, not +10 %. Before, 20 KiB: measured 18186 B (+10 % = 20005 B, next KiB; composes J3Chip, J3Match, J3Icon, J3ScrollArea and usePopup)
  J3InlineEdit: 14 * 1024, // measured 12912 B (+10 % = 14204 B, next KiB; composes J3TextField, J3Button, J3Chip and J3Tooltip)
  J3DatePicker: 37 * 1024, // 37177 B in hosted clean-install-proof (run 53112888142; composes J3TextField, J3Popover, J3Button, J3CalendarGrid, v-j3-scroll, optional J3TimePicker, and single-field range mode, #1131)
  J3MonthPicker: 28 * 1024, // 27170 B in hosted clean-install-proof (run 53075202870; composes J3Popover and J3Button, #1118)
  J3FollowUpPicker: 32 * 1024, // composes J3Popover, J3Button, and J3TimePicker; tightened from hosted clean-install-proof measurement
  J3ColorField: 31 * 1024, // measured 28658 B in hosted clean-install-proof (run 51534281613; #583 keeps scroll places per page entry; +10 % = 31523.8 B, next KiB); before, 28 KiB: measured 25510 B in hosted clean-install-proof (+10 % = 28061 B, next KiB; composes J3TextField, J3Popover, J3Button, J3Range, J3Tooltip and J3Icon)
  J3SplitButton: 27 * 1024, // measured 24934 B in hosted clean-install-proof (run 51534281613; #583 keeps scroll places per page entry; +10 % = 27427.4 B, next KiB); before, 24 KiB: measured 21747 B (+10 % = 23922 B, next KiB; composes J3Button and J3Menu -> J3Popover, J3ScrollArea, J3Icon and J3Kbd; was 10 KiB / 9023 B in part 1 before J3Menu)
  J3IconButton: 8 * 1024, // measured 7228 B in hosted clean-install-proof (CI 51429968689; +10 % = 7951 B, next KiB), a J3Button underneath
  J3Link: 3 * 1024, // measured 1921 B in hosted clean-install-proof (CI 51429968689; +10 % = 2114 B, next KiB)
  // C2 components (C2 coordinator).
  J3Text: 3 * 1024, // measured 2556 B
  J3RelativeTime: 6 * 1024, // measured 4838 B
  J3SkipLink: 3 * 1024, // measured 2563 B in hosted clean-install-proof (PR CI 50730312294 on 1d0089c1; +10 % = 2819.3 B, next KiB)
  J3Breadcrumbs: 28 * 1024, // 27771 B in run 51927894864 with explicit refresh scroll memory (#1034) on main (#1048), 27059 B without (run 51799530126); next KiB only, not +10 %. Before, 27 KiB: measured 24985 B in hosted clean-install-proof (CI 51510944177 on 68fc7522; +10 % = 27483.5 B, next KiB; the collapsed levels open in J3Menu, which is most of it)
  J3SidebarNav: 19 * 1024, // 18451 B in run 51775951619 with the scroll memory that waits for late content (#1028), 17652 B without; next KiB only, not +10 %. Before, 18 KiB: measured 16406 B in hosted clean-install-proof (run 51661476162), 22 B over 16 KiB (+10 % = 18047 B, next KiB); J3Icon, v-j3-scroll, scroll memory and route-link included
  J3NavRail: 14 * 1024, // composes J3Icon and route-link; sized for initial clean-install-proof measurement (#1143)
  J3Prose: 29 * 1024, // 29209 B in run 51800246986 with explicit refresh scroll memory (#1034), 28645 B without (run 51799530126); next KiB only, not +10 %. Before, 28 KiB: measured 25850 B in hosted clean-install-proof (single import, gzip 9; 5bed366d baseline, job 156853932417; #207, +10 % = 28435 B, next KiB; composes J3Code -> J3Button, J3Icon, J3CopyButton, J3ScrollArea and J3Checkbox; +804 B A24.2 J3Checkbox in 485dc577, +100 B v5 shared primitives in 3e65cc32, +942 B a16.1 inline-copy support in d855ca14)
  J3Splitter: 3 * 1024, // measured 2471 B after v5's tree-shaking (+10 % = 2718 B, next KiB)
  J3Page: 18 * 1024, // 17413 B in run 51800246986 with explicit refresh scroll memory (#1034), 16819 B without (run 51799530126); next KiB only, not +10 %. Before, 17 KiB: 16819 B in run 51775951619 with the scroll memory that waits for late content (#1028), 15972 B without; next KiB only, not +10 %. Before, 16 KiB: measured 14554 B (+10 % = 16010 B, next KiB; includes J3ScrollArea for height and J3PageHeader's J3Badge -> J3Button + J3Icon)
  J3PageHeader: 10 * 1024, // measured 8516 B (+10 % = 9368 B, next KiB; count renders through J3Badge -> J3Button + J3Icon)
  J3CommandPalette: 20 * 1024, // measured 17721 B (+10 % = 19494 B, next KiB; includes J3ScrollArea, J3Button, J3Icon, J3Kbd)
  J3Tabs: 16 * 1024, // measured 14068 B (+10 % = 15475 B, next KiB; composes J3ScrollArea and J3Icon)
  J3AppBar: 23 * 1024, // 23055 B in run 51800246986 with explicit refresh scroll memory (#1034), 22480 B without (run 51799530126); next KiB only, not +10 %. Before, 22 KiB: measured 19931 B (+10 % = 21925 B, next KiB; composes J3Tooltip, J3Popover -> J3ScrollArea + J3Button + J3Icon)
  J3WorkspaceSwitcher: 26 * 1024, // 25918 B in run 51800246986 with explicit refresh scroll memory (#1034), 25326 B without (run 51799530126); next KiB only, not +10 %. Before, 25 KiB: 25326 B in run 51775951619 with the scroll memory that waits for late content (#1028), 24478 B without; next KiB only, not +10 %. Before, 24 KiB: measured 22942 B in hosted clean-install-proof (single import, gzip 9; job 158950582131 on 02d3f77e), J3SearchField of #524 included; the limit stays below +10 %; it is J3Select plus a thin wrapper
  J3Disclosure: 3 * 1024, // measured 2291 B (+10 % = 2521 B, next KiB)
  J3Tree: 10 * 1024, // measured 8616 B (+10 % = 9478 B, next KiB; composes J3Icon and matchRuns)
  J3Menu: 26 * 1024, // measured 24026 B in hosted clean-install-proof (run 51534281613; #583 keeps scroll places per page entry; +10 % = 26428.6 B, next KiB); before, 24 KiB: measured 23373 B in hosted clean-install-proof (batch 13, run 51508086256); +158 B for the v1.38 icon set (#656, run 51496904743) and the modal focus loop (#693) forecast 23567 B, 15 B over 23 KiB; next KiB
  J3Panel: 19 * 1024, // measured 18501 B in hosted CI 53279186836 (+D-109 status/PR icon helpers #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 18 KiB)
  J3Card: 11 * 1024, // measured 9990 B in hosted clean-install-proof (job 156705224896 on fc2da4d4; +10 % = 10989.0 B, next KiB; includes J3PageHeader's J3Badge and J3Skeleton)
  J3Dialog: 20 * 1024, // measured 18466 B in hosted clean-install-proof (single import, gzip 9; exact-head run cited in the PR; +10 % = 20312.6 B, next KiB; composes J3ScrollArea, J3Button/J3Icon and shared modal primitive)
  J3Drawer: 21 * 1024, // measured 18810 B in hosted clean-install-proof (single import, gzip 9; exact-head run cited in the PR; +10 % = 20691 B, next KiB; built on J3Dialog)
  J3DockPanel: 18 * 1024, // composes J3Button, J3Cluster, J3IconButton, J3ScrollArea and J3Text; sized for initial clean-install-proof measurement (#1143)
  J3ConfirmDialog: 21 * 1024, // 20706 B in run 51800246986 with explicit refresh scroll memory (#1034), 20131 B without (run 51799530126); next KiB only, not +10 %. Before, 20 KiB: measured 17846 B in hosted clean-install-proof (job 158989242742 on 850de828; +10 % = 19630.6 B, next KiB; built on J3Dialog, 17444 B in the same job)
  J3Pagination: 10 * 1024, // measured 9138 B in hosted clean-install-proof (job 156890714701, +10 % = 10051.8 B, next KiB)
  J3Toolbar: 11 * 1024, // measured 9555 B in hosted clean-install-proof (job 156890714701, +10 % = 10510.5 B, next KiB)
  J3HoverCard: 20 * 1024, // 19505 B in run 51800246986 with explicit refresh scroll memory (#1034), 18934 B without (run 51799530126); next KiB only, not +10 %. Before, 19 KiB: measured 16748 B locally (+10 % = 18423 B; J3Drawer measures 1175 B more hosted than locally; composes J3ScrollArea and J3Button for sheet close)
  J3ShortcutsDialog: 21 * 1024, // measured 17649 B locally, where J3Drawer measures 17634 B (18810 B hosted), so it takes the same budget; J3Dialog plus J3Kbd rows
  // C3 components (C3 coordinator).
  J3Badge: 10 * 1024, // measured 8758 B, +10 % to the next KiB: removable badge reuses J3Button (and its J3Icon path data)
  J3Chip: 4 * 1024, // measured 3097 B
  J3Avatar: 3 * 1024, // measured 2504 B
  J3Skeleton: 3 * 1024, // measured 2436 B
  J3LoadingIndicator: 3 * 1024, // measured 2305 B
  J3Progress: 11 * 1024, // measured 9703 B, includes J3Status and J3Button for failed item Retry
  J3RouteProgress: 4 * 1024, // measured 3255 B
  J3Money: 6 * 1024, // measured 5330 B
  J3CurrencyCoin: 3 * 1024, // measured 2273 B
  J3EmptyState: 11 * 1024, // measured 10330 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 10 KiB)
  J3ErrorState: 10 * 1024, // re-baselined per A64 (#401): measured 9185 B on v5 (9228 B with C1-03 J3Button change, +10 % = 10151 B, next KiB; composes J3Button and J3Icon, includes onErrorCaptured boundary)
  J3WaitState: 10 * 1024, // measured 8684 B (composes J3Button, J3Icon and J3Status)
  J3Stat: 13 * 1024, // 12662 B in run 53286304700 (PR #1161 + D-109); next KiB only (was 12 * 1024: measured 10343 B)
  J3StatList: 7 * 1024, // measured 6414 B (+10 % = 7056 B, next KiB; composes J3Money and J3Skeleton)
  J3DescriptionList: 3 * 1024, // measured 2392 B (+10 % = 2632 B, next KiB; composes J3Skeleton)
  J3Timeline: 4 * 1024, // measured 3190 B (+10 % = 3510 B, next KiB; composes J3Status)
  J3Board: 22 * 1024, // 21657 B in run 51800246986 with explicit refresh scroll memory (#1034), 21052 B without (run 51799530126); next KiB only, not +10 %. Before, 21 KiB: measured 19037 B hosted CI 156479482026 (+10 % = 20941 B, next KiB; composes J3Button, J3Icon, J3Status and J3ScrollArea)
  J3Alert: 10 * 1024, // measured 8867 B (+10 % = 9754 B, next KiB; composes J3Button and J3Icon)
  J3Banner: 10 * 1024, // measured 8870 B (+10 % = 9757 B, next KiB; composes J3Button and J3Icon)
  J3Toast: 13 * 1024, // measured 11210 B (+10 % = 12332 B, next KiB; composes J3Button, J3Icon, J3LoadingIndicator and J3Progress)
  J3Chart: 38 * 1024, // measured 34541 B with the kit scrollbar (#734) (+10 % = 37996 B, next KiB; composes J3Button, J3Skeleton, J3EmptyState, J3ErrorState, plus normalized plot, overflow guards, legend swatches, badge collision avoidance, rotated/multi-pointer/per-pointer click isolation, RTL LTR direction lock, and wide-glyph axis bounds)
  J3List: 25 * 1024, // measured 24796 B hosted CI 53119289543 (+multiSelect J3Checkbox/J3SelectionBar/useMultiSelect #1133; next KiB only, not +10 %; before: 19443 B / 21 KiB)
  J3ListRow: 17 * 1024, // measured 16615 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 16 KiB)
  J3ActivityRow: 17 * 1024, // measured 16614 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 16 KiB)
  J3Sparkline: 38 * 1024, // measured 35083 B with the kit scrollbar (#734) (+10 % = 38592 B, next KiB; delegates to J3Chart in compact mode with approved v5 colour role filtering and loading/error/empty state delegation)
  J3StackBar: 11 * 1024, // measured 9710 B (+10 % = 10681 B, next KiB; composes J3Button and J3Skeleton)
  J3Gauge: 4 * 1024, // measured 2967 B (+10 % = 3264 B, next KiB)
  J3Latency: 39 * 1024, // measured 35828 B with the kit scrollbar (#734) (+10 % = 39411 B, next KiB; composes J3Gauge and J3Chart compact sparkline)
  J3Heatmap: 29 * 1024, // 28755 B in run 51775951619 with the scroll memory that waits for late content (#1028), 27896 B without; next KiB only, not +10 %. Before, 28 KiB: measured 25890 B (+10 % = 28479 B, next KiB; composes useOperationsPlot -> J3Table, J3Button, J3Skeleton, J3EmptyState, J3ErrorState)
  J3Funnel: 28 * 1024, // measured 25313 B (+10 % = 27845 B, next KiB; composes useOperationsPlot -> J3Table, J3Button, J3Skeleton, J3EmptyState, J3ErrorState)
  J3Gantt: 29 * 1024, // 28826 B in run 51800246986 with explicit refresh scroll memory (#1034), 28252 B without (run 51799530126); next KiB only, not +10 %. Before, 28 KiB: measured 25621 B (+10 % = 28184 B, next KiB; composes useOperationsPlot -> J3Table, J3ScrollArea, J3Button, J3Skeleton, J3EmptyState, J3ErrorState)
  J3MilestoneTrack: 29 * 1024, // 28709 B in run 51927894864 with explicit refresh scroll memory + viewport-shrink clamp (#1034) on main (#1048), 27986 B without (run 51799530126); next KiB only (lead approved), not +10 %. Before, 28 KiB: measured 25352 B (+10 % = 27888 B, next KiB; composes useOperationsPlot -> J3Table, J3Status, J3Button, J3Skeleton, J3EmptyState, J3ErrorState)
  J3UptimeBar: 29 * 1024, // 28771 B in run 51927894864 with explicit refresh scroll memory (#1034) on main (#1048), 28049 B without (run 51799530126); next KiB only, not +10 %. Before, 28 KiB: measured 25404 B (+10 % = 27945 B, next KiB; composes useOperationsPlot -> J3Table, J3Button, J3Skeleton, J3EmptyState, J3ErrorState)
  J3Graph: 29 * 1024, // measured 26766 B in run 51619328655 (+10 % = 29443 B, next KiB; composes J3Button, J3NodeChip, J3Status, rectilinear visibility-grid router, comet animation, pan/zoom/touch, and contrast-enforced region colours)
  J3NodeChip: 13 * 1024, // measured 11235 B (+10 % = 12359 B, next KiB; composes J3Icon, J3Status, J3Tooltip, compact/default densities, and strict identity colour validation)
  J3Handoff: 24 * 1024, // composes J3Button and J3Status with curved relay connectors, non-colour-dependent dropped/flagged items and table fallback; tightened from hosted clean-install-proof measurement
  J3FxRate: 15 * 1024, // measured 13946 B (+10 % = 15341 B, next KiB; composes J3CurrencyCoin, J3Status change pill, mini sparkline, J3Skeleton, and J3ErrorState)
  J3FxConverter: 36 * 1024, // 36242 B in run 51800246986 with explicit refresh scroll memory (#1034), 35660 B without (run 51799530126); next KiB only, not +10 %. Before, 35 KiB: 35660 B in run 51775951619 with the scroll memory that waits for late content (#1028), 34791 B without; next KiB only, not +10 %. Before, 34 KiB: measured 33778 B in hosted clean-install-proof (run 51504764852) with the shared paste reader of #705, 33064 B without it (run 51508086256); 33 KiB = 33792 B left 14 B; next KiB only, not +10 % (composes J3Select, J3Button, J3CurrencyCoin, J3Money, J3Skeleton, and J3ErrorState)
  J3AssetRow: 9 * 1024, // measured 8067 B (+10 % = 8874 B, next KiB; composes J3CurrencyCoin, J3Money, J3Status change pill, mini sparkline, and J3Skeleton)
  J3Watchlist: 27 * 1024, // 27064 B in run 51800246986 with explicit refresh scroll memory (#1034), 26476 B without (run 51799530126); next KiB only, not +10 %. Before, 26 KiB: measured 23930 B (+10 % = 26323 B, next KiB; composes J3Tabs, J3AssetRow, J3Status change pill, J3Skeleton, and J3ErrorState)
  J3TimeRange: 13 * 1024, // 12405 B in run 51800246986 with explicit refresh scroll memory (#1034), 11832 B without (run 51799530126); next KiB only, not +10 %. Before, 12 KiB: measured 10586 B (+10 % = 11645 B, next KiB; delegates to J3Segmented with D-062 chosen hover/press tokens)
  J3PriceChart: 32 * 1024, // 31756 B in run 51800246986 with explicit refresh scroll memory (#1034), 31170 B without (run 51799530126); next KiB only, not +10 %. Before, 31 KiB: 31170 B in run 51775951619 with the scroll memory that waits for late content (#1028), 30330 B without; next KiB only, not +10 %. Before, 30 KiB: measured 27571 B (+10 % = 30329 B, next KiB; composes J3Money, J3Status change pill, J3Button, J3TimeRange, J3Skeleton, and J3ErrorState)
  J3Ledger: 26 * 1024, // 25602 B in run 53286304700 (D-109); next KiB only (was 25 * 1024: 25119 B in run 51800246986)
  J3Reconcile: 18 * 1024, // measured 16023 B (+10 % = 17626 B, next KiB; composes J3Money, J3Status, J3Chip, J3Button, J3Skeleton and J3ErrorState)
  J3BalanceHero: 17 * 1024, // measured 15556 B (+10 % = 17112 B, next KiB; composes J3PageHeader, J3Button, J3Money, J3Skeleton and J3ErrorState)
  J3AmountField: 31 * 1024, // measured 28288 B in hosted clean-install-proof (run 51534281613; #583 keeps scroll places per page entry; +10 % = 31116.8 B, next KiB); before, 28 KiB: measured 27632 B in hosted clean-install-proof (run 51504764852) with the shared paste reader of #705, 27114 B without it (run 51508086256); 27 KiB = 27648 B left 16 B; next KiB only, not +10 % (composes J3Select, J3CurrencyCoin, J3Button, J3Skeleton and J3NumberField groupDraft)
  J3QuickActions: 10 * 1024, // measured 9008 B (+10 % = 9909 B, next KiB; composes J3Button and finIcon)
  J3AllocationSplit: 27 * 1024, // 26721 B in run 51927894864 with explicit refresh scroll memory (#1034) on main (#1048), 25981 B without (run 51799530126); next KiB only, not +10 %. Before, 26 KiB: measured 23304 B (+10 % = 25635 B, next KiB; composes J3Table, J3Button, J3Money, J3Skeleton and J3ErrorState)
  J3CashFlow: 27 * 1024, // 27066 B in run 51800246986 with explicit refresh scroll memory (#1034), 26471 B without (run 51799530126); next KiB only, not +10 %. Before, 26 KiB: measured 23621 B (+10 % = 25984 B, next KiB; composes J3Table, J3ScrollArea, J3Button, J3Money, J3Skeleton and J3ErrorState)
  J3Budget: 9 * 1024, // measured 7793 B (+10 % = 8573 B, next KiB; composes J3Money, J3Status and J3Skeleton)
  J3PnLCalendar: 28 * 1024, // 27870 B in run 51800246986 with explicit refresh scroll memory (#1034), 27288 B without (run 51799530126); next KiB only, not +10 %. Before, 27 KiB: measured 24263 B (+10 % = 26690 B, next KiB; composes J3Table, J3Button, J3Money, J3Skeleton and useDrag)
  // C4 components (C4 coordinator).
  J3MessageBubble: 15 * 1024, // measured 13404 B (+10 % = 14745 B, next KiB): includes J3Button, J3Icon, J3LoadingIndicator, J3Status, J3Tooltip, modal focus trap
  J3MessageList: 35 * 1024, // measured 35275 B hosted CI 53119289543 (+multiSelect J3SelectionBar/useMultiSelect #1133; next KiB only, not +10 %; before: 32877 B / 33 KiB)
  J3Table: 29 * 1024, // measured 28520 B hosted CI 53119289543 (+multiSelect J3Checkbox/J3SelectionBar/useMultiSelect #1133; next KiB only, not +10 %; before: 24742 B / 25 KiB)
  J3DataTable: 48 * 1024, // measured 48454 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 47 KiB / 47899 B #1133)
  J3FilterBar: 20 * 1024, // 19635 B in run 51800246986 with explicit refresh scroll memory (#1034), 19041 B without (run 51799530126); next KiB only, not +10 %. Before, 19 KiB: hosted clean-install-proof (run 50741242414) measured 17639 B (+10 % = 19403 B, next KiB; composes J3SearchField, J3Tabs, J3Button)
  J3ChatRow: 15 * 1024, // measured 13913 B (+10 % = 15305 B, next KiB): composes J3Button, J3Icon, J3Status, J3Tooltip, row-url and useRowActions
  J3Composer: 18 * 1024, // 17504 B in run 51800246986 with explicit refresh scroll memory (#1034), 16918 B without (run 51799530126); next KiB only, not +10 %. Before, 17 KiB: measured 15364 B (+10 % = 16901 B, next KiB): composes J3Button, J3Icon, J3ScrollArea and useTextModel
  // C5 components (C5 coordinator).
  J3PlatformMark: 33 * 1024, // measured 30444 B (+10 % = 33489 B, next KiB): includes the full v1.38 brand artwork register (brand-paths.json + reference outlines + platform stroke paths), A40 app-scoped brand registry, root SVG validator, and J3Icon grid fallback
  J3BarcodeLabel: 11 * 1024, // measured 9724 B (+10 % = 10697 B, next KiB): includes zero-dependency CODE128 auto encoder, pHYs PNG dpi writer, SVG recorder and local logo crop
  J3DocumentCard: 19 * 1024, // measured 16894 B hosted CI 156730322038 (+10 % = 18584 B, next KiB; composes J3Card, J3Checkbox, J3Badge, J3Button, J3Icon, J3Match, J3Money, J3Status, J3Skeleton)
  J3DocumentGallery: 41 * 1024, // measured 41481 B hosted CI 53119289543 (+multiSelect useMultiSelect #1133; next KiB only, not +10 %; before: 39246 B / 39 KiB)
  J3DocumentViewer: 36 * 1024, // measured 33137 B in hosted clean-install-proof (run 51483703339, single import, gzip 9; +10 % = 36450.7 B, next KiB); composes J3ShortcutsDialog, J3Card, J3Button, J3CopyButton, J3SearchField, J3ScrollArea, J3Badge, J3Match, J3EmptyState, J3ErrorState, J3Skeleton and the shared viewer motion
  J3FileBrowser: 44 * 1024, // measured 44200 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 43 KiB / 43781 B #1133)
  J3ImageViewer: 31 * 1024, // 30801 B in run 51927894864 with explicit refresh scroll memory + viewport-shrink clamp (#1034), 30112 B without (run 51799530126); next KiB only, not +10 %. Before, 30 KiB: measured 27770 B hosted on e354f302 (+10 % = 30547 B, next KiB), before J3IconButton (about 176 B more); composes J3Card, J3Button, J3IconButton, J3Icon, J3ScrollArea, J3Skeleton, J3ErrorState, J3EmptyState and J3ShortcutsDialog
  J3Lightbox: 24 * 1024, // 23762 B in run 51775951619 with the scroll memory that waits for late content (#1028), 22917 B without; next KiB only, not +10 %. Before, 23 KiB: measured 21188 B from a local single-import build (gzip 9; +10 % = 23306.8 B, next KiB); 21474 B hosted on e354f302, before J3IconButton (about 176 B more); composes J3Dialog -> J3ScrollArea, J3IconButton -> J3Button and J3Icon
  J3RemoteFrame: 12 * 1024, // measured 10506 B from a local single-import build (gzip 9; +10 % = 11556.6 B, next KiB); composes J3Button, J3Icon, J3LoadingIndicator and J3Status
  J3SheetViewer: 35 * 1024, // measured 35128 B in hosted CI 53279186836 (+D-109 J3Status spinner/merged glyph #1167; next KiB only, lead approved msg_adb1eaabb39c; before: 34 KiB)
  J3TextViewer: 32 * 1024, // 31964 B in run 51800246986 with explicit refresh scroll memory (#1034), 31365 B without (run 51799530126); next KiB only, not +10 %. Before, 31 KiB: measured 28612 B hosted CI 158989406032 (+10 % = 31473.2 B, next KiB); composes J3Card, J3SearchField, J3Match, J3Button, J3CopyButton, J3ScrollArea, J3Icon, J3Skeleton, J3EmptyState, J3ErrorState and J3ShortcutsDialog
  // C6 components (C5/C6 coordinator).
  J3Code: 24 * 1024, // 23633 B in run 51800246986 with explicit refresh scroll memory (#1034), 23084 B without (run 51799530126); next KiB only, not +10 %. Before, 23 KiB: 23084 B in run 51775951619 with the scroll memory that waits for late content (#1028), 22220 B without; next KiB only, not +10 %. Before, 22 KiB: measured 19689 B (+10 % = 21658 B, next KiB; includes J3Button, J3Icon, J3CopyButton and J3ScrollArea)
  J3DiffView: 11 * 1024, // measured 9466 B (+10 % = 10413 B, next KiB; includes J3ScrollArea)
  J3Terminal: 10 * 1024, // measured 8520 B (+10 % = 9372 B, next KiB; includes J3ScrollArea)
  J3CodeEditor: 30 * 1024, // measured 27121 B hosted CI 156642662042 (+10 % = 29833 B, next KiB; includes same-origin regex Worker + ReDoS Pike VM guard, DOM Range Find reveal, J3EditorSearch, J3Button, J3CopyButton, J3TextField, J3Icon and J3ScrollArea; Shiki excluded)
  J3EditorSearch: 13 * 1024, // measured 11298 B hosted CI 156642662042 (+10 % = 12428 B, next KiB; includes J3Button, J3TextField and J3Icon)
  J3LogViewer: 23 * 1024, // measured 22780 B hosted CI 53119289543 (composes J3VirtualList + multiSelect #1133; next KiB only, not +10 %; before: 19637 B / 20 KiB)
  J3JsonViewer: 22 * 1024, // measured 20502 B in hosted clean-install-proof (run 51645338159, single import, gzip 9); 22 KiB approved by the lead in place of the +10 % step, which is 23 KiB; J3ScrollArea keeps the focus when its content starts to fit (#933); composes J3CopyButton -> J3Button + J3Icon + J3ScrollArea
  J3Diagnostics: 3 * 1024, // measured 2366 B local / 2402 B hosted CI 50674392011 (2402 B baseline 50670373425)
  J3SettingsPanel: 52 * 1024, // measured 47591 B from a local single-import build (gzip 9; +10 % = 52350.1 B, next KiB; J3Dialog measures 0.8 % less there than hosted); composes J3Panel, J3ListRow, J3Menu, J3Disclosure, J3EmptyState, J3Select, J3TimePicker and the other field controls
  J3ExampleFrame: 25 * 1024, // 24770 B in run 51800246986 with explicit refresh scroll memory (#1034), 24191 B without (run 51799530126); next KiB only, not +10 %. Before, 24 KiB: 24191 B in run 51775951619 with the scroll memory that waits for late content (#1028), 23345 B without; next KiB only, not +10 %. Before, 23 KiB: measured 21084 B CI from @j3w1/ui/docs (+10 % = 23193 B, next KiB; includes J3Code, J3Button, J3Icon, J3CopyButton and J3ScrollArea)
  J3DocsSearch: 21 * 1024, // 21006 B in run 51800246986 with explicit refresh scroll memory (#1034), 20426 B without (run 51799530126); next KiB only, not +10 %. Before, 20 KiB: measured 18256 B hosted CI 156695998417 from @j3w1/ui/docs (+10 % = 20082 B, next KiB; includes J3CommandPalette, J3Button, J3Kbd, J3Icon and J3ScrollArea)
  J3VersionSwitch: 27 * 1024, // 26630 B in run 51800246986 with explicit refresh scroll memory (#1034), 26005 B without (run 51799530126); next KiB only, not +10 %. Before, 26 KiB: measured 23878 B from @j3w1/ui/docs (+10 % = 26265.8 B, next KiB; includes J3Menu with J3SearchField and J3Match, #517)
  J3PageActions: 29 * 1024, // 28898 B in run 51800246986 with explicit refresh scroll memory (#1034), 28299 B without (run 51799530126); next KiB only, not +10 %. Before, 28 KiB: measured 25819 B from @j3w1/ui/docs (+10 % = 28400.9 B, next KiB; includes J3Menu with J3SearchField and J3Match and J3CopyButton, #517)
  J3DocsLayout: 30 * 1024, // 29735 B in run 51800246986 with explicit refresh scroll memory (#1034), 29169 B without (run 51799530126); next KiB only, not +10 %. Before, 29 KiB: 29169 B in run 51775951619 with the scroll memory that waits for late content (#1028), 28345 B without; next KiB only, not +10 %. Before, 28 KiB: provisional: 25952 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
  J3DocsOutline: 10 * 1024, // provisional: 8452 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
  J3Pager: 3 * 1024, // provisional: 2080 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
  J3ApiTable: 30 * 1024, // 29955 B in run 51800246986 with explicit refresh scroll memory (#1034), 29392 B without (run 51799530126); next KiB only, not +10 %. Before, 29 KiB: provisional: 26167 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
  J3DosAndDonts: 30 * 1024, // 29734 B in run 51800246986 with explicit refresh scroll memory (#1034), 29168 B without (run 51799530126); next KiB only, not +10 %. Before, 29 KiB: 29168 B in run 51775951619 with the scroll memory that waits for late content (#1028), 28338 B without; next KiB only, not +10 %. Before, 28 KiB: provisional: 25938 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
  J3Callout: 30 * 1024, // 29818 B in run 51800246986 with explicit refresh scroll memory (#1034), 29255 B without (run 51799530126); next KiB only, not +10 %. Before, 29 KiB: 29255 B in run 51775951619 with the scroll memory that waits for late content (#1028), 28426 B without; next KiB only, not +10 %. Before, 28 KiB: provisional: 26014 B in hosted job 156863198762 (+10%, next KiB). D2 re-measures with real pages.
};

// Components exported from an optional subpath instead of the main @j3w1/ui entry (e.g. docs kit).
export const SUBPATH_EXPORTS = {
  J3ExampleFrame: "docs",
  J3DocsSearch: "docs",
  J3VersionSwitch: "docs",
  J3PageActions: "docs",
  J3DocsLayout: "docs",
  J3DocsOutline: "docs",
  J3Pager: "docs",
  J3ApiTable: "docs",
  J3DosAndDonts: "docs",
  J3Callout: "docs",
};

const COMPACT_DENSITY = {
  "--density-control-height": "24px",
  "--density-row-height": "28px",
  "--density-control-padding-x": "8px",
  "--density-icon": "12px",
  "--density-gap": "2px",
};

export function formatCoreSizeReport(bytes, previousBytes = null) {
  if (typeof previousBytes === "number" && Number.isFinite(previousBytes)) {
    const diff = bytes - previousBytes;
    const sign = diff >= 0 ? "+" : "";
    return `Core dist/index.js size (report-only, A46): ${bytes} B gzip (delta ${sign}${diff} B vs previous ${previousBytes} B)`;
  }
  return `Core dist/index.js size (report-only, A46): ${bytes} B gzip (delta n/a, first run)`;
}

export function reportCoreGzipSize(
  bytes,
  statePath = CORE_SIZE_REPORT_FILE,
  log = console.log,
  fallbackPrevious = BASELINE_CORE_GZIP_BYTES,
) {
  let previous = fallbackPrevious;
  if (statePath && existsSync(statePath)) {
    try {
      const parsed = JSON.parse(readFileSync(statePath, "utf8"));
      if (typeof parsed?.gzipBytes === "number" && Number.isFinite(parsed.gzipBytes)) {
        previous = parsed.gzipBytes;
      }
    } catch {
      // Fall back to committed baseline if state file is unreadable or corrupt.
    }
  }
  const line = formatCoreSizeReport(bytes, previous);
  log(line);
  if (statePath) {
    try {
      mkdirSync(path.dirname(statePath), { recursive: true });
      writeFileSync(statePath, JSON.stringify({ gzipBytes: bytes }, null, 2) + "\n");
    } catch {
      // Reporting-state persistence is best-effort and must never abort the proof.
    }
  }
  return line;
}

export function formatStylesSizeReport(bytes, previousBytes = null) {
  if (typeof previousBytes === "number" && Number.isFinite(previousBytes)) {
    const diff = bytes - previousBytes;
    const sign = diff >= 0 ? "+" : "";
    return `Styles dist/styles.css size (A51): ${bytes} B gzip (delta ${sign}${diff} B vs previous ${previousBytes} B)`;
  }
  return `Styles dist/styles.css size (A51): ${bytes} B gzip (delta n/a, first run)`;
}

export function reportStylesGzipSize(
  bytes,
  statePath = STYLES_SIZE_REPORT_FILE,
  log = console.log,
  fallbackPrevious = BASELINE_STYLES_GZIP_BYTES,
) {
  let previous = fallbackPrevious;
  if (statePath && existsSync(statePath)) {
    try {
      const parsed = JSON.parse(readFileSync(statePath, "utf8"));
      if (typeof parsed?.gzipBytes === "number" && Number.isFinite(parsed.gzipBytes)) {
        previous = parsed.gzipBytes;
      }
    } catch {
      // Fall back to committed baseline if state file is unreadable or corrupt.
    }
  }
  const line = formatStylesSizeReport(bytes, previous);
  log(line);
  if (statePath) {
    try {
      mkdirSync(path.dirname(statePath), { recursive: true });
      writeFileSync(statePath, JSON.stringify({ gzipBytes: bytes }, null, 2) + "\n");
    } catch {
      // Reporting-state persistence is best-effort and must never abort the proof.
    }
  }
  return line;
}

export function formatSingleImportTotalReport(stylesGzipBytes, componentSizes) {
  const totals = {};
  for (const [name, jsBytes] of Object.entries(componentSizes)) {
    totals[name] = stylesGzipBytes + jsBytes;
  }
  return `Component single-import totals (styles.css + JS, report-only, A51): ${JSON.stringify(totals)}`;
}

export function componentCoarseCeiling(budget) {
  return Math.max(Math.ceil(budget * 1.2), budget + 4096);
}

export function assertComponentBudget(name, size, budget = COMPONENT_GZIP_BUDGET_BYTES[name], { strict = process.env.J3W1_STRICT_BUDGET !== "0" } = {}) {
  assert.ok(typeof budget === "number" && budget > 0, `Missing budget for ${name}`);
  if (strict) {
    assert.ok(size <= budget, `${name} single-import size ${size} B gzip exceeds its ${budget} B budget`);
    return;
  }
  if (size > budget) {
    const ceiling = componentCoarseCeiling(budget);
    const delta = size - budget;
    console.log(`Budget report (PR mode, D-107): ${name} ${size} B gzip (+${delta} B over ${budget} B release budget; PR ceiling ${ceiling} B)`);
    assert.ok(size <= ceiling, `${name} single-import size ${size} B gzip exceeds its PR coarse ceiling ${ceiling} B (release budget ${budget} B)`);
  }
}

export function resolveTarball(argv) {
  const idx = argv.indexOf("--tarball");
  if (idx >= 0) {
    const provided = argv[idx + 1];
    if (!provided) throw new Error("--tarball requires a path");
    return path.resolve(provided);
  }
  const releaseFile = path.join(repoRoot, ".cache/packages/release.json");
  if (!existsSync(releaseFile)) {
    throw new Error("No packed tarball found at .cache/packages/release.json; run pnpm run ui:pack first or pass --tarball <path>");
  }
  const release = JSON.parse(readFileSync(releaseFile, "utf8"));
  const tarball = path.join(repoRoot, ".cache/packages", release.file);
  if (!existsSync(tarball)) throw new Error(`Tarball listed in release.json is missing: ${tarball}`);
  return tarball;
}

function readTarEntry(tarball, entry) {
  return execFileSync("tar", ["-xOf", tarball, entry], { maxBuffer: 16 * 1024 * 1024 });
}

function assertDensityContract(tokensCss) {
  const root = postcss.parse(tokensCss);
  const declarationsOf = (...selectors) => {
    let rule = null;
    root.walkRules((node) => {
      if (!rule && selectors.every((s) => node.selectors.includes(s))) rule = node;
    });
    assert.ok(rule, `packed tokens.css missing rule for ${selectors.join(", ")}`);
    return Object.fromEntries(rule.nodes.filter((node) => node.type === "decl").map((decl) => [decl.prop, decl.value]));
  };
  const compact = declarationsOf(":root", '[data-density="compact"]');
  for (const [prop, value] of Object.entries(COMPACT_DENSITY)) {
    assert.equal(compact[prop], value, `packed tokens.css compact ${prop}`);
  }
  assert.doesNotMatch(root.toString(), /comfortable/i, "packed tokens.css has no comfortable density");
}

function resolveRegistry(argv) {
  const idx = argv.indexOf("--registry");
  if (idx < 0) return null;
  const provided = argv[idx + 1];
  if (!provided) throw new Error("--registry requires a URL");
  return provided.replace(/\/+$/, "");
}

function resolveVersion(argv, fallback) {
  const idx = argv.indexOf("--version");
  if (idx < 0) return fallback;
  const provided = argv[idx + 1];
  if (!provided) throw new Error("--version requires a semver string");
  return provided;
}

export async function startLocalRegistry(tarball, pkg) {
  const tarballBytes = readFileSync(tarball);
  const tarballName = path.basename(tarball);
  const shasum = createHash("sha1").update(tarballBytes).digest("hex");
  const integrity = `sha512-${createHash("sha512").update(tarballBytes).digest("base64")}`;
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath.toLowerCase() === "/@j3w1%2fui" || reqPath === "/@j3w1/ui") {
      const addr = server.address();
      const baseUrl = `http://127.0.0.1:${addr.port}`;
      const packument = {
        name: pkg.name,
        "dist-tags": { latest: pkg.version },
        versions: {
          [pkg.version]: {
            ...pkg,
            dist: {
              tarball: `${baseUrl}/tarballs/${tarballName}`,
              shasum,
              integrity,
            },
          },
        },
      };
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(packument));
      return;
    }
    if (reqPath === `/tarballs/${tarballName}`) {
      res.writeHead(200, { "content-type": "application/octet-stream" });
      res.end(tarballBytes);
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}` };
}

const skill = "skills/j3w1-ui/SKILL.md";
const notices = ["LICENSE.md", "THIRD-PARTY-NOTICES.md"];
export function verifyTarballContract(tarball) {
  assert.deepEqual(readTarEntry(tarball, `package/${skill}`), readFileSync(path.join(repoRoot, skill)), skill);
  for (const notice of notices) {
    assert.deepEqual(
      readTarEntry(tarball, `package/${notice}`),
      readFileSync(path.join(repoRoot, "packages/ui", notice)),
      notice,
    );
  }
  const packedReadme = readTarEntry(tarball, "package/README.md").toString("utf8");
  assert.match(packedReadme, /Google,\s*CC BY 3\.0/i, "packed README.md must retain the Android CC BY 3.0 attribution");
  assert.match(packedReadme, /https:\/\/creativecommons\.org\/licenses\/by\/3\.0\//, "packed README.md must link the CC BY 3.0 licence");
  const pkgRaw = readTarEntry(tarball, "package/package.json").toString("utf8");
  assert.doesNotMatch(pkgRaw, /workspace:/, "packed package.json must not contain workspace:* specifiers");
  const pkg = JSON.parse(pkgRaw);
  assert.equal(pkg.name, "@j3w1/ui");
  assert.deepEqual(pkg.dependencies ?? {}, {}, "core @j3w1/ui must keep zero runtime dependencies");
  assert.ok(pkg.peerDependencies?.vue, "vue peerDependency must be declared");
  assert.equal(pkg.peerDependenciesMeta?.shiki?.optional, true, "shiki must be an optional peer dependency");
  assert.equal(pkg.exports?.["./styles.css"], "./dist/styles.css", "./styles.css subpath export must exist");
  assert.equal(pkg.exports?.["./tokens.css"], "./dist/tokens.css", "./tokens.css subpath export must exist");
  assert.equal(pkg.bin?.["j3w1-ui"], "./cli/j3w1-ui.mjs", "packed package.json must expose j3w1-ui bin");
  assert.deepEqual(
    readTarEntry(tarball, "package/cli/j3w1-ui.mjs"),
    readFileSync(path.join(repoRoot, "packages/ui/cli/j3w1-ui.mjs")),
    "packed cli/j3w1-ui.mjs must match packages/ui/cli/j3w1-ui.mjs",
  );
  assert.deepEqual(
    readTarEntry(tarball, "package/cli/metadata.generated.json"),
    readFileSync(path.join(repoRoot, "packages/ui/cli/metadata.generated.json")),
    "packed cli/metadata.generated.json must match generated metadata",
  );

  for (const name of ["documents", "docs", "docs/vitepress", "docs/vitepress-config"]) {
    const entry = pkg.exports[`./${name}`];
    for (const [condition, extension] of [["types", "d.ts"], ["import", "js"]]) {
      const file = `dist/${name}.${extension}`;
      assert.equal(entry[condition], `./${file}`);
      readTarEntry(tarball, `package/${file}`);
    }
  }

  assert.equal(pkg.peerDependenciesMeta?.vitepress?.optional, true, "vitepress must be an optional peer dependency");
  assert.equal(pkg.exports["./docs/vitepress.css"], "./dist/docs/vitepress.css");
  readTarEntry(tarball, "package/dist/docs/vitepress.css");

  const coreJs = readTarEntry(tarball, "package/dist/index.js");
  const gzipped = gzipSync(coreJs, { level: 9 });
  reportCoreGzipSize(gzipped.length);
  assert.doesNotMatch(coreJs.toString("utf8"), /shiki/i, "core dist/index.js must not reference shiki");
  for (const name of Object.keys(SUBPATH_EXPORTS)) {
    assert.doesNotMatch(coreJs.toString("utf8"), new RegExp(`\\b${name}\\b`), `core dist/index.js must not bundle subpath component ${name}`);
  }

  const indexDts = readTarEntry(tarball, "package/dist/index.d.ts").toString("utf8");
  assert.doesNotMatch(indexDts, /\.css["']/, "published index.d.ts must not contain CSS side-effect imports");
  assert.match(indexDts, /declare module ["']vue["']/, "published index.d.ts must augment vue");
  assert.match(indexDts, /interface GlobalComponents/, "published index.d.ts must declare GlobalComponents");

  const stylesCss = readTarEntry(tarball, "package/dist/styles.css").toString("utf8");
  assert.match(stylesCss, /\.j3-button/, "packed dist/styles.css must include J3Button styles");
  const stylesGzip = gzipSync(Buffer.from(stylesCss), { level: 9 }).length;
  reportStylesGzipSize(stylesGzip);
  assertSizeLimit("dist/styles.css", stylesGzip, STYLES_GZIP_LIMIT_BYTES);

  const tokensCss = readTarEntry(tarball, "package/dist/tokens.css").toString("utf8");
  assertDensityContract(tokensCss);

  console.log(`Tarball contract OK: ${path.basename(tarball)} (core JS ${gzipped.length} B gzip; styles.css ${stylesGzip} B of ${STYLES_GZIP_LIMIT_BYTES} B gzip; notices ${notices.join(", ")})`);
  return { pkg, stylesGzip };
}

function writeApp(dir, { version, registryUrl }) {
  const put = (rel, content) => {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };

  put(".npmrc", `@j3w1:registry=${registryUrl}/\nverify-deps-before-run=false\n`);

  put(
    "package.json",
    JSON.stringify(
      {
        name: "j3w1-clean-install-proof",
        private: true,
        type: "module",
        scripts: {
          build: "vite build",
          typecheck: "vue-tsc --noEmit",
        },
        dependencies: {
          "@j3w1/ui": version,
          vue: "3.5.48",
        },
        devDependencies: {
          "@vitejs/plugin-vue": "6.1.2",
          typescript: "5.9.3",
          vite: "8.4.5",
          "vue-tsc": "3.4.4",
        },
      },
      null,
      2,
    ) + "\n",
  );

  put(
    "tsconfig.json",
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2023",
          module: "ESNext",
          moduleResolution: "bundler",
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          types: ["vite/client"],
          strict: true,
          skipLibCheck: false,
          noEmit: true,
        },
        include: ["src/**/*.ts", "src/**/*.vue"],
      },
      null,
      2,
    ) + "\n",
  );

  put(
    "vite.config.ts",
    `import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
});
`,
  );

  put(
    "index.html",
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Clean-install proof</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  );

  put(
    "src/GlobalUsage.vue",
    `<script setup lang="ts">
// Uses globally registered components (provider, layouts, scroll area, virtual list, icon, button, key, match, status, thumbnail, tooltip and popover) and directives without local imports to
// prove GlobalComponents augmentation under vue-tsc with skipLibCheck: false.
</script>

<template>
  <J3Provider time-zone="America/Lima" selectable>
    <J3Stack :gap="4">
      <J3Cluster justify="end" :wrap="false">
        <J3Icon name="incoming" brand :size="18" />
        <code v-j3-selectable="'all'">123</code>
      </J3Cluster>
      <J3Grid :min="160" :selectable="false">
        <J3Button variant="secondary">Global</J3Button>
      </J3Grid>
      <J3ScrollArea label="Log" scroll-key="log" style="height: 120px">
        <p>Line</p>
      </J3ScrollArea>
      <pre v-j3-scroll data-test="scroll-directive" style="height: 40px; overflow: auto">{{ "line\\n".repeat(20) }}</pre>
      <p>Press <J3Kbd>Ctrl</J3Kbd> <J3Kbd variant="lit" pressed>K</J3Kbd> to find <J3Match text="Café delivery" query="cafe" />.</p>
      <J3Status label="online" live :count="3" size="sm" variant="boxed" />
      <J3VirtualList :items="['Alpha', 'Beta']" label="Rows" :height="80">
        <template #item="{ item, index }">{{ index + 1 }}. {{ item }}</template>
      </J3VirtualList>
      <J3Thumbnail src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAAAAADbboAnAAAADklEQVR42mNYAAUMpDAAKmMeAdTuzdEAAAAASUVORK5CYII=" alt="Receipt" fit="contain" @zoom="(src: string) => src.length" />
      <J3Tooltip text="Copy the digest" shortcut="C" :open="false"><button type="button">Copy</button></J3Tooltip>
      <J3Popover label="Details" :open="false" @update:open="(open: boolean) => open"><template #trigger="{ toggle, open }"><button type="button" :aria-expanded="open" @click="toggle">Details</button></template><template #default="{ close }"><button type="button" @click="close">Done</button></template></J3Popover>
      <!-- C1 components (C1 coordinator). -->
      <J3Button variant="danger" icon="trash" :loading="false" type="submit">Delete</J3Button>
      <J3Button variant="secondary" icon="save" aria-label="Save" loading />
      <J3Button variant="tertiary"><template #icon><J3Icon name="download" :size="16" /></template>Download</J3Button>
      <J3Fieldset legend="Release target" :disabled="false">
        <J3Field label="Tag" hint="Pushed with the release." required :count="6" :max="40">
          <template #default="{ id, describedBy, invalid, required, disabled }"><input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid" :required="required" :disabled="disabled" value="v5.0.0" /></template>
        </J3Field>
      </J3Fieldset>
      <J3Checkbox :model-value="true" label="Wrap long lines" @update:model-value="(value: boolean) => value" />
      <J3Checkbox indeterminate label="All exports" error="Confirm the checklist before publishing." readonly required />
      <J3Field label="Terms" hint="Required before publishing."><J3Checkbox label="I accept" /></J3Field>
      <J3Switch :model-value="false" label="Auto-save" loading @update:model-value="(value: boolean) => value" />
      <J3TextField model-value="theme" label="Repository" type="url" placeholder="name" clearable :loading="false" error="" @update:model-value="(value: string) => value.length"><template #suffix>.git</template></J3TextField>
      <J3Field label="Notes" hint="Plain text."><J3Textarea model-value="" :rows="3" :max-length="500" lang="en" @update:model-value="(value: string) => value.length" @submit="(value: string) => value.length" /></J3Field>
      <J3NumberField :model-value="5" label="Workers" :min="0" :max="10" :step="1" @update:model-value="(value: number) => value + 1" @validity="(valid: boolean) => !valid" />
      <J3Field label="Filter"><J3SearchField model-value="red" placeholder="Find a token" :count="12" :loading="false" @update:model-value="(value: string) => value.length" @search="(value: string) => value.length" /></J3Field>
      <J3Wizard :steps="['Prepare', 'Verify']" :model-value="1" @finish="() => undefined">
        <template #default="{ index, step }">{{ index }} {{ step }}</template>
        <template #actions><J3Button>Save draft</J3Button></template>
      </J3Wizard>
      <J3RadioGroup model-value="now" legend="Publish" :items="['now', { label: 'Schedule for later', value: 'later', disabled: true }]" hint="Arrow keys move and choose." orientation="horizontal" @update:model-value="(value: string | number) => value" @select="(item: unknown) => item">
        <template #item="{ item, active }">{{ active ? "▸ " : "" }}{{ typeof item === "object" ? item.label : item }}</template>
      </J3RadioGroup>
      <J3Field label="Publish" error="Choose when to publish." required><J3RadioGroup :items="[1, 2]" /></J3Field>
      <J3Segmented :model-value="'All'" label="View" :items="['All', { label: 'Open', value: 'open', count: 12 }, { label: 'Archived', disabled: true }]" @update:model-value="(value: string | number) => value" />
      <J3Field label="View" hint="Archived issues are read-only."><J3Segmented :items="['All', 'Open']" disabled /></J3Field>
      <J3FileInput label="Notes" accept=".md" multiple :max-files="3" :max-bytes="1024" :progress="[50]" @reject="(file: File) => file.name" @remove="(file: File) => file.name" @update:model-value="(files: File[]) => files.length" />
      <J3CopyButton label="Copy token" text="var(--color-v5-primary)" />
      <J3CopyButton label="Copy number" :value="0" show-label state="copied" />
      <J3ButtonGroup label="Review">
        <J3ToggleButton label="Check" :model-value="false" @update:model-value="(on: boolean) => on" />
        <J3Button loading>Save</J3Button>
      </J3ButtonGroup>
      <J3Select label="Supplier" :options="['Lin', { label: 'Chen', disabled: true }]" model-value="Lin" searchable :open="false" @update:open="(open: boolean) => open" @select="(item: unknown) => item">
        <template #option="{ option, selected }">{{ selected ? '✓ ' : '' }}{{ typeof option === 'object' ? option.label : option }}</template>
      </J3Select>
      <J3TimePicker model-value="09:30" label="Start time" :minute-step="30" @update:model-value="(value: string) => value" />
      <J3TimePicker mode="duration" model-value="1 h" label="Break reminder" />
      <J3TimePicker mode="range" label="Quiet hours" start="22:00" end="07:00" :days="[1, 2, 3, 4, 5]" @update:days="(days: number[]) => days.length" />
      <J3Range :model-value="40" label="Preview volume" :min="0" :max="100" :step="5" unit="%" @update:model-value="(value: number) => value" />
      <J3Field label="Reply delay" hint="Bounds in seconds."><J3RangeSlider :model-value="[20, 45]" :min="0" :max="100" :step="5" unit="s" @update:model-value="(value: [number, number]) => value[0] + value[1]" /></J3Field>
      <J3Multiselect label="Topics" :options="['Releases', 'Guides']" :model-value="['Guides']" searchable>
        <template #option="{ selected, option }">{{ selected }} {{ option }}</template>
      </J3Multiselect>
      <J3TagInput label="Labels" :model-value="['Review', 'Draft']" placeholder="Add a label" :suggestions="['tokens', 'theme']" @update:model-value="(tags: string[]) => tags.length" />
      <J3Field label="Project tags"><J3TagInput :model-value="['tokens']" /></J3Field>
      <J3InlineEdit label="Name" model-value="Release" origin="Agent guess" :max-length="24" required @update:model-value="(value: string) => value.length" @save="(value: string) => value.length" @cancel="() => undefined" />
      <J3Field label="Branch"><J3InlineEdit model-value="main" :editing="false" @update:editing="(editing: boolean) => editing" /></J3Field>
      <J3DatePicker model-value="2026-12-12" label="Release date" min="2026-12-01" max="2026-12-31" time="08:30" @update:model-value="(value: string) => value" @update:time="(value: string) => value" @validity="(valid: boolean) => !valid" />
      <J3DatePicker range :model-value="{ start: '2026-12-10', end: '2026-12-14' }" label="Release span" min="2026-12-01" max="2026-12-31" :max-span="14" @update:model-value="(value: { start: string; end: string }) => value.start" @validity="(valid: boolean) => !valid" />
      <J3MonthPicker :model-value="['2026-11', '2026-12']" label="Billing months" min="2026-01" max="2026-12" @update:model-value="(value) => value" @validity="(valid: boolean) => !valid" />
      <J3FollowUpPicker :model-value="{ date: '2026-12-14', time: '09:00' }" now="2026-12-13T10:00" label="Follow-up" min="2026-12-13" max="2026-12-31" @update:model-value="(value) => value?.date ?? ''" @change="(value) => value?.time ?? ''" />
      <J3ColorField model-value="#f73f35" label="Series colour" :opacity="false" :swatches-only="false" @update:model-value="(value: string | undefined) => value?.length ?? 0" />
      <J3SplitButton label="Sync now" variant="primary" :options="['From a date', 'Full history']" :open="false" @click="(event: MouseEvent) => event.type" @select="(option) => option" @update:open="(open: boolean) => open" />
      <J3SplitButton label="Rotate" icon="rotate" icon-only variant="outline" :options="[{ label: 'Reload' }]" />
      <J3IconButton label="Refresh" icon="reset" variant="secondary" :aria-pressed="false" @click="(event: MouseEvent) => event.type" />
      <J3IconButton label="Saving" loading><template #icon><J3Icon name="save" :size="18" /></template></J3IconButton>
      <J3Link href="https://github.com/j3w1/theme/releases" label="Releases" @click="(event: MouseEvent) => event.type" />
      <J3Link :to="{ name: 'tokens' }" label="Tokens" />
      <J3Link variant="navigation" href="/overview" aria-current="page" label="Overview" />
      <J3Link href="/archive" disabled>Archived</J3Link>
      <!-- C2 components (C2 coordinator). -->
      <J3Text kind="h2" tone="bright" text="Shipment 4471" />
      <J3Text kind="small" tone="waiting" :text="-1280.5" truncate lang="en" :selectable="false" />
      <J3RelativeTime :time="new Date(0)" selectable="all" />
      <J3SkipLink href="#main" label="Skip to content" />
      <J3Breadcrumbs :items="[{ label: 'Library', href: '#library' }, { label: 'Gallery', href: '#gallery' }, 'Workboard']" @select="(item) => item">
        <template #item="{ item }">{{ typeof item === "string" ? item : item.label }}</template>
      </J3Breadcrumbs>
      <J3SidebarNav label="Workspace" model-value="queue" scroll-key="consumer/sidebar" :groups="[{ id: 'work', label: 'Work', icon: 'folder', count: 2, items: [{ caption: 'Today' }, { label: 'Queue', value: 'queue', href: '#queue' }, { label: 'Billing', disabled: true }] }]" @update:model-value="(value: string | number) => value" @select="(item: unknown) => item">
        <template #item="{ item }">{{ typeof item === "string" ? item : item.label }}</template>
      </J3SidebarNav>
      <J3SidebarNav label="Project" :items="['Labels', { label: 'Orders', value: 2 }]" :model-value="2" />
      <J3Prose :markdown="'## Notes\\n\\nRead [the guide](#guide) before you **print**.'" as="section" />
      <J3Prose compact selectable="all"><p>Review the latest draft.</p></J3Prose>
      <J3Splitter :model-value="40" :min="20" :max="80" label="Resize the order list" stack @update:model-value="(value: number) => value"><template #first>Orders</template><template #second>Order 14</template></J3Splitter>
      <J3Page title="Batch review" description="5 orders awaiting sign-off" :count="5" :height="200" role="region" aria-label="Batch review">
        <template #actions><button type="button">Export</button></template>
        <p>Order 4471</p>
        <template #footer><button type="button">Sign off</button></template>
      </J3Page>
      <J3PageHeader title="Shipments" :count="8" :level="2"><template #leading><J3Icon name="incoming" /></template></J3PageHeader>
      <J3CommandPalette :open="false" title="Commands" :items="[{ label: 'Open tokens', group: 'Foundations', icon: 'arrow', details: 'Foundations › Tokens', shortcut: ['↵'] }]" @update:open="(open: boolean) => open" @select="(item) => item" />
      <J3Tabs label="Views" model-value="Overview" :items="['Overview', { label: 'Review', icon: 'forms', count: 3, disabled: true }]" @update:model-value="(value: string | number) => value" @select="(item: unknown) => item" />
      <J3AppBar brand="j3w1 / app" app-version="Dev v4.0" :bottom-tabs="false"><template #actions><J3Button variant="tertiary" icon="search" aria-label="Search" /></template></J3AppBar>
      <J3WorkspaceSwitcher :model-value="'work' as string" :items="[{ id: 'work', label: 'Workboard' }, { id: 'trade', label: 'Trade' }]" @update:model-value="(value) => value" @select="(item: unknown) => item"><template #option="{ option }">{{ typeof option === 'object' ? option.label : option }}</template></J3WorkspaceSwitcher>
      <J3Disclosure label="Shipment details" :open="false" @update:open="(open: boolean) => open"><p>18 labels · 2 cartons</p></J3Disclosure>
      <J3Tree label="Evidence" model-value="draft" :expanded="['release']" :items="[{ id: 'release', label: 'Release notes', children: [{ id: 'draft', label: 'draft.md' }] }, 'checks.json']" @update:model-value="(value: string | number) => value" @update:expanded="(keys: Array<string | number>) => keys" @select="(item: unknown) => item" />
      <J3Menu label="File" :items="[{ label: 'Rename', value: 'rename', icon: 'edit', keys: ['F2'] }, '-', { label: 'Delete', value: 'delete', danger: true }]" @select="(item) => item.label" />
      <J3Panel compact :height="80" label="Log" scroll-key="panel-log"><template #header><h2>Log</h2></template><p>Line</p><template #footer><button type="button">Review</button></template></J3Panel>
      <J3Card href="#shipments" :loading="false"><template #header><h3>Shipments</h3></template><p>Open the list</p></J3Card>
      <J3Panel title="Packing list" description="2 rows" :count="5"><template #actions><button type="button">Refresh</button></template><p>Labels</p></J3Panel>
      <J3Card title="Delivery" :count="3" loading><p>Delivered</p></J3Card>
      <J3Dialog :open="false" title="Publish release 5.0.0?" width="sm" :persistent="false" :busy="false" :fullscreen-mobile="false" @update:open="(open: boolean) => open">
        <template #header-actions="{ close }"><J3Button variant="tertiary" @click="close">Skip</J3Button></template>
        <p>Creates a release.</p>
        <template #footer="{ close }"><J3Button @click="close">Cancel</J3Button><J3Button variant="primary" @click="close">Publish</J3Button></template>
      </J3Dialog>
      <J3Drawer :open="false" title="Browse docs" side="left" width="sm" :persistent="false" :busy="false" @update:open="(open: boolean) => open">
        <p>Navigation links</p>
        <template #footer="{ close }"><J3Button variant="tertiary" @click="close">Reset</J3Button></template>
      </J3Drawer>
      <J3NavRail model-value="home" mode="wide" :items="[{ id: 'home', label: 'Home', icon: 'home' }, { id: 'inbox', label: 'Inbox', icon: 'inbox', badge: 2 }]" :utility-items="[{ id: 'settings', label: 'Settings', icon: 'gear' }]" @update:model-value="(value: string | number) => value" @select="(item) => item.label" />
      <J3DockPanel :open="false" title="Inspector" side="right" mode="docked" :width="360" :rail-offset="76" :persistent="false" @update:open="(open: boolean) => open">
        <p>Docked details</p>
        <template #footer="{ close }"><J3Button variant="tertiary" @click="close">Done</J3Button></template>
      </J3DockPanel>
      <J3ConfirmDialog :open="false" title="Delete draft?" message="Removes the draft permanently." confirm="Delete draft" cancel="Keep editing" danger :loading="false" width="sm" :persistent="false" @update:open="(open: boolean) => open" @confirm="() => undefined" @cancel="() => undefined" />
      <J3Pagination :model-value="1" :pages="5" @update:model-value="(page: number) => page" @more="() => undefined" />
      <J3Toolbar label="Layout" model-value="List" :items="['List', { label: 'Save', value: 'save', loading: true }]" @update:model-value="(value: string | number) => value" @select="(item) => item" />
      <J3HoverCard label="Token accent" :delay="300" :width="300" :max-width="420" :open="false" @update:open="(open: boolean) => open"><a href="#tokens">--accent</a><template #card="{ close }"><button type="button" @click="close">Close</button></template></J3HoverCard>
      <J3ShortcutsDialog :open="false" title="Shortcuts" width="sm" :persistent="false" :items="[{ label: 'Save', keys: ['Ctrl', 'S'] }]" @update:open="(open: boolean) => open" />
      <!-- C3 components (C3 coordinator). -->
      <J3Badge :label="24" tone="action" />
      <J3Chip label="Forms" :pressed="true" />
      <J3Chip label="Peru" removable />
      <J3Chip label="USD" variant="unit" />
      <J3Avatar name="Ana" :size="32" presence="online" />
      <J3Popover label="Filters" :count="3"><p>Active</p></J3Popover>
      <J3Skeleton :lines="3" avatar label="Loading card" />
      <J3LoadingIndicator size="sm" label="Checking status" />
      <J3Progress caption="Packing tarball" label="Packing release" :value="68" @retry="(item) => item.label" />
      <J3RouteProgress inline :loading="false" state="idle" label="Opening route" />
      <J3Money :amount="1240" signed code />
      <J3Money :amount="1234567.89" currency="CNY" size="hero" kind="balance" code :change="{ pct: 2.4, amount: 1240 }" :sparkline="[118200, 121300, 126480.5]" />
      <J3CurrencyCoin code="USD" quote="CNY" :size="24" />
      <J3EmptyState title="No documents" message="Add a document to get started." />
      <J3EmptyState title="No documents" inline details="filter=active" retry closable />
      <J3ErrorState title="Request failed" message="Check the connection." details="504 Gateway Timeout" closable />
      <J3ErrorState boundary @error="(err: unknown) => err"><p>Protected</p></J3ErrorState>
      <J3ErrorState title="Could not load metrics" inline retry closable />
      <J3WaitState state="waiting" title="Awaiting confirmation" message="Lin is reviewing the shipment." details="job_id=4471" retry closable />
      <J3Timeline progress :items="[{ id: 'Published', label: 'Published', node: 'done' }, { id: 'Verifying', label: 'Verifying' }]" current="Verifying" />
      <J3Board label="Release work" :columns="[{ label: 'Queue', limit: 4, items: [{ id: 'Q14', label: 'Inspect slow queries' }] }]" @move="(payload) => payload.item.id" />
      <J3Alert state="warning" title="Unsaved changes." message="Draft stays local." details="draft=local" retry closable @retry="() => undefined" @close="() => undefined" />
      <J3Banner state="danger" title="Save failed" message="Reconnect and try again." details="503" retry closable @retry="() => undefined" @close="() => undefined" />
      <J3Toast state="busy" title="Uploading tarball" :progress="68" :duration="5000" closable @close="() => undefined" />
      <J3Toast state="error" title="Upload timed out." retry closable @retry="() => undefined" @close="() => undefined" />
      <J3Table label="Order totals" :columns="[{ key: 'id', label: 'Order' }, { key: 'total', label: 'Total', numeric: true, money: true }]" :rows="[{ id: 'R14', total: 1240 }]" :show-numbers="false" :loading="false" error="" @retry="() => undefined" />
      <J3DataTable label="Orders" :columns="[{ key: 'id', label: 'Order', filter: 'text' }, { key: 'group', label: 'Group', filter: ['Ops', 'Docs'] }, { key: 'count', label: 'Items', numeric: true }]" :rows="[{ id: 'R14', group: 'Ops', count: 18 }, { id: 'R15', group: 'Docs', count: 8 }]" filterable select-rows :selected="['R14']" :page-size="2" @bulk="(ids: Array<string | number>) => ids.length" />
      <J3FilterBar model-value="" label="Find a shipment" :filters="['All', 'Open', 'Failed']" active="All" @clear="() => undefined" />
      <!-- C5 components (C5 coordinator). -->
      <J3PlatformMark platform="aliwangwang" />
      <J3PlatformMark name="telegram" :size="20" :brand="true" />
      <J3PlatformMark platform="github" :brand="false" />
      <J3BarcodeLabel kind="barcode" code="NP00012345A" name="Taza de cerámica roja 350 ml" category="陶瓷杯" language="zh" />
      <J3DocumentCard id="doc-w12" type="PDF" title="W12 · SWIFT transfer" parties="Alderstone Bank" date="Dec 14" account="•••• 4812" :amount="18400" currency="USD" status="ok" status-label="Matched" redacted />
      <J3DocumentGallery :items="[{ id: 'doc-w12', type: 'PDF', title: 'W12 · SWIFT transfer', amount: 18400, currency: 'USD', status: 'ok' }]" :selected="['doc-w12']" :height="300" />
      <J3DocumentViewer doc-id="doc-w12" title="W12.pdf" :pages="[{ page: 1, label: 'Cover', header: 'Settlement pack', blocks: [{ title: 'Parties', lines: ['Sender: North Pier Trading LLC'] }] }]" :initial-page="1" :initial-zoom="100" @page-change="(page: number) => page" @zoom-change="(zoom: number) => zoom" @retry="() => undefined" />
      <J3FileBrowser :items="[{ id: 'tokens.css', label: 'tokens.css' }]" model-value="tokens.css" footer="1 item" />
      <J3ImageViewer :model-value="0" :items="[{ title: 'Carton lot HL-14', src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAAAAADbboAnAAAADklEQVR42mNYAAUMpDAAKmMeAdTuzdEAAAAASUVORK5CYII=', alt: 'Carton lot', meta: { Format: 'PNG' } }]" @update:model-value="(index: number) => index" />
      <J3Lightbox :open="false" title="Parcel preview" src="./parcel.png" alt="Parcel outline" :index="0" :total="3" :preload="['./next.png']" @next="() => {}" />
      <J3RemoteFrame device="phone" state="connected" label="Pixel 8" quality="good" :latency="42" :status="['16:18', '5G 87 %']" @pause="() => undefined">Simulated screen</J3RemoteFrame>
      <J3RemoteFrame label="Office PC" device="desktop" @connect="() => undefined" />
      <J3SheetViewer title="Goods.xlsx" :sheets="[{ name: 'Goods', columns: ['SKU', 'Cartons'], rows: [['NP-101', 14], ['NP-102', 10]] }]" @select="(selection) => selection.ref" />
      <J3TextViewer title="payment-instruction.txt" :text="'Amount due\\nReference'" :wrap="false" @retry="() => undefined" />
      <!-- C6 components (C5/C6 coordinator). -->
      <J3Code lang="ts" language="TypeScript" label="dispatch.ts" text="const pickup = { order: 'R22', boxes: 12 };" line-numbers :highlights="[1]" @copy="(value: string) => value" @error="(err: unknown) => err" />
      <J3Code inline lang="ts" text="packages/ui/src/index.ts" />
      <J3DiffView label="Token diff" language="css" :lines="[{ kind: 'remove', line: 13, text: '--thumb: 6px;', mark: '6px' }, { kind: 'add', line: 13, text: '--thumb: 4px;', mark: '4px' }]" split />
      <J3Terminal label="Build output" :height="120" cursor running="Running checks" :lines="[{ prompt: { branch: 'main' }, cmd: 'pnpm test' }, { parts: [['ok', 'ok']] }, { progress: 75, label: 'Pack', detail: '1.2 s' }, { blank: true }, { level: 'ok', text: 'Done' }]" />
      <J3CodeEditor model-value="const x = 42;" language="ts" label="clamp.ts" :rows="4" :active-line="1" :markers="{ 1: 'info' }" @save="(value: string) => value.length" />
      <J3EditorSearch model-value="radius" :count="12" :index="2" :modes="['Aa']" replace-text="border-radius" replace-open @replace="(text: string) => text.length" />
      <J3LogViewer :height="120" :follow="false" :items="[{ id: 1, level: 'info', text: '19:01:12  Read design tokens' }, { id: 2, level: 'error', text: '19:01:13  Missing metadata' }]" @update:follow="(follow: boolean) => follow" />
      <J3JsonViewer label="order" :value="{ file: 'draft', count: 2 }" :expand-depth="2" copyable @select="(payload) => payload.path" />
      <J3SettingsPanel :sections="[{ id: 'privacy', label: 'Privacy', rows: [{ id: 'mask', title: 'Mask amounts', control: 'switch', value: true }] }]" :unsaved="1" @change="({ id, value }) => [id, value]" />
      <J3Diagnostics :items="[{ state: 'error', message: 'Missing label', file: 'App.vue', line: 12 }]" @select="(item) => item.file" />
      <J3Stat framed label="Components" :value="70" detail="+12%" />
      <J3StatList title="Treasury snapshot" :items="[{ label: 'Available cash', amount: 84240.5, currency: 'USD', kind: 'balance', code: true, group: 'liquidity' }, { label: 'Open items', value: '2 awaiting', tone: 'warn', group: 'ops' }]" />
      <J3DescriptionList :items="{ Commit: 'cd721daf', Status: '✓ verified' }" selectable="all">
        <template #value="{ item }">{{ item.value }}</template>
      </J3DescriptionList>
      <J3Chart label="Daily orders" type="bar" :height="130" :items="[{ label: 'Mon', value: 14 }, { label: 'Tue', value: 27 }]" @select="(_item, index: number, seriesIndex: number) => index + seriesIndex" />
      <J3List :items="[{ id: 'a', label: 'Default', meta: 'Active' }]" sortable />
      <J3ListRow title="Order R14" meta="18 labels" value="$84" interactive />
      <J3ActivityRow title="Packing list" meta="Last sync" time="14:25" state="ok" />
      <J3Sparkline label="Orders" type="bar" color="gold" :items="[4, 8, 6, 10]" @select="(_item, index: number, seriesIndex: number) => index + seriesIndex" @retry="() => undefined" />
      <J3StackBar label="Capacity" :items="[{ label: 'Photos', value: 48 }, { label: 'Logs', value: 26 }]" @select="(item) => item" />
      <J3Gauge label="Weekly compute" caption="Resets Thu 04:00" :value="73" :max="100" :marker="71" marker-label="Now · day 5 of 7" pace-warning="At this pace it runs out Wed 22:00" />
      <J3Latency label="Sync API" :value="148" :max="500" :items="[122, 135, 181, 115, 152, 142, 148]" />
      <J3Heatmap label="Deploys by hour" :items="[{ label: 'Mon 00:00', value: 4 }, { label: 'Tue 00:00', value: 9 }]" :columns="2" @select="(_item, index: number) => index" @retry="() => undefined" />
      <J3Funnel label="Order pipeline" :items="[{ label: 'Quoted', value: 240 }, { label: 'Delivered', value: 84 }]" @select="(item) => item.label" @retry="() => undefined" />
      <J3Gantt label="April schedule" :items="[{ label: 'Production', start: 3, end: 14, progress: 0.85, range: 'Apr 4–14' }]" :today="13" :max="30" @select="(item) => item.label" @retry="() => undefined" />
      <J3MilestoneTrack label="Container route" :items="[{ label: 'Factory · Shenzhen', planned: 'Apr 04', actual: 'Apr 04', state: 'ok' }]" @select="(item) => item.label" @retry="() => undefined" />
      <J3UptimeBar label="Dispatch API" :items="[{ label: 'Check #1', state: 'up', value: 120 }, { label: 'Check #2', state: 'degraded', value: 410 }]" @select="(item) => item.label" @retry="() => undefined" />
      <J3Graph label="Review handoffs" :height="280" :nodes="[{ id: 'plan', label: 'Planner', state: 'working', x: 0, y: 0 }, { id: 'review', label: 'Verifier', state: 'review', x: 300, y: 0 }]" :links="[{ id: 'r1', from: 'plan', to: 'review', label: 'Review' }]" model-value="plan" @select="(node) => node.id" />
      <J3NodeChip label="Verifier" role="Scout" model="Neon" state="review" density="compact" :selected="false" @select="() => undefined" />
      <J3Handoff label="Release relay" :stages="[{ id: 'plan', label: 'Planner', state: 'ok', time: '14:00' }, { id: 'build', label: 'Builder', state: 'working' }]" :handoffs="[{ id: 'h1', from: 'plan', to: 'build', items: [{ label: 'Brief', status: 'passed', value: 'v2' }, { label: 'Old notes', status: 'dropped', reason: 'Trimmed' }] }]" model-value="h1" view="relay" @select="(sel) => sel.id" />
      <J3FxRate base="USD" quote="CNY" :rate="7.2485" :bid="7.2473" :ask="7.2497" :change-pct="0.42" as-of="14:02" source="Interbank mid" :age-minutes="2" :sparkline="[7.21, 7.22, 7.2485]" @retry="() => undefined" />
      <J3FxConverter :amount="10000" from="USD" to="CNY" :rates="{ 'USD/CNY': 7.2485 }" :fee-pct="0.25" as-of="14:02" source="Desk quote" :age-minutes="3" @convert="(payload) => payload.converted" @retry="() => undefined" />
      <J3TimeRange model-value="1M" label="Time range" @update:model-value="(value: string | number) => value" @custom="() => undefined" />
      <J3BalanceHero label="Treasury balance" :amount="126480.5" currency="USD" :approx-amount="916793.9" approx-currency="CNY" :change="{ pct: 2.4, amount: 2960 }" :sparkline="[118200, 126480.5]" as-of="14:02" @privacy="(masked: boolean) => masked" @retry="() => undefined" />
      <J3AmountField :model-value="12500" currency="USD" label="Transfer amount" :max="50000" :quick-amounts="[2500, 10000]" @update:model-value="(value: number) => value" @update:currency="(code: string) => code" />
      <J3QuickActions sticky-mobile @select="(item) => item.id" />
      <J3AllocationSplit title="December settlement split" currency="USD" :items="[{ id: 'goods', label: 'Inventory goods', amount: 64200, color: 'money-in' }]" @select="(item) => item.label" @retry="() => undefined" />
      <J3CashFlow title="6-month cash flow" currency="USD" :periods="[{ label: 'Dec', in: 53400, out: 32700 }]" @select="(period) => period.label" @retry="() => undefined" />
      <J3Budget label="Monthly freight budget" period="Dec 2026 · day 14 of 31" :spent="13200" :limit="26000" currency="USD" :pace-pct="55" />
      <J3PnLCalendar month="Dec 2026" currency="USD" :start-offset="2" :days="[{ day: 1, amount: 1420 }, { day: 2, amount: -380 }]" @select="(day) => day.day" />
      <!-- C4 components (C4 coordinator). -->
      <J3MessageBubble sender="Ana" text="Please confirm." time="15:20" :reactions="['✓ 2']" @retry="() => undefined" />
      <J3MessageList :messages="[{ id: 1, day: 'Today', sender: 'Ana', text: 'Ships today.', time: '09:11' }]" :height="120" :unread-count="1" typing="Ana" />
      <J3ChatRow name="Lin · Yiwu supplier" time="10:31" preview="今天可以发货。" unread :count="2" pinned @select="() => undefined" @activate="() => undefined" />
      <J3Composer model-value="Las cajas salen hoy." label="Reply" state="draft" emoji attach camera voice @send="(text: string) => text.length" @attach="() => undefined" @record="() => undefined" />
    </J3Stack>
  </J3Provider>
</template>
`,
  );

  put(
    "src/App.vue",
    `<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Provider, J3Status } from "@j3w1/ui";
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
} from "@j3w1/ui/docs";
import GlobalUsage from "./GlobalUsage.vue";

const count = ref(0);
function onSave(): void {
  count.value += 1;
}
</script>

<template>
  <J3Provider locale="en" motion="reduce">
    <J3Button variant="primary" @click="onSave">Save proof ({{ count }})</J3Button>
    <J3ExampleFrame
      code='<J3Status state="ok" label="Delivered" />'
      playground="playground-j3status"
    >
      <J3Status state="ok" label="Delivered" />
    </J3ExampleFrame>
    <J3DocsSearch :items="[{ label: 'Tokens', group: 'Foundations' }]" title="Search docs" />
    <J3VersionSwitch label="5.0.0" :options="[{ id: 'current', label: '5.0 · current', checked: true }]" />
    <J3PageActions text="# Welcome" edit-href="https://github.com/j3w1/theme/edit/v5/README.md" playground="playground-j3status" />
    <J3DocsLayout>
      <template #navigation>Portlight</template>
      <J3Callout kind="tip" title="Track" text="Pin the container." />
      <J3DosAndDonts good="Use precise dates." bad="Avoid vague ETAs." />
      <J3ApiTable name="Shipment" :rows="[['reference', 'string', 'Public reference.']]" />
      <J3Pager :previous="{ id: 'start', label: 'Start' }" :next="{ id: 'api', label: 'API' }" />
      <template #outline><J3DocsOutline :items="[{ id: 'start', text: 'Start' }]" active="start" /></template>
    </J3DocsLayout>
    <div data-density="comfortable" data-test="comfortable-zone">
      <GlobalUsage />
    </div>
  </J3Provider>
</template>
`,
  );

  put(
    "src/main.ts",
    `import "@j3w1/ui/styles.css";
import { createApp } from "vue";
import J3w1UI from "@j3w1/ui";
import App from "./App.vue";

createApp(App).use(J3w1UI).mount("#app");
`,
  );

  put(
    "src/public-api.ts",
    `import type { J3Button, J3GridProps, J3IconProps, J3KbdProps, J3LayoutJustify, J3MatchProps, J3Provider, J3ProviderProps, J3StatusProps, J3ThumbnailProps, J3TooltipProps, J3PopoverProps, J3VirtualListProps } from "@j3w1/ui";
// C1 components: one import type statement each (C1 coordinator).
import type { J3ButtonProps, J3ButtonVariant } from "@j3w1/ui";
import type { J3FieldControl, J3FieldProps } from "@j3w1/ui";
import type { J3FieldsetProps } from "@j3w1/ui";
import type { J3CheckboxProps } from "@j3w1/ui";
import type { J3SwitchProps } from "@j3w1/ui";
import type { J3TextFieldProps, J3TextFieldType } from "@j3w1/ui";
import type { J3TextareaProps } from "@j3w1/ui";
import type { J3NumberFieldProps } from "@j3w1/ui";
import type { J3SearchFieldProps } from "@j3w1/ui";
import type { J3WizardProps, J3WizardStep } from "@j3w1/ui";
import type { J3ChoiceItem, J3RadioGroupProps } from "@j3w1/ui";
import type { J3SegmentedProps } from "@j3w1/ui";
import type { J3FileInputFile, J3FileInputProps } from "@j3w1/ui";
import type { J3CopyButtonProps, J3CopyButtonState } from "@j3w1/ui";
import type { J3ToggleButtonProps } from "@j3w1/ui";
import type { J3ButtonGroupProps } from "@j3w1/ui";
import type { J3SelectProps } from "@j3w1/ui";
import type { J3TimePickerMode, J3TimePickerOption, J3TimePickerProps } from "@j3w1/ui";
import type { J3RangeProps, J3RangeSliderProps, J3RangeTuple } from "@j3w1/ui";
import type { J3MultiselectProps } from "@j3w1/ui";
import type { J3TagInputEvents, J3TagInputMethods, J3TagInputProps } from "@j3w1/ui";
import type { J3InlineEditEvents, J3InlineEditMethods, J3InlineEditProps } from "@j3w1/ui";
import type { J3DatePicker, J3DatePickerEvents, J3DatePickerMethods, J3DatePickerProps, J3DateRangeDisabledDates, J3DateRangePreset, J3DateRangeValue, J3MonthPickerEvents, J3MonthPickerMethods, J3MonthPickerProps, J3MonthPickerValue, J3MonthPreset, J3MonthSpan } from "@j3w1/ui";
import type { J3FollowUpChoice, J3FollowUpPickerEvents, J3FollowUpPickerMethods, J3FollowUpPickerProps, J3FollowUpValue } from "@j3w1/ui";
import type { J3ColorFieldEvents, J3ColorFieldMethods, J3ColorFieldProps } from "@j3w1/ui";
import type { J3SplitButtonEvents, J3SplitButtonOption, J3SplitButtonProps, J3SplitButtonSlots, J3SplitButtonVariant } from "@j3w1/ui";
import type { J3IconButton, J3IconButtonProps } from "@j3w1/ui";
import type { J3LinkProps, J3RouteLocation } from "@j3w1/ui";
// C2 components: one import type statement each (C2 coordinator).
import type { J3TextKind, J3TextProps, J3TextTone } from "@j3w1/ui";
import type { J3RelativeTimeProps } from "@j3w1/ui";
import type { J3SkipLinkProps } from "@j3w1/ui";
import type { J3BreadcrumbItem, J3Breadcrumbs, J3BreadcrumbsProps, J3BreadcrumbsSlots } from "@j3w1/ui";
import type { J3SidebarNavGroup, J3SidebarNavItem, J3SidebarNavProps } from "@j3w1/ui";
import type { J3ProseElement, J3ProseProps } from "@j3w1/ui";
import type { J3SplitterProps } from "@j3w1/ui";
import type { J3PageProps } from "@j3w1/ui";
import type { J3PageHeaderLevel, J3PageHeaderProps } from "@j3w1/ui";
import type { J3CommandPaletteItem, J3CommandPaletteOption, J3CommandPaletteProps } from "@j3w1/ui";
import type { J3TabsItem, J3TabsOption, J3TabsProps } from "@j3w1/ui";
import { J3_APP_BAR_VERSION_KEY } from "@j3w1/ui";
import type { J3AppBarFit, J3AppBarProps, J3AppBarSlots, J3AppBarVersionContext } from "@j3w1/ui";
import type { J3WorkspaceSwitcherEvents, J3WorkspaceSwitcherItem, J3WorkspaceSwitcherProps, J3WorkspaceSwitcherSlots, J3WorkspaceSwitcherValue } from "@j3w1/ui";
import type { J3DisclosureProps, J3DisclosureVariant } from "@j3w1/ui";
import type { J3TreeItem, J3TreeOption, J3TreeProps } from "@j3w1/ui";
import type { J3MenuDivider, J3MenuEntry, J3MenuItem, J3MenuProps } from "@j3w1/ui";
import type { J3PanelProps } from "@j3w1/ui";
import type { J3CardProps } from "@j3w1/ui";
import type { J3DialogMethods, J3DialogProps, J3DialogWidth } from "@j3w1/ui";
import type { J3DrawerMethods, J3DrawerProps, J3DrawerSide } from "@j3w1/ui";
import type { J3DockPanelEvents, J3DockPanelMethods, J3DockPanelMode, J3DockPanelProps, J3DockPanelSide } from "@j3w1/ui";
import type { J3NavRailEvents, J3NavRailItem, J3NavRailMode, J3NavRailProps, J3NavRailValue } from "@j3w1/ui";
import type { J3ConfirmDialogEvents, J3ConfirmDialogMethods, J3ConfirmDialogProps } from "@j3w1/ui";
import type { J3PaginationEvents, J3PaginationProps } from "@j3w1/ui";
import type { J3ToolbarEvents, J3ToolbarItem, J3ToolbarOption, J3ToolbarProps } from "@j3w1/ui";
import type { J3HoverCardEvents, J3HoverCardMethods, J3HoverCardProps, J3HoverCardSlots } from "@j3w1/ui";
import type { J3Shortcut, J3ShortcutsDialogEvents, J3ShortcutsDialogProps } from "@j3w1/ui";
// C3 components: one import type statement each (C3 coordinator).
import type { J3BadgeProps, J3BadgeTone, J3BadgeVariant } from "@j3w1/ui";
import type { J3ChipProps, J3ChipTone, J3ChipVariant } from "@j3w1/ui";
import type { J3AvatarPresence, J3AvatarProps } from "@j3w1/ui";
import type { J3SkeletonProps } from "@j3w1/ui";
import type { J3LoadingIndicatorProps, J3LoadingIndicatorSize } from "@j3w1/ui";
import type { J3ProgressItem, J3ProgressProps } from "@j3w1/ui";
import type { J3RouteProgressProps, J3RouteProgressState } from "@j3w1/ui";
import {
  J3_PRIVACY_KEY,
  setPrivacyStorage,
  usePrivacyMode,
  type J3PrivacyMode,
  type J3PrivacyStorage,
  type J3PrivacyStorageInput,
} from "@j3w1/ui";
import type { J3MoneyChange, J3MoneyKind, J3MoneyProps, J3MoneySize } from "@j3w1/ui";
import type { J3CurrencyCoinProps } from "@j3w1/ui";
import type { J3EmptyStateProps } from "@j3w1/ui";
import type { J3ErrorStateProps } from "@j3w1/ui";
import type { J3WaitStateProps } from "@j3w1/ui";
import type { J3StatProps, J3StatTone } from "@j3w1/ui";
import type { J3StatListItem, J3StatListProps, J3StatListTone } from "@j3w1/ui";
import type { J3DescriptionListItem, J3DescriptionListProps } from "@j3w1/ui";
import type { J3TimelineItem, J3TimelineNodeState, J3TimelineProps, J3TimelineSlots } from "@j3w1/ui";
import type { J3BoardColumn, J3BoardEvents, J3BoardMovePayload, J3BoardProps, J3BoardTask } from "@j3w1/ui";
import type { J3AlertProps, J3BannerProps, J3MessageEvents, J3MessageSlots, J3MessageState, J3MessageTone, J3ToastProps } from "@j3w1/ui";
import type { J3ChartItem, J3ChartProps, J3ChartType } from "@j3w1/ui";
import type { J3ListProps, J3ListReorderPayload } from "@j3w1/ui";
import type { J3ListRowProps } from "@j3w1/ui";
import type { J3ActivityRowProps } from "@j3w1/ui";
import type { J3SparklineEvents, J3SparklineProps, J3SparklineType } from "@j3w1/ui";
import type { J3GaugeItem, J3GaugeProps, J3GaugeTone, J3LatencyProps, J3StackBarItem, J3StackBarProps } from "@j3w1/ui";
import type {
  J3FunnelEvents,
  J3FunnelItem,
  J3FunnelProps,
  J3GanttEvents,
  J3GanttItem,
  J3GanttProps,
  J3HeatmapEvents,
  J3HeatmapItem,
  J3HeatmapProps,
  J3MilestoneTrackEvents,
  J3MilestoneTrackItem,
  J3MilestoneTrackProps,
  J3UptimeBarEvents,
  J3UptimeBarItem,
  J3UptimeBarProps,
  J3UptimeBarState,
} from "@j3w1/ui";
import type { J3DataTableEvents, J3DataTableProps, J3FilterBarEvents, J3FilterBarProps, J3TableColumn, J3TableEvents, J3TableProps, J3TableRow, J3TableSort, J3TableSortDirection } from "@j3w1/ui";
import type { J3BalanceHeroEvents, J3BalanceHeroProps, J3BalanceHeroSlots } from "@j3w1/ui";
import type { J3AmountFieldEvents, J3AmountFieldMethods, J3AmountFieldProps } from "@j3w1/ui";
import type { J3QuickActionItem, J3QuickActionsEvents, J3QuickActionsProps, J3QuickActionTone } from "@j3w1/ui";
import type { J3GraphDensity, J3GraphGroup, J3GraphLink, J3GraphMethods, J3GraphNode, J3GraphProps, J3HandoffEvents, J3HandoffItem, J3HandoffMethods, J3HandoffProps, J3HandoffStage, J3HandoffStep, J3NodeChipProps } from "@j3w1/ui";
// C5 components: one import type statement each (C5 coordinator).
import { registerMarks, type J3MarkInput, type J3PlatformMarkProps } from "@j3w1/ui";
import type { J3BarcodeError, J3BarcodeLabelKind, J3BarcodeLabelMethods, J3BarcodeLabelProps, J3BarcodeLanguage, J3BarcodeSymbology } from "@j3w1/ui";
import type { J3DocumentCardProps, J3DocumentCardView, J3DocumentGalleryBulkPayload, J3DocumentGalleryItem, J3DocumentGalleryProps } from "@j3w1/ui";
import type { J3DocumentViewerBlock, J3DocumentViewerEvents, J3DocumentViewerPage, J3DocumentViewerProps } from "@j3w1/ui";
import { readPdfPages, type J3PdfReadOptions } from "@j3w1/ui/documents";
import type { J3Sheet, J3SheetRange, J3SheetSelection, J3SheetValue, J3SheetViewerProps } from "@j3w1/ui";
import type { J3FileBrowserEvents, J3FileBrowserProps, J3FileBrowserRow, J3FileBrowserRowKind, J3FileBrowserTimeUnit } from "@j3w1/ui";
import type { J3ImageViewerEvents, J3ImageViewerItem, J3ImageViewerProps, J3LightboxEvents, J3LightboxProps } from "@j3w1/ui";
import type { J3RemoteFrameDevice, J3RemoteFrameEvents, J3RemoteFrameProps, J3RemoteFrameQuality, J3RemoteFrameSlots, J3RemoteFrameState } from "@j3w1/ui";
import type { J3TextViewerEvents, J3TextViewerProps, J3TextViewerSlots } from "@j3w1/ui";
// C6 components: one import type statement each (C5/C6 coordinator).
import type { J3CodeEvents, J3CodeProps, J3CodeSlots, J3CodeTab } from "@j3w1/ui";
import type { J3DiffLine, J3DiffLineKind, J3DiffViewProps } from "@j3w1/ui";
import type { J3TerminalLine, J3TerminalProps, J3TerminalTone } from "@j3w1/ui";
import type { J3CodeEditorMarker, J3CodeEditorMarkers, J3CodeEditorProps } from "@j3w1/ui";
import type { J3EditorSearchMode, J3EditorSearchProps } from "@j3w1/ui";
import type { J3LogLevel, J3LogViewerItem, J3LogViewerProps } from "@j3w1/ui";
import type { J3JsonSelectPayload, J3JsonViewerProps } from "@j3w1/ui";
import type { J3DiagnosticItem, J3DiagnosticsProps, J3DiagnosticState } from "@j3w1/ui";
import type { J3SettingsAction, J3SettingsChange, J3SettingsPanelProps, J3SettingsRow, J3SettingsSection } from "@j3w1/ui";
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
  type J3ApiTableProps,
  type J3ApiTableRow,
  type J3CalloutKind,
  type J3CalloutProps,
  type J3DocsLayoutProps,
  type J3DocsOutlineItem,
  type J3DocsOutlineProps,
  type J3DosAndDontsProps,
  type J3PagerLink,
  type J3PagerProps,
  type J3DocsSearchEvents,
  type J3DocsSearchProps,
  type J3DocsSearchSlots,
  type J3ExampleFrameEvents,
  type J3ExampleFrameProps,
  type J3ExampleFrameSlots,
  type J3PageActionsEvents,
  type J3PageActionsProps,
  type J3PageActionsSlots,
  type J3VersionOption,
  type J3VersionOptionObject,
  type J3VersionSwitchEvents,
  type J3VersionSwitchProps,
  type J3VersionSwitchSlots,
} from "@j3w1/ui/docs";
// C4 components: one import type statement each (C4 coordinator).
import type { J3MessageBubbleProps, J3MessageBubbleState, J3MessagePosition } from "@j3w1/ui";
import type { J3MessageItem, J3MessageListProps } from "@j3w1/ui";
import type { J3ChatRowDelivery, J3ChatRowEvents, J3ChatRowMedia, J3ChatRowProps, J3ChatRowSlots } from "@j3w1/ui";
import type { J3ComposerEvents, J3ComposerMethods, J3ComposerProps, J3ComposerSlots, J3ComposerState } from "@j3w1/ui";

declare module "@j3w1/ui" {
  interface J3ProviderProps {
    readonly fixtureExtension?: string;
  }
}

export const augmentedProps: J3ProviderProps = { fixtureExtension: "consumer" };
export const iconProps: J3IconProps = { name: "save", brand: true };
export const gridProps: J3GridProps = { columns: "200px 1fr", min: 160, justify: "space-between" };
export const listProps: J3VirtualListProps = { items: [{ id: 1, label: "One" }], itemHeight: 26, itemKey: (_item, index) => index };
export const kbdProps: J3KbdProps = { variant: "lit", pressed: true };
export const matchProps: J3MatchProps = { text: 4471, query: "447" };
export const statusProps: J3StatusProps = { state: "warn", tone: "violet", variant: "solid", count: 2 };
// @ts-expect-error J3Match needs its text.
export const missingText: J3MatchProps = { query: "cafe" };
// @ts-expect-error J3Status states are a closed list.
export const unknownState: J3StatusProps = { state: "sleeping" };
// @ts-expect-error J3VirtualList needs its items.
export const missingItems: J3VirtualListProps = { itemHeight: 26 };
export const thumbnailProps: J3ThumbnailProps = { src: "/scan.png", alt: "Scan", fit: "contain", state: "failed" };
// @ts-expect-error J3Thumbnail fits by cover or contain only.
export const stretched: J3ThumbnailProps = { src: "/scan.png", fit: "fill" };
export const tooltipProps: J3TooltipProps = { text: "Copied", shortcut: "C", open: true };
// @ts-expect-error J3Tooltip text is a string.
export const richTip: J3TooltipProps = { text: 42 };
export const popoverProps: J3PopoverProps = { label: "Details", open: undefined, disabled: false };
// @ts-expect-error J3Popover open is a boolean.
export const openText: J3PopoverProps = { open: "yes" };
// C1 components: props checks (C1 coordinator).
export const buttonProps: J3ButtonProps = { variant: "danger", type: "submit", loading: true, icon: "trash", disabled: false, selectable: false };
export const buttonLevels: J3ButtonVariant[] = ["primary", "secondary", "tertiary", "danger"];
// @ts-expect-error J3Button levels are a closed list; v1.38's internal ghost is tertiary.
export const ghostButton: J3ButtonProps = { variant: "ghost" };
// @ts-expect-error J3Button loading is a boolean.
export const loadingText: J3ButtonProps = { loading: "yes" };
export function focusButton(button: InstanceType<typeof J3Button>) {
  button.focus();
}
export const fieldProps: J3FieldProps = { label: "Tag", hint: "Pushed with the release.", error: "", required: true, disabled: false, count: 6, max: 40 };
export const fieldControl: J3FieldControl = { id: "v-0", labelId: "v-0-label", describedBy: undefined, invalid: false, required: true, disabled: false };
// @ts-expect-error J3Field needs its label.
export const unlabelled: J3FieldProps = { hint: "Pushed with the release." };
export const fieldsetProps: J3FieldsetProps = { legend: "Release target", disabled: true };
// @ts-expect-error J3Fieldset disabled is a boolean.
export const lockedText: J3FieldsetProps = { legend: "Release target", disabled: "yes" };
export const checkboxProps: J3CheckboxProps = { modelValue: true, indeterminate: false, label: "Wrap long lines", disabled: false, readonly: false, required: true, error: "" };
// @ts-expect-error J3Checkbox's v-model is a boolean.
export const checkedText: J3CheckboxProps = { modelValue: "yes" };
export const switchProps: J3SwitchProps = { modelValue: false, label: "Auto-save", disabled: false, loading: true };
// @ts-expect-error J3Switch has no busy prop; loading is its name, as on v1.38, J3Button and J3TextField.
export const busySwitch: J3SwitchProps = { busy: true };
export const textFieldType: J3TextFieldType = "email";
export const textFieldProps: J3TextFieldProps = { modelValue: "theme", label: "Repository", type: "url", placeholder: "name", readonly: false, disabled: false, required: true, clearable: true, loading: false, error: "" };
// @ts-expect-error J3TextField takes text types only; numbers have J3NumberField.
export const numberType: J3TextFieldProps = { type: "number" };
export const textareaProps: J3TextareaProps = { modelValue: "", label: "Notes", rows: 4, maxLength: 500, lang: "en", readonly: false, disabled: false, required: false, error: "" };
// @ts-expect-error J3Textarea rows is a number.
export const rowsText: J3TextareaProps = { rows: "4" };
export const numberFieldProps: J3NumberFieldProps = { modelValue: 5, label: "Workers", min: 0, max: 10, step: 1, readonly: false, disabled: false, required: false, error: "" };
// @ts-expect-error J3NumberField needs min and max.
export const numberFieldUnbounded: J3NumberFieldProps = { modelValue: 5, label: "Workers" };
// @ts-expect-error J3NumberField's v-model is a number.
export const numberFieldText: J3NumberFieldProps = { modelValue: "5", min: 0, max: 10 };
export const searchFieldProps: J3SearchFieldProps = { modelValue: "red", label: "Search tokens", placeholder: "Find a token", readonly: false, disabled: false, required: false, loading: true, count: 12, error: "" };
// @ts-expect-error J3SearchField count is a number.
export const searchCountText: J3SearchFieldProps = { count: "12" };
export const wizardSteps: J3WizardStep[] = ["Prepare", { label: "Verify" }];
export const wizardProps: J3WizardProps = { steps: wizardSteps, modelValue: 0, busy: true, finishLabel: "Publish" };
// @ts-expect-error J3Wizard uses a zero-based numeric step index.
export const badWizardIndex: J3WizardProps = { steps: wizardSteps, modelValue: "Verify" };
// @ts-expect-error J3Wizard requires steps even when the index defaults to zero.
export const missingWizardSteps: J3WizardProps = {};
export const radioGroupProps: J3RadioGroupProps = { modelValue: "now", items: ["now", { label: "Later", value: 2, disabled: true }], legend: "Publish", hint: "Choose one.", error: "", orientation: "vertical", disabled: false, required: true };
// @ts-expect-error J3RadioGroup orientation is vertical or horizontal.
export const diagonal: J3RadioGroupProps = { orientation: "diagonal" };
export const segmentedProps: J3SegmentedProps = { modelValue: 1, label: "View", items: [1, { label: "Open", value: "open", count: 12 }], disabled: false };
// @ts-expect-error J3Segmented has no error of its own; a J3Field's error marks it invalid.
export const segmentedError: J3SegmentedProps = { error: "Pick one." };
export const upload: J3FileInputFile = Object.assign(new File([], "notes.md"), { progress: 50 });
export const fileInputProps: J3FileInputProps = { label: "Notes", modelValue: [upload], accept: ".md", multiple: true, maxFiles: 3, maxBytes: 1024, compact: false, required: true };
// @ts-expect-error File names alone are not files.
export const badUpload: J3FileInputProps = { modelValue: ["notes.md"] };
export const copyState: J3CopyButtonState = "error";
export const copyProps: J3CopyButtonProps = { value: 0, text: "build", label: "Copy", showLabel: true, disabled: false, state: copyState, selectable: "all" };
// @ts-expect-error The copy result is a closed list.
export const invalidCopyState: J3CopyButtonProps = { state: "pending" };
export const toggleProps: J3ToggleButtonProps = { modelValue: true, icon: "save", variant: "secondary", label: "Check", selectable: false, disabled: false, loading: true };
export const groupProps: J3ButtonGroupProps = { label: "History", selectable: "all" };
// @ts-expect-error The pressed state is boolean.
export const toggleText: J3ToggleButtonProps = { modelValue: "true" };
// @ts-expect-error Groups take a text label.
export const groupNumber: J3ButtonGroupProps = { label: 1 };
export const selectProps: J3SelectProps<number> = { label: "Supplier", options: [{ label: "Lin", value: 1 }], modelValue: 1, searchable: true, open: false };
// @ts-expect-error A numeric selection cannot be a string.
export const selectText: J3SelectProps<number> = { modelValue: "Lin" };
export const timePickerMode: J3TimePickerMode = "range";
export const timePickerOption: J3TimePickerOption = { value: "30m", label: "30 min" };
export const timePickerProps: J3TimePickerProps = {
  modelValue: "14:15",
  mode: timePickerMode,
  use24h: true,
  minuteStep: 30,
  options: [timePickerOption],
  start: "22:00",
  end: "07:00",
  days: [1, 2, 3, 4, 5],
  showDays: true,
  label: "Quiet hours",
  disabled: false,
  readonly: false,
  required: false,
  error: "",
};
// @ts-expect-error J3TimePicker mode is a closed list.
export const badTimePickerMode: J3TimePickerProps = { mode: "clock" };
export const rangeProps: J3RangeProps = { modelValue: 40, label: "Preview volume", min: 0, max: 100, step: 5, unit: "%", readonly: false, disabled: false, required: false, error: "" };
// @ts-expect-error J3Range's v-model is a number.
export const rangeText: J3RangeProps = { modelValue: "40" };
export const rangeTuple: J3RangeTuple = [20, 45];
export const rangeSliderProps: J3RangeSliderProps = { modelValue: rangeTuple, label: "Reply delay", min: 0, max: 100, step: 5, unit: "s", readonly: false, disabled: false, required: false, error: "" };
// @ts-expect-error J3RangeSlider's v-model is a two-number tuple.
export const rangeSliderScalar: J3RangeSliderProps = { modelValue: 40 };
export const multiProps: J3MultiselectProps<number> = { options: [{ label: "Lin", value: 1 }], modelValue: [1] };
// @ts-expect-error The multiple chooser requires an array.
export const multiScalar: J3MultiselectProps<number> = { modelValue: 1 };
export const tagInputProps: J3TagInputProps = { label: "Labels", modelValue: ["Review"], placeholder: "Add", suggestions: ["tokens"], disabled: false, readonly: false, required: true, error: "" };
export type TagInputCheck = [J3TagInputEvents, J3TagInputMethods];
// @ts-expect-error J3TagInput takes an array of string tags.
export const tagInputString: J3TagInputProps = { modelValue: "Review" };
export const inlineEditProps: J3InlineEditProps = { label: "Name", modelValue: "Release", origin: "Workspace", required: true, maxLength: 16, lang: "en", editing: false, disabled: false, readonly: false, error: "" };
export type InlineEditCheck = [J3InlineEditEvents, J3InlineEditMethods];
// @ts-expect-error J3InlineEdit maxLength is a number.
export const inlineEditMaxText: J3InlineEditProps = { maxLength: "16" };
export const datePickerProps: J3DatePickerProps = {
  modelValue: "2026-12-12",
  label: "Release window",
  placeholder: "All",
  min: "2026-12-01",
  max: "2026-12-31",
  time: "08:30",
  disabled: false,
  readonly: false,
  required: false,
  error: "",
};
export const datePickerFocus: J3DatePickerMethods["focus"] = () => undefined;
export const datePickerEvents: J3DatePickerEvents["validity"] = [true];
export type DatePickerInstanceCheck = InstanceType<typeof J3DatePicker>;
export const datePickerRangeProps: J3DatePickerProps<true> = {
  range: true,
  modelValue: { start: "2026-12-10", end: "2026-12-14" },
  label: "Reporting period",
  min: "2026-12-01",
  max: "2026-12-31",
  maxSpan: 14,
};
export type DateRangeTypesCheck = [J3DateRangeValue, J3DateRangeDisabledDates, J3DateRangePreset];
export const monthPickerProps: J3MonthPickerProps = {
  modelValue: ["2026-11", "2026-12"],
  mode: "multiple",
  label: "Billing months",
  min: "2026-01",
  max: "2026-12",
};
export type MonthPickerCheck = [J3MonthPickerEvents, J3MonthPickerMethods, J3MonthPickerValue, J3MonthPreset, J3MonthSpan];
// @ts-expect-error J3DatePicker modelValue is an ISO date string.
export const badDatePickerModel: J3DatePickerProps = { modelValue: 20261212 };
export const followUpPickerProps: J3FollowUpPickerProps = {
  modelValue: { date: "2026-12-14", time: "09:00" },
  label: "Follow-up",
  placeholder: "Set follow-up",
  variant: "field",
  dateOnly: false,
  now: "2026-12-13T10:00",
  timeZone: "Asia/Shanghai",
  workingDays: [1, 2, 3, 4, 5],
  pastChoices: "hide",
  min: "2026-12-13",
  max: "2026-12-31",
  use24h: true,
  minuteStep: 30,
};
export const followUpChoice: J3FollowUpChoice = { id: "later", label: "Later today", date: "2026-12-13", time: "17:00" };
export const followUpFocus: J3FollowUpPickerMethods["focus"] = () => undefined;
export const followUpEvents: J3FollowUpPickerEvents["change"] = [null];
// @ts-expect-error J3FollowUpPicker modelValue is a J3FollowUpValue object or null.
export const badFollowUpModel: J3FollowUpPickerProps = { modelValue: "2026-12-14" };
export const colorFieldProps: J3ColorFieldProps = { modelValue: "#f73f35", label: "Series colour", placeholder: "#rrggbb", colors: ["#f73f35", "#000000"], opacity: true, swatchesOnly: false, names: { "#f73f35": "Red" }, disabled: false, readonly: false, required: false, error: "" };
export type ColorFieldCheck = [J3ColorFieldEvents, J3ColorFieldMethods];
export const colorFieldUpdateUnset: J3ColorFieldEvents["update:modelValue"] = [undefined];
// @ts-expect-error J3ColorField's v-model is a hex string.
export const colorFieldNumber: J3ColorFieldProps = { modelValue: 0xff0000 };
export const splitButtonVariant: J3SplitButtonVariant = "outline";
export const splitButtonOption: J3SplitButtonOption = { label: "Full history", icon: "rotate" };
export const splitButtonProps: J3SplitButtonProps = { label: "Sync now", options: ["From a date", splitButtonOption], loading: false, disabled: false, icon: "play", iconOnly: false, variant: splitButtonVariant, open: false, selectable: false };
export type SplitButtonCheck = [J3SplitButtonEvents, J3SplitButtonSlots];
// @ts-expect-error J3SplitButton variant is a closed list.
export const badSplitButtonVariant: J3SplitButtonProps = { variant: "secondary" };
export const iconButtonProps: J3IconButtonProps = { label: "Refresh", icon: "reset", variant: "secondary", type: "button", loading: false, disabled: false, selectable: false };
// @ts-expect-error J3IconButton needs its label, its accessible name.
export const unnamedIconButton: J3IconButtonProps = { icon: "reset" };
// @ts-expect-error J3IconButton levels are J3Button's; v1.38's ghost is tertiary.
export const ghostIconButton: J3IconButtonProps = { label: "Refresh", variant: "ghost" };
export function focusIconButton(button: InstanceType<typeof J3IconButton>) {
  button.focus();
}
export const linkRoute: J3RouteLocation = { name: "tokens" };
export const linkProps: J3LinkProps = { href: "https://github.com/j3w1/theme", to: linkRoute, label: "Theme", external: true, disabled: false, selectable: "all" };
// @ts-expect-error J3Link disabled is a boolean.
export const lockedLink: J3LinkProps = { href: "/archive", disabled: "yes" };
// C2 components: props checks (C2 coordinator).
export const textKind: J3TextKind = "small";
export const textTone: J3TextTone = "violet";
export const textProps: J3TextProps = { text: 1280.5, kind: "h3", tone: "failed", truncate: true, lang: "zh" };
// @ts-expect-error J3Text kinds are a closed list.
export const textDiv: J3TextProps = { kind: "div" };
// @ts-expect-error J3Text tones are a closed list.
export const textRed: J3TextProps = { tone: "red" };
export const relativeTimeProps: J3RelativeTimeProps = { time: "2026-01-01T00:00:00Z", selectable: false };
// @ts-expect-error J3RelativeTime needs its time.
export const missingTime: J3RelativeTimeProps = {};
export const skipLinkProps: J3SkipLinkProps = { href: "#main", label: "Skip to content", selectable: false };
// @ts-expect-error J3SkipLink's label is text, not a node.
export const skipLinkNode: J3SkipLinkProps = { label: 1 };
export const breadcrumbItems: J3BreadcrumbItem[] = ["Home", { label: "Projects", href: "/projects" }, { label: "Docs", to: { name: "docs" } }, { hidden: ["Parts", { label: "Inputs", href: "/inputs" }] }, { label: "Theme" }];
export const breadcrumbsProps: J3BreadcrumbsProps = { items: breadcrumbItems, selectable: "all" };
// @ts-expect-error J3Breadcrumbs needs its items.
export const breadcrumbsEmpty: J3BreadcrumbsProps = {};
export const breadcrumbsSlots: J3BreadcrumbsSlots = { item: ({ item }) => (typeof item === "string" ? item : item.label) };
export function renderBreadcrumbsItemSlot(breadcrumbs: InstanceType<typeof J3Breadcrumbs>) {
  const valid = breadcrumbs.$slots.item?.({ item: breadcrumbItems[0] });
  // @ts-expect-error J3Breadcrumbs item slot payload only accepts { item: J3BreadcrumbItem }.
  const misspelled = breadcrumbs.$slots.item?.({ itme: breadcrumbItems[0] });
  return [valid, misspelled];
}
interface ConsumerRouteLocationPath { path: string; query?: Record<string, string | null | undefined>; hash?: string; replace?: boolean; }
interface ConsumerRouteLocationNamed { name?: string | symbol; params?: Record<string, string | number>; path?: undefined; query?: Record<string, string | null | undefined>; hash?: string; }
type ConsumerRouteLocationRaw = string | ConsumerRouteLocationPath | ConsumerRouteLocationNamed;
const consumerRouteLoc: ConsumerRouteLocationRaw = { name: "audit", params: { id: 1 } };
export const sidebarItems: J3SidebarNavItem[] = ["Overview", { label: "Releases", value: 3, href: "/releases", icon: "folder", count: 3 }, { label: "Audit", to: consumerRouteLoc }, { label: "Billing", disabled: true }];
export const sidebarGroups: J3SidebarNavGroup[] = [{ id: "work", label: "Work", open: true, items: [{ caption: "Today" }, ...sidebarItems, { id: "more", label: "More", items: ["Archive"] }] }];
export const sidebarProps: J3SidebarNavProps = { label: "Workspace", groups: sidebarGroups, modelValue: 3, scrollKey: "app/sidebar" };
// @ts-expect-error A J3SidebarNav group needs its stable id.
export const unkeyedGroup: J3SidebarNavGroup = { label: "Work", items: [] };
// @ts-expect-error J3SidebarNav scrollKey is a string.
export const numericKey: J3SidebarNavProps = { scrollKey: 1 };
export const proseElement: J3ProseElement = "aside";
export const proseProps: J3ProseProps = { markdown: "# Notes", compact: true, copyable: true, as: proseElement, selectable: "all" };
// @ts-expect-error J3Prose renders only article, section, div, aside or main.
export const proseScript: J3ProseProps = { as: "script" };
// @ts-expect-error J3Prose markdown is a string.
export const proseNode: J3ProseProps = { markdown: { innerHTML: "<b>x</b>" } };
export const splitterProps: J3SplitterProps = { modelValue: 45, min: 25, max: 70, label: "Resize order list", stack: true };
// @ts-expect-error J3Splitter takes its share as a number of percent.
export const splitterText: J3SplitterProps = { modelValue: "45%" };
export const pageProps: J3PageProps = { title: "Batch review", description: "5 orders", count: 5, compact: false, height: "50vh" };
// @ts-expect-error J3Page height is pixels or a CSS length, never a boolean.
export const pageHeight: J3PageProps = { height: true };
export const pageHeaderLevel: J3PageHeaderLevel = 3;
export const pageHeaderProps: J3PageHeaderProps = { title: "Shipments", description: "8 in transit", count: 8, level: 2 };
// @ts-expect-error J3PageHeader draws heading levels 1 to 6.
export const pageHeaderDeep: J3PageHeaderProps = { level: 7 };
export const commandPaletteOption: J3CommandPaletteOption = { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] };
export const commandPaletteItems: J3CommandPaletteItem[] = ["Plain", commandPaletteOption];
export const commandPaletteProps: J3CommandPaletteProps = { open: false, title: "Commands", items: commandPaletteItems, selectable: true };
// @ts-expect-error J3CommandPalette open is a boolean.
export const badCommandPaletteOpen: J3CommandPaletteProps = { open: "yes" };
export const tabsOption: J3TabsOption = { label: "General", value: "gen", icon: "forms", platform: "wechat", count: 3, disabled: false };
export const tabsItem: J3TabsItem = tabsOption;
export const tabsProps: J3TabsProps = { label: "Settings", items: ["Overview", tabsItem], modelValue: "gen", disabled: false, selectable: false };
// @ts-expect-error J3Tabs disabled is a boolean.
export const badTabsDisabled: J3TabsProps = { disabled: "yes" };
export const appBarVersionKey = J3_APP_BAR_VERSION_KEY;
export const appBarFit: J3AppBarFit = "compact";
export const appBarProps: J3AppBarProps = { brand: "j3w1 / app", bottomTabs: true, version: "theme 4.0.0 · Dev v4.0", appVersion: "Dev v4.0", selectable: false };
export type AppBarSlotsCheck = J3AppBarSlots;
export type AppBarVersionContextCheck = J3AppBarVersionContext;
// @ts-expect-error J3AppBar bottomTabs is a boolean.
export const badAppBarBottomTabs: J3AppBarProps = { bottomTabs: "yes" };
export const workspaceValue: J3WorkspaceSwitcherValue = "work";
export const workspaceItems: J3WorkspaceSwitcherItem<"work" | "trade">[] = [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade", disabled: true }];
export const workspaceProps: J3WorkspaceSwitcherProps<"work" | "trade"> = { label: "Workspace", items: workspaceItems, modelValue: "work", disabled: false, selectable: false };
export type WorkspaceSwitcherCheck = [J3WorkspaceSwitcherEvents, J3WorkspaceSwitcherSlots];
// @ts-expect-error J3WorkspaceSwitcher keys are strings or numbers.
export const badWorkspaceProps: J3WorkspaceSwitcherProps = { modelValue: {} };
export const disclosureVariant: J3DisclosureVariant = "summary";
export const disclosureProps: J3DisclosureProps = { label: "Details", open: false, disabled: false, variant: disclosureVariant, summaryPrefix: "Included", summaryItems: ["a.txt", "b.txt"], previewCount: 3, selectable: true };
// @ts-expect-error J3Disclosure variant is "default" or "summary".
export const badDisclosureVariant: J3DisclosureProps = { variant: "card" };
export const treeOption: J3TreeOption = { id: "release", label: "Release notes", children: [{ id: "draft", label: "draft.md", disabled: false }] };
export const treeItem: J3TreeItem = treeOption;
export const treeProps: J3TreeProps = { label: "Evidence", items: [treeItem, "checks.json"], modelValue: "draft", expanded: ["release"], query: "draft", selectable: false };
// @ts-expect-error J3Tree expanded is a readonly array of string | number keys.
export const badTreeExpanded: J3TreeProps = { expanded: "release" };
export const menuDivider: J3MenuDivider = { divider: true };
export const menuItem: J3MenuItem = { label: "Rename", value: "rename", icon: "edit", keys: ["F2"], disabled: false, danger: false };
export const menuEntries: J3MenuEntry[] = [menuItem, "-", menuDivider, "Plain"];
export const menuProps: J3MenuProps = { label: "Actions", items: menuEntries, variant: "secondary", open: false, disabled: false };
// @ts-expect-error J3Menu needs its items.
export const missingMenuItems: J3MenuProps = { label: "Actions" };
// @ts-expect-error J3Menu variant follows J3Button levels.
export const badMenuVariant: J3MenuProps = { items: [], variant: "ghost" };
export const panelProps: J3PanelProps = { compact: true, height: "40vh", label: "Log", scrollKey: "log", count: 5 };
// @ts-expect-error J3Panel height is a number of pixels or a CSS length.
export const panelHeight: J3PanelProps = { height: true };
export const cardProps: J3CardProps = { href: "/shipments", loading: true, compact: false, count: "3 open" };
export const titledPanel: J3PanelProps = { title: "Packing list", description: "2 rows", count: 5 };
export const titledCard: J3CardProps = { title: "Delivery", description: "Window 14:00", count: 2 };
// @ts-expect-error J3Card's title is text.
export const cardTitle: J3CardProps = { title: 2 };
// @ts-expect-error J3Card loading is a boolean.
export const cardLoading: J3CardProps = { loading: "yes" };
export const dialogWidth: J3DialogWidth = "md";
export const dialogProps: J3DialogProps = { open: false, title: "Publish release?", width: dialogWidth, persistent: false, busy: false, fullscreenMobile: true, selectable: true };
// @ts-expect-error J3Dialog width is a closed list.
export const badDialogWidth: J3DialogProps = { width: "xl" };
export const drawerSide: J3DrawerSide = "left";
export const drawerProps: J3DrawerProps = { open: false, title: "Browse docs", side: drawerSide, width: "sm", persistent: false, busy: false, selectable: true };
// @ts-expect-error J3Drawer side is left or right only.
export const badDrawerSide: J3DrawerProps = { side: "top" };
export type DialogMethodsCheck = J3DialogMethods;
export type DrawerMethodsCheck = J3DrawerMethods;
export const dockPanelSide: J3DockPanelSide = "right";
export const dockPanelMode: J3DockPanelMode = "docked";
export const dockPanelProps: J3DockPanelProps = { open: true, title: "Inspector", side: dockPanelSide, width: 400, mode: dockPanelMode, railOffset: 76, persistent: false, selectable: true };
// @ts-expect-error J3DockPanel side is left or right only.
export const badDockPanelSide: J3DockPanelProps = { side: "bottom" };
export const dockPanelEvents: J3DockPanelEvents = { "update:open": [false] };
export type DockPanelMethodsCheck = J3DockPanelMethods;
export const navRailMode: J3NavRailMode = "wide";
export const navRailValue: J3NavRailValue = "home";
export const navRailItem: J3NavRailItem = { id: "home", label: "Home", icon: "home", badge: 2 };
export const navRailProps: J3NavRailProps = { items: [navRailItem], utilityItems: [], modelValue: navRailValue, label: "Workspace", mode: navRailMode, selectable: false };
// @ts-expect-error J3NavRail mode is a closed list.
export const badNavRailMode: J3NavRailProps = { mode: "floating" };
export const navRailEvents: J3NavRailEvents = { "update:modelValue": ["home"], select: [navRailItem] };
export const confirmDialogProps: J3ConfirmDialogProps = { open: false, title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete draft", cancel: "Keep editing", danger: true, loading: false, width: "sm", persistent: false, selectable: true };
// @ts-expect-error J3ConfirmDialog width is a closed list.
export const badConfirmDialogWidth: J3ConfirmDialogProps = { width: "xl" };
export const confirmDialogEvents: J3ConfirmDialogEvents = { "update:open": [false], confirm: [], cancel: [] };
export type ConfirmDialogMethodsCheck = J3ConfirmDialogMethods;
export const paginationProps: J3PaginationProps = { modelValue: 2, pages: 6, more: false, selectable: false };
// @ts-expect-error J3Pagination pages is a number.
export const badPaginationPages: J3PaginationProps = { pages: "6" };
export const toolbarOption: J3ToolbarOption = { label: "Save", value: "save", loading: true, icon: "save", count: 3 };
export const toolbarItem: J3ToolbarItem = toolbarOption;
export const toolbarProps: J3ToolbarProps = { label: "Layout", items: ["List", toolbarItem], modelValue: "List", disabled: false, selectable: false };
// @ts-expect-error J3Toolbar disabled is a boolean.
export const badToolbarDisabled: J3ToolbarProps = { disabled: "yes" };
export type PaginationEventsCheck = J3PaginationEvents;
export type ToolbarEventsCheck = J3ToolbarEvents;
export const hoverCardProps: J3HoverCardProps = { label: "Token accent", delay: 300, width: 300, maxWidth: 420, disabled: false, open: false, selectable: true };
export const hoverCardEvents: J3HoverCardEvents = { "update:open": [true] };
export const hoverCardSlots: J3HoverCardSlots = {};
export const hoverCardMethods: J3HoverCardMethods = { show() {}, hide() {} };
// @ts-expect-error J3HoverCard delay is a number.
export const hoverCardDelay: J3HoverCardProps = { delay: "300ms" };
export const shortcut: J3Shortcut = { label: "Save", keys: ["Ctrl", "S"] };
export const shortcutsDialogProps: J3ShortcutsDialogProps = { open: false, title: "Shortcuts", items: [shortcut], width: "sm", persistent: false, selectable: true };
// @ts-expect-error J3ShortcutsDialog lists one entry per key, not one string.
export const badShortcutKeys: J3ShortcutsDialogProps = { items: [{ label: "Save", keys: "Ctrl+S" }] };
export type ShortcutsDialogEventsCheck = J3ShortcutsDialogEvents;
// C3 components: props checks (C3 coordinator).
export const popoverCountProps: J3PopoverProps = { label: "Filter", count: 8 };
export const badgeTone: J3BadgeTone = "action";
export const badgeVariant: J3BadgeVariant = "count";
export const badgeProps: J3BadgeProps = { label: 24, tone: "warning", variant: "count", removable: false, disabled: false, pressed: false };
// @ts-expect-error J3Badge tones are a closed list.
export const badgePurple: J3BadgeProps = { tone: "purple" };
export const chipTone: J3ChipTone = "violet";
export const chipVariant: J3ChipVariant = "unit";
export const chipProps: J3ChipProps = { label: "USD", tone: "bright", variant: "unit", removable: false, disabled: false, pressed: true };
// @ts-expect-error J3Chip variants are a closed list.
export const chipPill: J3ChipProps = { variant: "pill" };
export const avatarPresence: J3AvatarPresence = "online";
export const avatarProps: J3AvatarProps = { name: "Ana", src: "/ana.png", size: 32, presence: "away", selectable: false };
export const j3ListProps: J3ListProps = { items: [{ id: "1", label: "Default" }], empty: "None", sortable: true };
export const j3ListReorder: J3ListReorderPayload = { from: 0, to: 1, items: [] };
export const j3ListRowProps: J3ListRowProps = { title: "Order R14", meta: "Today", value: "$84", interactive: true, href: "/orders/14" };
export const j3ActivityRowProps: J3ActivityRowProps = { title: "Sync", time: "14:25", state: "failed", unread: true };
export const balanceHeroProps: J3BalanceHeroProps = { label: "Treasury balance", amount: 126480.5, currency: "USD", approxAmount: 916793.9, approxCurrency: "CNY", change: { pct: 2.4, amount: 2960 }, sparkline: [118200, 126480.5], asOf: "14:02", stale: false, loading: false, empty: false, error: "" };
export type BalanceHeroCheck = [J3BalanceHeroEvents, J3BalanceHeroSlots];
// @ts-expect-error J3BalanceHero amount is a number.
export const badBalanceHeroAmount: J3BalanceHeroProps = { amount: "126480.50" };
export const amountFieldProps: J3AmountFieldProps = { modelValue: 12500, currency: "USD", currencies: ["USD", "CNY"], label: "Transfer amount", hint: "Same-day", error: "", max: 50000, quickAmounts: [2500, 10000], disabled: false, readonly: false, required: false, loading: false };
export type AmountFieldCheck = [J3AmountFieldEvents, J3AmountFieldMethods];
// @ts-expect-error J3AmountField modelValue is a number.
export const badAmountFieldValue: J3AmountFieldProps = { modelValue: "12500" };
export const quickActionTone: J3QuickActionTone = "in";
export const quickActionItem: J3QuickActionItem = { id: "add", label: "Add", icon: "add", tone: quickActionTone, primary: false, disabled: false };
export const quickActionsProps: J3QuickActionsProps = { items: [quickActionItem], stickyMobile: true, disabled: false, label: "Quick actions" };
export type QuickActionsCheck = J3QuickActionsEvents;
// @ts-expect-error J3QuickActionItem tone is a closed list.
export const badQuickActionTone: J3QuickActionItem = { id: "x", label: "Bad", tone: "blue" };
// @ts-expect-error J3Avatar presence values are a closed list.
export const avatarIdle: J3AvatarProps = { presence: "idle" };
export const skeletonProps: J3SkeletonProps = { lines: 4, avatar: true, label: "Loading", selectable: false };
// @ts-expect-error J3Skeleton lines is a number.
export const skeletonLinesText: J3SkeletonProps = { lines: "four" };
export const loadingIndicatorSize: J3LoadingIndicatorSize = "sm";
export const loadingIndicatorProps: J3LoadingIndicatorProps = { label: "", size: "lg", selectable: true };
// @ts-expect-error J3LoadingIndicator sizes are a closed list.
export const loadingIndicatorHuge: J3LoadingIndicatorProps = { size: "xl" };
export const progressItem: J3ProgressItem = { id: "a", label: "index.js", state: "failed" };
export const progressProps: J3ProgressProps = { caption: "Packing", value: 68, max: 100, unit: "%", items: [progressItem], loadingText: "Working" };
// @ts-expect-error J3Progress value is a number.
export const progressStringValue: J3ProgressProps = { value: "68%" };
export const routeProgressState: J3RouteProgressState = "finish";
export const routeProgressProps: J3RouteProgressProps = { loading: true, state: "loading", label: "Opening", inline: true, progress: 54 };
// @ts-expect-error J3RouteProgress state is a closed list.
export const routeProgressBadState: J3RouteProgressProps = { state: "done" };
export const privacyKey = J3_PRIVACY_KEY;
export const privacyComposable: () => J3PrivacyMode = usePrivacyMode;
export const privacyStorageSetter: (storage: J3PrivacyStorageInput) => void = setPrivacyStorage;
export const privacyStorageShape: J3PrivacyStorage = { getItem: () => null, setItem: () => undefined };
export const moneySize: J3MoneySize = "hero";
export const moneyKind: J3MoneyKind = "balance";
export const moneyChange: J3MoneyChange = { pct: 2.4, amount: 1240, currency: "USD" };
export const moneyProps: J3MoneyProps = { amount: 1240, currency: "PEN", size: moneySize, kind: moneyKind, code: true, change: moneyChange, sparkline: [10, 20] };
// @ts-expect-error J3Money sizes are a closed list.
export const giantMoney: J3MoneyProps = { amount: 100, size: "xl" };
export const coinProps: J3CurrencyCoinProps = { code: "USD", quote: "CNY", size: 24, showCode: false };
// @ts-expect-error J3CurrencyCoin size is a number.
export const textCoinSize: J3CurrencyCoinProps = { code: "USD", size: "24px" };
export const emptyStateProps: J3EmptyStateProps = { title: "No documents", message: "Add one.", state: "idle", inline: false, retry: false, closable: false };
// @ts-expect-error J3EmptyState state is a closed list.
export const badEmptyState: J3EmptyStateProps = { state: "missing" };
export const errorStateProps: J3ErrorStateProps = { title: "Request failed", message: "Timed out.", state: "error", details: "504", retry: true, closable: true, inline: false, boundary: true };
// @ts-expect-error J3ErrorState retry is a boolean.
export const badErrorRetry: J3ErrorStateProps = { retry: "yes" };
// @ts-expect-error J3ErrorState boundary is a boolean.
export const badErrorBoundary: J3ErrorStateProps = { boundary: "yes" };
export const waitStateProps: J3WaitStateProps = { title: "Awaiting confirmation", message: "Reviewing.", state: "waiting", details: "step 2", retry: true, closable: true, inline: false };
// @ts-expect-error J3WaitState state is a closed list.
export const badWaitState: J3WaitStateProps = { state: "sleeping" };
export const statTone: J3StatTone = "warn";
export const statProps: J3StatProps = { label: "Components", value: 70, detail: "+12%", tone: statTone, framed: true, loading: false };
// @ts-expect-error J3Stat framed is a boolean.
export const badStatFramed: J3StatProps = { label: "Components", framed: "yes" };
export const statListTone: J3StatListTone = "warn";
export const statListItem: J3StatListItem = { label: "Cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity", tone: statListTone };
export const statListProps: J3StatListProps = { title: "Treasury snapshot", items: [statListItem], loading: false, empty: "No figures yet" };
// @ts-expect-error J3StatList tone is a closed list.
export const badStatListTone: J3StatListItem = { label: "Cash", value: "10", tone: "blue" };
export const descriptionListItem: J3DescriptionListItem = { label: "Commit", value: "cd721daf" };
export const descriptionListProps: J3DescriptionListProps = { items: [descriptionListItem], loading: false, selectable: "all" };
// @ts-expect-error J3DescriptionList loading is a boolean.
export const badDescriptionLoading: J3DescriptionListProps = { loading: "yes" };
export const timelineNode: J3TimelineNodeState = "current";
export const timelineItem: J3TimelineItem = { id: "verify", label: "Verifying", state: "info", stateLabel: "in review", meta: "Ana · 10:00", node: timelineNode, start: 8, end: 12 };
export const timelineProps: J3TimelineProps = { items: [timelineItem], current: "verify", day: false, progress: true, stepper: false, selectable: true };
export type TimelineSlots = J3TimelineSlots;
// @ts-expect-error J3Timeline node values are a closed list.
export const badTimelineNode: J3TimelineItem = { id: "x", label: "Bad", node: "complete" };
export const boardTask: J3BoardTask = { id: "Q14", label: "Inspect slow queries" };
export const boardColumn: J3BoardColumn = { label: "Queue", limit: 4, items: [boardTask] };
export const boardMove: J3BoardMovePayload = { item: boardTask, from: 0, to: 1 };
export const boardProps: J3BoardProps = { label: "Release work", columns: [boardColumn], disabled: false, selectable: true };
export type BoardEvents = J3BoardEvents;
// @ts-expect-error J3Board disabled is a boolean.
export const badBoardDisabled: J3BoardProps = { disabled: "yes" };
export const messageState: J3MessageState = "danger";
export const messageTone: J3MessageTone = "danger";
export type MessageCheck = [J3MessageEvents, J3MessageSlots];
export const alertProps: J3AlertProps = { title: "Unsaved changes.", message: "Draft stays local.", state: messageState, closable: true, details: "draft=local", retry: true, inline: false, selectable: true };
// @ts-expect-error J3Alert state is a closed list.
export const badAlertState: J3AlertProps = { state: "urgent" };
export const bannerProps: J3BannerProps = { title: "Read only", message: "Editing is paused.", state: "warning", closable: true, details: "lock=1", retry: false, inline: true };
// @ts-expect-error J3Banner closable is a boolean.
export const badBannerClosable: J3BannerProps = { closable: "yes" };
export const toastProps: J3ToastProps = { title: "Uploading tarball", state: "busy", progress: 68, duration: 3000, closable: true, retry: false };
// @ts-expect-error J3Toast progress is a number.
export const badToastProgress: J3ToastProps = { progress: "68%" };
// @ts-expect-error J3Toast duration is a number.
export const badToastDuration: J3ToastProps = { duration: "3000ms" };
export const chartType: J3ChartType = "bar";
export const chartItem: J3ChartItem = { label: "Mon", value: 14, series: 0 };
export const chartProps: J3ChartProps = { items: [chartItem], label: "Daily orders", type: chartType, height: 130, axis: true, track: false, loading: false };
// @ts-expect-error J3Chart type is a closed list.
export const badChartType: J3ChartProps = { type: "pie" };
export const sparklineType: J3SparklineType = "bar";
export const sparklineProps: J3SparklineProps = { items: [4, 8, 6, 10], label: "Orders", type: sparklineType, color: "gold", loading: false, error: "", selectable: true };
export type SparklineEventsCheck = J3SparklineEvents;
// @ts-expect-error J3Sparkline type is "line" or "bar" only.
export const badSparklineType: J3SparklineProps = { type: "donut" };
// @ts-expect-error J3Sparkline color is restricted to approved v5 colour role keys.
export const badSparklineColor: J3SparklineProps = { color: "blue" };
export const stackBarItem: J3StackBarItem = { label: "Photos", value: 48, color: "accent" };
export const stackBarProps: J3StackBarProps = { items: [stackBarItem], label: "Capacity", max: 100, empty: "No allocation yet", loading: false, selectable: true };
// @ts-expect-error J3StackBar max is a number.
export const badStackBarMax: J3StackBarProps = { max: "100" };
// @ts-expect-error J3StackBar item color is restricted to approved v5 series roles.
export const badStackBarColor: J3StackBarItem = { label: "Raw", value: 10, color: "#123456" };
export const gaugeTone: J3GaugeTone = "ok";
export const gaugeItem: J3GaugeItem = { label: "Weekly compute", caption: "Resets Thu 04:00", value: 73, max: 100, marker: 71, markerLabel: "Now · day 5 of 7", tone: gaugeTone };
export const gaugeProps: J3GaugeProps = { value: 73, max: 100, unit: "%", marker: 71, paceWarning: "Ahead of pace", tone: "warn", items: [gaugeItem], selectable: true };
// @ts-expect-error J3Gauge max is a number.
export const badGaugeMax: J3GaugeProps = { max: "100%" };
// @ts-expect-error J3Gauge tone is restricted to ok, warn, or danger.
export const badGaugeTone: J3GaugeProps = { tone: "info" };
export const latencyProps: J3LatencyProps = { label: "Sync API", value: 148, max: 500, items: [122, 135, 181], selectable: false };
// @ts-expect-error J3Latency max is a number.
export const badLatencyMax: J3LatencyProps = { max: "500ms" };
export const heatmapItem: J3HeatmapItem = { label: "Mon 09:00", value: 12, day: 1 };
export const heatmapProps: J3HeatmapProps = { label: "Deploys", items: [heatmapItem, 4], columns: 24, rowNames: ["Mon"], offset: 1, calendar: false, masked: false, loading: false, error: "", selectable: true };
export type HeatmapEventsCheck = J3HeatmapEvents;
// @ts-expect-error J3Heatmap columns is a number.
export const badHeatmapColumns: J3HeatmapProps = { columns: "24" };
export const funnelItem: J3FunnelItem = { label: "Quoted", value: 240 };
export const funnelProps: J3FunnelProps = { label: "Order pipeline", items: [funnelItem], loading: false, error: "", selectable: true };
export type FunnelEventsCheck = J3FunnelEvents;
// @ts-expect-error J3Funnel loading is a boolean.
export const badFunnelLoading: J3FunnelProps = { loading: "yes" };
export const ganttItem: J3GanttItem = { label: "Production", start: 3, end: 14, progress: 0.85, range: "Apr 4–14" };
export const ganttProps: J3GanttProps = { label: "April schedule", items: [ganttItem], max: 30, today: 13, loading: false, error: "", selectable: true };
export type GanttEventsCheck = J3GanttEvents;
// @ts-expect-error J3Gantt today is a number.
export const badGanttToday: J3GanttProps = { today: "Apr 13" };
export const milestoneItem: J3MilestoneTrackItem = { label: "Factory · Shenzhen", planned: "Apr 04", actual: "Apr 04", delay: 0, state: "ok" };
export const milestoneTrackProps: J3MilestoneTrackProps = { label: "Container route", items: [milestoneItem], loading: false, error: "", selectable: true };
export type MilestoneTrackEventsCheck = J3MilestoneTrackEvents;
// @ts-expect-error J3MilestoneTrack loading is a boolean.
export const badMilestoneLoading: J3MilestoneTrackProps = { loading: "yes" };
export const uptimeState: J3UptimeBarState = "degraded";
export const uptimeItem: J3UptimeBarItem = { label: "Check #1", state: uptimeState, value: 120 };
export const uptimeBarProps: J3UptimeBarProps = { label: "Dispatch API", items: [uptimeItem], loading: false, error: "", selectable: true };
export type UptimeBarEventsCheck = J3UptimeBarEvents;
// @ts-expect-error J3UptimeBar loading is a boolean.
export const badUptimeLoading: J3UptimeBarProps = { loading: "yes" };
export const tableSortDirection: J3TableSortDirection = "desc";
export const tableSort: J3TableSort = { key: "id", direction: tableSortDirection };
export const tableColumn: J3TableColumn = { key: "amount", label: "Amount", numeric: true, money: true, filter: "text", sortable: true, fill: false };
export const tableRow: J3TableRow = { id: "R14", amount: 1240, disabled: false };
export const tableProps: J3TableProps = { columns: [tableColumn], rows: [tableRow], columnSet: [tableRow], label: "Ledger", showNumbers: true, loading: false, error: "", empty: "No records", selected: ["R14"], stack: false, selectable: true };
export type TableEventsCheck = [J3TableEvents, J3DataTableEvents, J3FilterBarEvents];
// @ts-expect-error J3Table showNumbers is a boolean.
export const badTableNumbers: J3TableProps = { showNumbers: "yes" };
export const dataTableProps: J3DataTableProps = { columns: [tableColumn], rows: [tableRow], label: "Orders", filterable: true, query: "", filters: { amount: "" }, sort: tableSort, selectRows: true, selected: ["R14"], bulkLabel: "Apply", pageSize: 10, showNumbers: false, stack: false, rowKey: "id", virtual: true, height: 360, rowHeight: 30, overscan: 4 };
// @ts-expect-error J3DataTable sort direction is asc or desc only.
export const badDataTableSort: J3DataTableProps = { sort: { key: "id", direction: "up" } };
// @ts-expect-error J3DataTable pageSize is a number.
export const badDataTablePageSize: J3DataTableProps = { pageSize: "10" };
export const filterBarProps: J3FilterBarProps = { modelValue: "", label: "Find a shipment", filters: ["All", "Open", { label: "Failed", value: "failed" }], active: "All", count: 3, selectable: true };
// @ts-expect-error J3FilterBar modelValue is a string.
export const badFilterBarModel: J3FilterBarProps = { modelValue: 42 };
export const graphDensity: J3GraphDensity = "compact";
export const graphNode: J3GraphNode = { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", x: 0, y: 0 };
export const graphGroup: J3GraphGroup = { id: "lead", label: "Routing", nodes: ["plan"] };
export const graphLink: J3GraphLink = { id: "r1", from: "plan", to: "review", label: "Review", pulse: true };
export const graphProps: J3GraphProps = { nodes: [graphNode], groups: [graphGroup], links: [graphLink], label: "Review handoffs", height: 280, density: graphDensity, layout: "fixed", controls: "external" };
export type GraphMethodsCheck = J3GraphMethods;
// @ts-expect-error J3Graph density is default or compact only.
export const badGraphDensity: J3GraphProps = { density: "spacious" };
export const nodeChipProps: J3NodeChipProps = { label: "Verifier", role: "Scout", model: "Neon", state: "review", counts: "4 checks", selected: true, density: graphDensity, color: "accent" };
// @ts-expect-error J3NodeChip density is default or compact only.
export const badNodeChipDensity: J3NodeChipProps = { density: "wide" };
export const handoffStage: J3HandoffStage = { id: "plan", label: "Planner", role: "Coordinator", state: "ok", time: "14:00" };
export const handoffItem: J3HandoffItem = { label: "Task brief", status: "dropped", value: "v1", reason: "Trimmed" };
export const handoffStep: J3HandoffStep = { id: "h1", from: "plan", to: "build", items: [handoffItem], live: true };
export const handoffProps: J3HandoffProps = { label: "Release relay", stages: [handoffStage], handoffs: [handoffStep], modelValue: "h1", view: "relay" };
export const handoffMethodsCheck: J3HandoffMethods["setView"] = () => undefined;
export const handoffEventsCheck: J3HandoffEvents["update:view"] = ["table"];
// @ts-expect-error J3Handoff view is relay or table only.
export const badHandoffView: J3HandoffProps = { view: "cards" };
// C5 components: props checks (C5 coordinator).
export const platformMarkProps: J3PlatformMarkProps = { platform: "aliwangwang", name: "telegram", size: 20, brand: true, selectable: false };
export const markInput: J3MarkInput = { svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>', color: "#ffa2a7" };
export const registerMarksCheck: typeof registerMarks = registerMarks;
// @ts-expect-error J3PlatformMark size is a number.
export const platformMarkStringSize: J3PlatformMarkProps = { platform: "telegram", size: "16px" };
export const barcodeKind: J3BarcodeLabelKind = "mark";
export const barcodeLanguage: J3BarcodeLanguage = "es";
export const barcodeSymbology: J3BarcodeSymbology = "CODE128";
export const barcodeProps: J3BarcodeLabelProps = { kind: "barcode", code: "NP00012345A", pattern: /^NP\d+[A-Z]?$/, name: "Taza", category: "陶瓷杯", language: "zh", dpi: 300, selectable: true };
export type BarcodeErrorCode = J3BarcodeError["code"];
export type BarcodeMethods = J3BarcodeLabelMethods;
// @ts-expect-error J3BarcodeLabel supports CODE128 symbology only.
export const barcodeEan: J3BarcodeLabelProps = { symbology: "EAN13" };
// @ts-expect-error J3BarcodeLabel kind is barcode or mark only.
export const barcodePoster: J3BarcodeLabelProps = { kind: "poster" };
export const documentView: J3DocumentCardView = "list";
export const documentCardProps: J3DocumentCardProps = { id: "doc-w12", type: "PDF", title: "W12", amount: 18400, currency: "USD", redacted: true, view: documentView };
export const documentGalleryItem: J3DocumentGalleryItem = { id: "doc-w12", type: "PDF", title: "W12", status: "ok" };
export const documentGalleryBulk: J3DocumentGalleryBulkPayload = { action: "compare", ids: ["doc-w12", "doc-w15"] };
export const documentGalleryProps: J3DocumentGalleryProps = { items: [documentGalleryItem], selected: ["doc-w12"], view: documentView, height: 320 };
// @ts-expect-error J3DocumentCard view is grid or list only.
export const badDocumentCardView: J3DocumentCardProps = { view: "table" };
// @ts-expect-error J3DocumentGallery height is a number.
export const badDocumentGalleryHeight: J3DocumentGalleryProps = { height: "320px" };
export const documentViewerBlock: J3DocumentViewerBlock = { title: "Parties", lines: ["Sender: North Pier Trading LLC"] };
export const documentViewerPage: J3DocumentViewerPage = { page: 1, label: "Cover", header: "Settlement pack", ref: "REV 2", blocks: [documentViewerBlock], footer: "Page 1 of 1" };
export const documentViewerProps: J3DocumentViewerProps = { docId: "doc-w12", title: "W12.pdf", pages: [documentViewerPage], comparePages: [], initialPage: 1, initialZoom: 100, loading: false, error: "" };
export const documentViewerChange: J3DocumentViewerEvents["page-change"] = [2];
export const pdfReadOptions: J3PdfReadOptions = { workerSrc: "/pdf.worker.min.mjs" };
export const readPdf: (source: string) => Promise<J3DocumentViewerPage[]> = (source) => readPdfPages(source, pdfReadOptions);
// @ts-expect-error J3DocumentViewer pages are structured pages, not a file address.
export const badDocumentViewerPages: J3DocumentViewerProps = { pages: "/files/w12.pdf" };
export const sheetValue: J3SheetValue = 14;
export const sheetRange: J3SheetRange = { top: 0, bottom: 1, left: 0, right: 1 };
export const sheet: J3Sheet = { name: "Goods", columns: ["SKU", "Cartons"], rows: [["NP-101", sheetValue], ["NP-102", null]] };
export const sheetSelection: J3SheetSelection = { sheet: "Goods", row: 0, col: 1, ref: "B1", value: sheetValue, ranges: [sheetRange] };
export const sheetViewerProps: J3SheetViewerProps = { title: "Goods.xlsx", sheets: [sheet], loading: false, selectable: true };
// @ts-expect-error J3SheetViewer rows are arrays of cell values.
export const badSheetRows: J3SheetViewerProps = { sheets: [{ name: "Goods", columns: ["SKU"], rows: ["NP-101"] }] };
export const fileBrowserKind: J3FileBrowserRowKind = "folder";
export const fileBrowserTimeUnit: J3FileBrowserTimeUnit = "s";
export const fileBrowserRow: J3FileBrowserRow = { id: "r1", name: "tokens.css", date: "Dec 12", time: 946684800, timeUnit: fileBrowserTimeUnit, type: "CSS", size: "4 KB", bytes: 4096, group: "Today", kind: fileBrowserKind };
export const fileBrowserProps: J3FileBrowserProps = { items: [{ id: "tokens.css", label: "tokens.css" }], modelValue: "tokens.css", explorer: true, rows: [fileBrowserRow], selected: "r1", clipboard: false };
export type FileBrowserEventsCheck = J3FileBrowserEvents;
// @ts-expect-error J3FileBrowser explorer is a boolean.
export const badFileBrowserExplorer: J3FileBrowserProps = { explorer: "yes" };
export const imageViewerItem: J3ImageViewerItem = { title: "Carton lot HL-14", src: "./carton.png", alt: "Carton lot", meta: { Format: "PNG", Pages: 1 } };
export const imageViewerProps: J3ImageViewerProps = { items: [imageViewerItem], modelValue: 0, loading: false, error: "Image failed to decode." };
export type ImageViewerEventsCheck = J3ImageViewerEvents;
// @ts-expect-error J3ImageViewer modelValue is an index.
export const badImageViewerIndex: J3ImageViewerProps = { modelValue: "first" };
export const lightboxProps: J3LightboxProps = { open: true, title: "Parcel preview", src: "./parcel.png", alt: "Parcel outline", index: 0, total: 3, zoomed: false, preload: ["./next.png"], width: "md", persistent: false };
export type LightboxEventsCheck = J3LightboxEvents;
// @ts-expect-error J3Lightbox width is sm, md or lg only.
export const badLightboxWidth: J3LightboxProps = { width: "xl" };
export const remoteFrameState: J3RemoteFrameState = "lost";
export const remoteFrameDevice: J3RemoteFrameDevice = "phone";
export const remoteFrameQuality: J3RemoteFrameQuality = "fair";
export const remoteFrameProps: J3RemoteFrameProps = { state: remoteFrameState, device: remoteFrameDevice, quality: remoteFrameQuality, label: "Pixel 8", latency: 42, status: ["16:18", "5G"], reason: "No frames for 12 s" };
export type RemoteFrameContracts = [J3RemoteFrameEvents, J3RemoteFrameSlots];
// @ts-expect-error J3RemoteFrame has no failed state; a lost connection is lost.
export const badRemoteFrameState: J3RemoteFrameProps = { state: "failed" };
export const textViewerProps: J3TextViewerProps = { title: "note.txt", text: "One\\nTwo", lineNumbers: true, wrap: false, loading: false, error: undefined, selectable: "all" };
export type TextViewerEventsCheck = J3TextViewerEvents;
export type TextViewerSlotsCheck = J3TextViewerSlots;
// @ts-expect-error J3TextViewer text is a string.
export const badTextViewerText: J3TextViewerProps = { text: ["One"] };
// C6 components: props checks (C5/C6 coordinator).
export const codeTab: J3CodeTab = { label: "Script", text: "const x = 1;", lang: "ts", highlights: [1] };
export const codeProps: J3CodeProps = { text: "const x = 1;", lang: "ts", language: "TypeScript", label: "app.ts", lineNumbers: true, highlights: [1], tabs: [codeTab], inline: false, copyable: true, wrap: false, selectable: "all" };
export type CodeEvents = J3CodeEvents;
export type CodeSlots = J3CodeSlots;
// @ts-expect-error J3Code lineNumbers is a boolean.
export const invalidCodeLineNumbers: J3CodeProps = { lineNumbers: "yes" };
export const diffKind: J3DiffLineKind = "change";
export const diffLine: J3DiffLine = { kind: diffKind, line: 13, text: "workers = 4", mark: "4" };
export const diffViewProps: J3DiffViewProps = { lines: [diffLine], label: "Patch", language: "ts", split: true, selectable: "all" };
// @ts-expect-error J3DiffLine kind values are a closed list.
export const invalidDiffKind: J3DiffLine = { kind: "modified", text: "x" };
export const terminalTone: J3TerminalTone = "strikethrough";
export const terminalLine: J3TerminalLine = { parts: [["done", terminalTone]] };
export const terminalProps: J3TerminalProps = { lines: ["$ pnpm test", terminalLine], label: "Session", height: 240, cursor: true, running: "Running checks", selectable: false };
// @ts-expect-error J3Terminal height is a number.
export const invalidTerminalHeight: J3TerminalProps = { height: "240px" };
export const editorMarker: J3CodeEditorMarker = "warning";
export const editorMarkers: J3CodeEditorMarkers = { 3: editorMarker, 4: "error", 5: "info" };
export const codeEditorProps: J3CodeEditorProps = { modelValue: "const x = 42;", language: "ts", label: "clamp.ts", readonly: false, disabled: false, rows: 8, markers: editorMarkers, activeLine: 2, wrap: false, selectable: true };
// @ts-expect-error J3CodeEditor marker severities are a closed list.
export const invalidEditorMarker: J3CodeEditorMarkers = { 1: "critical" };
export const searchMode: J3EditorSearchMode = ".*";
export const editorSearchProps: J3EditorSearchProps = { modelValue: "radius", count: 12, index: 2, replaceText: "border-radius", replaceOpen: true, modes: ["Aa", searchMode], selectable: false };
// @ts-expect-error J3EditorSearch modes are a closed list.
export const invalidSearchMode: J3EditorSearchProps = { modes: ["regex"] };
export const logLevel: J3LogLevel = "warning";
export const logItem: J3LogViewerItem = { id: 1, level: logLevel, text: "Check pending" };
export const logViewerProps: J3LogViewerProps = { items: [logItem], height: 180, follow: true, selectable: "all" };
// @ts-expect-error J3LogViewer follow is a boolean.
export const invalidLogFollow: J3LogViewerProps = { follow: "yes" };
export const jsonSelect: J3JsonSelectPayload = { path: '$["count"]', value: 2 };
export const jsonViewerProps: J3JsonViewerProps = { value: { count: 2 }, label: "Order", expandDepth: 2, copyable: true, selectable: false };
// @ts-expect-error J3JsonViewer expandDepth is a number.
export const invalidJsonDepth: J3JsonViewerProps = { expandDepth: "2" };
export const diagState: J3DiagnosticState = "warning";
export const diagItem: J3DiagnosticItem = { state: diagState, message: "Unused role", file: "App.vue", line: 12, column: 4 };
export const diagnosticsProps: J3DiagnosticsProps = { items: [diagItem], selectable: true };
export const settingsRow: J3SettingsRow = { id: "mask", title: "Mask amounts", control: "switch", value: true };
export const settingsSection: J3SettingsSection = { id: "privacy", label: "Privacy", rows: [settingsRow] };
export const settingsChange: J3SettingsChange = { id: "mask", value: false };
export const settingsAction: J3SettingsAction = { ...settingsRow, action: "Configure" };
export const settingsPanelProps: J3SettingsPanelProps = { sections: [settingsSection], activeSection: "privacy", unsaved: 2 };
// @ts-expect-error J3SettingsPanel unsaved is a number.
export const badSettingsPanelUnsaved: J3SettingsPanelProps = { unsaved: "2" };
// @ts-expect-error J3DiagnosticItem state values are a closed list.
export const invalidDiagState: J3DiagnosticItem = { state: "fatal", file: "App.vue", line: 12 };
export const exampleFrameComponent = J3ExampleFrame;
export const exampleFrameProps: J3ExampleFrameProps = { playground: "playground-j3status", code: "<J3Status />", expanded: true, selectable: "all" };
export type ExampleFrameEvents = J3ExampleFrameEvents;
export type ExampleFrameSlots = J3ExampleFrameSlots;
// @ts-expect-error J3ExampleFrame expanded is a boolean.
export const invalidExampleFrameExpanded: J3ExampleFrameProps = { expanded: "yes" };
export const docsSearchComponent = J3DocsSearch;
export const docsSearchProps: J3DocsSearchProps = { items: [{ label: "Tokens", group: "Foundations" }], open: false, title: "Search docs", selectable: false };
export type DocsSearchCheck = [J3DocsSearchEvents, J3DocsSearchSlots];
// @ts-expect-error J3DocsSearch open is a boolean.
export const invalidDocsSearchOpen: J3DocsSearchProps = { open: "yes" };
export const versionSwitchComponent = J3VersionSwitch;
export const versionOptionObject: J3VersionOptionObject = { id: "current", label: "5.0 · current", checked: true };
export const versionOptionEntry: J3VersionOption = versionOptionObject;
export const versionSwitchProps: J3VersionSwitchProps = { label: "5.0.0", options: [versionOptionEntry, "4.0.0"], open: false, disabled: false, selectable: false };
export type VersionSwitchCheck = [J3VersionSwitchEvents, J3VersionSwitchSlots];
// @ts-expect-error J3VersionSwitch disabled is a boolean.
export const invalidVersionSwitchDisabled: J3VersionSwitchProps = { disabled: "yes" };
export const pageActionsComponent = J3PageActions;
export const pageActionsProps: J3PageActionsProps = { text: "# Welcome", markdown: false, editHref: "https://github.com/j3w1/theme/edit/v5/README.md", playground: "playground-j3status", selectable: false };
export type PageActionsCheck = [J3PageActionsEvents, J3PageActionsSlots];
// @ts-expect-error J3PageActions markdown is a boolean.
export const invalidPageActionsMarkdown: J3PageActionsProps = { markdown: "yes" };
export const docsLayoutComponent = J3DocsLayout;
export const docsLayoutProps: J3DocsLayoutProps = { wide: true, selectable: "all" };
export const docsOutlineComponent = J3DocsOutline;
export const docsOutlineItem: J3DocsOutlineItem = { id: "usage", text: "Usage" };
export const docsOutlineProps: J3DocsOutlineProps = { items: [docsOutlineItem], active: "usage", marker: { top: 0, height: 24 }, prefix: "doc-", selectable: false };
export const pagerComponent = J3Pager;
export const pagerLink: J3PagerLink = { id: "start", label: "Getting started" };
export const pagerProps: J3PagerProps = { previous: pagerLink, next: { id: "api", label: "API" }, selectable: true };
export const apiTableComponent = J3ApiTable;
export const apiTableRow: J3ApiTableRow = ["reference", "string", "Public shipment reference."];
export const apiTableProps: J3ApiTableProps = { name: "Shipment", rows: [apiTableRow], contract: false, selectable: true };
export const dosAndDontsComponent = J3DosAndDonts;
export const dosAndDontsProps: J3DosAndDontsProps = { good: "Give a precise ETA.", bad: "Avoid vague estimates.", selectable: true };
export const calloutComponent = J3Callout;
export const calloutKind: J3CalloutKind = "tip";
export const calloutProps: J3CalloutProps = { kind: calloutKind, title: "Track", text: "Pin the container.", selectable: "all" };
// @ts-expect-error J3Callout kind is a closed list.
export const invalidCalloutKind: J3CalloutProps = { kind: "info" };
// C4 components: props checks (C4 coordinator).
export const messagePosition: J3MessagePosition = "first";
export const messageBubbleState: J3MessageBubbleState = "read";
export const messageBubbleProps: J3MessageBubbleProps = { text: "Confirmed", own: true, state: "read", time: "15:20", position: "last", file: "invoice.pdf", size: "42 KB", media: ["/a.png"] };
// @ts-expect-error J3MessageBubble position is a closed list.
export const messageBadPosition: J3MessageBubbleProps = { position: "top" };
// @ts-expect-error J3MessageBubble state is a closed list.
export const messageBadState: J3MessageBubbleProps = { state: "archived" };
export const messageItem: J3MessageItem = { id: 1, day: "Today", sender: "Ana", text: "Ships today.", time: "09:11" };
export const messageListProps: J3MessageListProps = { messages: [messageItem], typing: "Ana", unread: 1, unreadCount: 1, height: 240, selection: true, selected: [1] };
// @ts-expect-error J3MessageList height is a number.
export const messageListBadHeight: J3MessageListProps = { height: "240px" };
export const chatRowMedia: J3ChatRowMedia = "photo";
export const chatRowDelivery: J3ChatRowDelivery = "read";
export const chatRowProps: J3ChatRowProps = { name: "Lin", time: "10:31", preview: "Ships today", own: true, delivery: chatRowDelivery, media: chatRowMedia, unread: true, count: 2, pinned: true, muted: false, selected: false, archived: false };
export type ChatRowCheck = [J3ChatRowEvents, J3ChatRowSlots];
// @ts-expect-error J3ChatRow media is a closed list.
export const chatRowBadMedia: J3ChatRowProps = { media: "audio" };
// @ts-expect-error J3ChatRow delivery is a closed list.
export const chatRowBadDelivery: J3ChatRowProps = { delivery: "failed" };
export const composerState: J3ComposerState = "proposed";
export const composerProps: J3ComposerProps = { modelValue: "Reply", label: "Reply", state: composerState, placeholder: "Message", disabled: false, loading: false, attach: true, camera: true, emoji: true, voice: true, readonly: false, lang: "es" };
export type ComposerCheck = [J3ComposerEvents, J3ComposerSlots, J3ComposerMethods];
// @ts-expect-error J3Composer attach is a boolean.
export const composerBadAttach: J3ComposerProps = { attach: "yes" };
// @ts-expect-error Layout justify takes CSS keywords, not the shorthand "between".
export const shorthand: J3LayoutJustify = "between";
// @ts-expect-error J3Icon has no colour of its own; its container supplies the role.
export const removedTone: J3IconProps = { name: "save", tone: "active" };

export function renderButtonSlot(button: InstanceType<typeof J3Button>) {
  return button.$slots.default?.({})?.map((node: unknown) => node);
}

export function renderProviderSlot(provider: InstanceType<typeof J3Provider>) {
  return provider.$slots.default?.({})?.map((node: unknown) => node);
}
`,
  );

  put(
    "src/verify-code-fallback.mjs",
    `import assert from "node:assert/strict";
import { highlightCode, isShikiAvailable } from "@j3w1/ui/code";
import "@j3w1/ui/documents";
import "@j3w1/ui/docs";

assert.equal(await isShikiAvailable(), false, "shiki is not installed in the clean consumer app");
const code = await highlightCode("const ok = true;", "ts");
assert.equal(code.usedShiki, false);
assert.equal(code.fallback, true);
assert.match(code.html, /const ok = true;/);
console.log("Optional @j3w1/ui/code fallback without Shiki OK");
`,
  );
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

export function startDistServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
      const rel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
      const full = path.resolve(distDir, rel);
      if (!full.startsWith(distDir + path.sep) && full !== distDir) {
        res.writeHead(403).end("Forbidden");
        return;
      }
      if (!existsSync(full)) {
        res.writeHead(404).end("Not found");
        return;
      }
      const ext = path.extname(full);
      res.writeHead(200, { "content-type": MIME[ext] ?? "application/octet-stream" });
      res.end(readFileSync(full));
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, url: `http://127.0.0.1:${address.port}/` });
    });
  });
}

// A docs site of two Markdown pages, as an app would write it (#703): the theme, its config helper and the themeConfig.
function writeDocsSite(dir, { version, registryUrl }) {
  const put = (rel, content) => {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };
  put(".npmrc", `@j3w1:registry=${registryUrl}/\nverify-deps-before-run=false\n`);
  const { devDependencies } = JSON.parse(readFileSync(path.join(repoRoot, "packages/ui/package.json"), "utf8"));
  put("package.json", `${JSON.stringify({
    name: "j3w1-docs-site-proof", private: true, type: "module",
    dependencies: { "@j3w1/ui": version, vitepress: devDependencies.vitepress, vue: devDependencies.vue },
  }, null, 2)}\n`);
  put("docs/.vitepress/config.mts", `import { defineDocsConfig } from "@j3w1/ui/docs/vitepress-config";

export default defineDocsConfig({
  title: "Acme",
  description: "The Acme kit.",
  themeConfig: {
    brand: { name: "Acme / docs" },
    tabs: [{ id: "docs", label: "Docs", path: "/" }],
    sidebarGroups: [{ id: "guide", label: "Guide", items: [
      { id: "home", label: "Welcome", href: "/" },
      { id: "start", label: "Start", href: "/guide/start.html" },
    ] }],
    searchItems: [{ id: "start", label: "Start", group: "Guide", href: "/guide/start.html" }],
    versions: [{ id: "1.0.0", label: "1.0.0" }],
    editLink: { pattern: "https://github.com/acme/ui/edit/main/docs/:path" },
    repository: "https://github.com/acme/ui",
  },
});
`);
  put("docs/.vitepress/theme/index.ts", 'export { default } from "@j3w1/ui/docs/vitepress";\n');
  put("docs/index.md", "---\ndescription: What Acme is.\n---\n\n# Welcome\n\n## Overview\n\nRead [the start page](./guide/start.md).\n");
  put("docs/guide/start.md", "# Start\n\n## Install\n\n```sh\npnpm add acme\n```\n\n::: tip\nOne import is enough.\n:::\n");
}

async function verifyDocsSite(distDir) {
  assert.equal(readFileSync(path.join(distDir, "guide/start.md"), "utf8"), "# Start\n\n## Install\n\n```sh\npnpm add acme\n```\n\n::: tip\nOne import is enough.\n:::\n");
  assert.equal(
    readFileSync(path.join(distDir, "llms.txt"), "utf8"),
    "# Acme\n\n> The Acme kit.\n\n## Guide\n\n- [Welcome](/index.md): What Acme is.\n- [Start](/guide/start.md)\n",
  );
  assert.match(readFileSync(path.join(distDir, "guide/start.html"), "utf8"), /pnpm add acme/, "the page's code must be in the built HTML");
  const { server, url } = await startDistServer(distDir);
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || /hydration/i.test(msg.text())) errors.push(msg.text());
    });
    await page.goto(url, { waitUntil: "networkidle" });
    assert.deepEqual(await page.locator("h1").allTextContents(), ["Welcome"], "a page has one title");
    assert.equal(await page.locator(".docs-lead").textContent(), "What Acme is.");
    assert.equal((await page.locator(".docs-brand").textContent())?.trim(), "Acme / docs");
    await page.evaluate(() => { window.sameDocument = true; });
    await page.locator("#main").getByRole("link", { name: "the start page" }).click();
    await page.waitForURL("**/guide/start.html");
    await page.locator("h1", { hasText: /^Start$/ }).waitFor();
    assert.equal(await page.evaluate(() => window.sameDocument), true, "a link must open the page without loading the site again");
    assert.equal((await page.locator('.docs-side-nav [aria-current="page"]').textContent())?.trim(), "Start");
    assert.match(await page.locator("#main .docs-code").innerText(), /pnpm add acme/);
    assert.match(await page.locator("#main .docs-note").innerText(), /Tip\s+One import is enough\./);
    assert.equal(await page.locator(".docs-outline a").first().getAttribute("href"), "#install");
    assert.equal(await page.locator(".j3-page-actions-edit").getAttribute("href"), "https://github.com/acme/ui/edit/main/docs/guide/start.md");
    const frame = await page.evaluate(() => ({
      sidebar: document.querySelector(".docs-side").getBoundingClientRect().width,
      main: document.querySelector("#main").getBoundingClientRect().width,
      gap: getComputedStyle(document.querySelector("#main .docs-note")).marginTop,
    }));
    assert.ok(frame.sidebar > 200 && frame.sidebar <= 240 && frame.main > 400 && frame.main <= 760, `the docs columns must be drawn: ${JSON.stringify(frame)}`);
    assert.equal(frame.gap, "12px", "the parts of a Markdown page must keep their distance");
    assert.deepEqual(errors, [], `The docs site must run with zero browser errors: ${errors.join("; ")}`);
    console.log("Two-page docs site built from the packed package OK");
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function verifyRealBrowserMount(distDir) {
  const { server, url } = await startDistServer(distDir);
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto(url, { waitUntil: "networkidle" });

    const provider = page.locator(".j3-provider").first();
    await provider.waitFor({ state: "visible" });
    assert.equal(await provider.getAttribute("data-j3-motion"), "reduce");
    assert.equal(await provider.getAttribute("data-j3-selectable"), "true");
    assert.equal(await provider.getAttribute("lang"), "en");

    const primary = page.locator("button.j3-button--primary").filter({ hasText: /^Save proof \(/ });
    assert.equal((await primary.textContent())?.trim(), "Save proof (0)");
    // #714: a button's label is not selectable unless its own prop or the app turns it on, though page text is.
    assert.equal(await primary.getAttribute("data-j3-selectable"), "false");

    const styles = await primary.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        bg: s.backgroundColor,
        borderRadius: s.borderRadius,
        densityHeight: s.getPropertyValue("--density-control-height").trim(),
      };
    });
    assert.equal(styles.bg, "rgb(125, 19, 16)", "built CSS must apply --color-v5-primary (#7d1310)");
    assert.equal(styles.borderRadius, "0px", "built CSS must apply --radius-none");
    assert.equal(styles.densityHeight, "24px", "compact density must be the default");

    const comfortableHeight = await page
      .locator('[data-test="comfortable-zone"] button.j3-button').first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--density-control-height").trim());
    assert.equal(comfortableHeight, "24px", "data-density=comfortable is removed and must stay compact");

    // GlobalUsage's nested provider asks for selectable text, and that reaches its buttons (#714).
    const globalButton = page.locator('[data-test="comfortable-zone"] button.j3-button').first();
    assert.equal(await globalButton.getAttribute("data-j3-selectable"), "true");

    // The globally registered v-j3-scroll draws its overlay beside the element and hides the native bar.
    const directive = page.locator('[data-test="scroll-directive"]');
    assert.deepEqual(
      await directive.evaluate((el) => [el.classList.contains("j3-scroll"), el.nextElementSibling?.className, getComputedStyle(el).scrollbarWidth]),
      [true, "j3-scroll-overlay", "none"],
    );

    // Verify real client interaction updates mounted reactive state.
    await primary.click();
    assert.equal((await primary.textContent())?.trim(), "Save proof (1)");

    assert.deepEqual(errors, [], `Consumer app must mount and interact with zero browser errors: ${errors.join("; ")}`);
    console.log("Real Chromium browser mount, built CSS styles, density contract, and click interaction OK");
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

// Builds each component in the focus table alone from the installed tarball and checks its gzipped size against its budget.
async function verifyComponentBudgets(dir, stylesGzip = null) {
  assert.deepEqual(Object.keys(COMPONENT_GZIP_BUDGET_BYTES).sort(), Object.keys(focusRings).sort(),
    "every component in the focus table needs a size budget, and only those");
  const exported = readFileSync(path.join(dir, "node_modules/@j3w1/ui/dist/index.d.ts"), "utf8");
  const coreBundle = readFileSync(path.join(dir, "node_modules/@j3w1/ui/dist/index.js"), "utf8");
  const subpathExportsDts = Object.fromEntries(
    [...new Set(Object.values(SUBPATH_EXPORTS))].map((subpath) => [
      subpath,
      readFileSync(path.join(dir, `node_modules/@j3w1/ui/dist/${subpath}.d.ts`), "utf8"),
    ]),
  );
  writeFileSync(path.join(dir, "budget.config.mjs"), [
    'import { defineConfig } from "vite";',
    "const name = process.env.J3_BUDGET_COMPONENT;",
    "export default defineConfig({",
    '  logLevel: "warn",',
    "  build: {",
    "    outDir: `budget-dist/${name}`, emptyOutDir: true, minify: true, copyPublicDir: false,",
    '    lib: { entry: `budget/${name}.js`, formats: ["es"], fileName: "entry" },',
    '    rollupOptions: { external: ["vue"], output: { minify: true, comments: false } },',
    "  },",
    "});",
    "",
  ].join("\n"));
  mkdirSync(path.join(dir, "budget"), { recursive: true });
  const sizes = {};
  const overBudget = [];
  for (const [name, budget] of Object.entries(COMPONENT_GZIP_BUDGET_BYTES)) {
    const subpath = SUBPATH_EXPORTS[name];
    const specifier = subpath ? `@j3w1/ui/${subpath}` : "@j3w1/ui";
    if (subpath) {
      assert.match(subpathExportsDts[subpath], new RegExp(`\\b${name}\\b`), `${name} must be exported by ${specifier}`);
      assert.doesNotMatch(coreBundle, new RegExp(`\\b${name}\\b`), `${name} must not appear in dist/index.js`);
    } else {
      assert.match(exported, new RegExp(`\\b${name}\\b`), `${name} must be exported by @j3w1/ui`);
    }
    writeFileSync(path.join(dir, `budget/${name}.js`), `export { ${name} } from "${specifier}";\n`);
    await execPnpmAsync(["exec", "vite", "build", "--config", "budget.config.mjs"], {
      cwd: dir,
      stdio: "inherit",
      env: { ...process.env, J3_BUDGET_COMPONENT: name },
    });
    const out = path.join(dir, "budget-dist", name);
    const files = readdirSync(out).filter((file) => /\.m?js$/.test(file));
    assert.equal(files.length, 1, `${name} must build to one chunk, got ${files.join(", ")}`);
    const code = readFileSync(path.join(out, files[0]));
    const codeText = code.toString("utf8");
    assert.doesNotMatch(codeText, /\bfrom\s*["']@j3w1\/ui/, `${name} must be bundled, not re-imported`);
    assert.doesNotMatch(codeText, /node_modules|^\s+(?:const|let|var|function|return|import|export)\b/m, `${name} must be measured fully minified, without comments or indentation`);
    if (name === "J3TextField") {
      assert.doesNotMatch(
        codeText,
        /M-0\.19 5\.78L3\.88|Preview unavailable|No items|zebraFrom:|shortInset:|new Intl\.NumberFormat\(/,
        "J3TextField must not retain status glyphs, thumbnail, list or scroll settings, or numeric formatters (#536)",
      );
    }
    if (name === "J3Icon" || name === "J3Cluster") {
      assert.doesNotMatch(
        codeText,
        /M145 74C139 46|M59\.5 91a16\.5|M0 11L36 0L36 96/,
        `${name} single-import bundle must not pull in shared brand artwork geometry (A40)`,
      );
    }
    if (name === "J3Money" || name === "J3Table") {
      assert.doesNotMatch(
        codeText,
        /\b(?:sessionStorage|localStorage)\b/,
        `${name} single-import bundle must not reference sessionStorage or localStorage (#1188)`,
      );
    }
    sizes[name] = gzipSync(code, { level: 9 }).length;
    // Measure every component before failing, so one run names all that are over.
    try {
      assertComponentBudget(name, sizes[name], budget);
    } catch (error) {
      overBudget.push(error.message);
    }
  }
  console.log(`Component sizes (single named import, Vue external, gzip level 9): ${JSON.stringify(sizes)}`);
  assert.equal(overBudget.length, 0, overBudget.join("\n"));
  if (typeof stylesGzip === "number" && Number.isFinite(stylesGzip)) {
    console.log(formatSingleImportTotalReport(stylesGzip, sizes));
  }
}

// Run pnpm asynchronously while capturing stdout so the in-process local registry server stays responsive.
function execPnpmOutputAsync(args, options = {}) {
  return new Promise((resolve, reject) => {
    const launch = pnpmLaunch(args);
    const child = spawn(launch.command, launch.args, {
      ...launch.options,
      ...options,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`Command failed: pnpm ${args.join(" ")} (exit ${code ?? signal})${stderr ? `\n${stderr}` : ""}`));
    });
  });
}

async function main(argv) {
  const explicitRegistry = resolveRegistry(argv);
  let localRegistry = null;
  let version;
  let registryUrl;
  let stylesGzip = null;
  if (explicitRegistry) {
    const pkgJson = JSON.parse(readFileSync(path.join(repoRoot, "packages/ui/package.json"), "utf8"));
    version = resolveVersion(argv, pkgJson.version);
    registryUrl = explicitRegistry;
    console.log(`Installing @j3w1/ui@${version} from registry ${registryUrl}`);
  } else {
    const tarball = resolveTarball(argv);
    const contract = verifyTarballContract(tarball);
    stylesGzip = contract.stylesGzip;
    version = contract.pkg.version;
    localRegistry = await startLocalRegistry(tarball, contract.pkg);
    registryUrl = localRegistry.url;
    console.log(`Serving packed @j3w1/ui@${version} from local registry ${registryUrl}`);
  }

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-clean-install-proof-"));
  try {
    writeApp(tmpDir, { version, registryUrl });
    await execPnpmAsync(["install", "--ignore-workspace", "--no-lockfile"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    const installedSkill = path.join(tmpDir, "node_modules/@j3w1/ui", skill);
    assert.deepEqual(readFileSync(installedSkill), readFileSync(path.join(repoRoot, skill)), skill);
    console.log(`Installed ${skill} matches the generated skill`);
    for (const notice of notices) {
      const installedNotice = path.join(tmpDir, "node_modules/@j3w1/ui", notice);
      assert.deepEqual(readFileSync(installedNotice), readFileSync(path.join(repoRoot, "packages/ui", notice)), notice);
    }
    console.log(`Installed notices (${notices.join(", ")}) match packages/ui/`);
    const installedPkg = JSON.parse(readFileSync(path.join(tmpDir, "node_modules/@j3w1/ui/package.json"), "utf8"));
    const cliVersion = (await execPnpmOutputAsync(["exec", "j3w1-ui", "--version"], { cwd: tmpDir })).trim();
    assert.equal(cliVersion, `@j3w1/ui ${installedPkg.version}`, `installed j3w1-ui --version output: ${cliVersion}`);
    writeFileSync(
      path.join(tmpDir, "src/CliCleanCheck.vue"),
      '<template><J3Button>OK</J3Button></template>\n<style scoped>.ok { color: var(--color-v5-text); transition: opacity var(--motion-fast); }</style>\n',
    );
    const cliCheckRaw = await execPnpmOutputAsync(["exec", "j3w1-ui", "check", "src/CliCleanCheck.vue", "--json"], { cwd: tmpDir });
    const cliCheck = JSON.parse(cliCheckRaw);
    assert.equal(cliCheck.ok, true, `installed j3w1-ui check failed on src/CliCleanCheck.vue: ${cliCheckRaw}`);
    assert.equal(cliCheck.summary.files, 1, `installed j3w1-ui check must inspect 1 file: ${cliCheckRaw}`);

    // Prove j3w1-ui init (dry-run, --apply, idempotency, check, and real Vite 8 build) on a completely empty directory.
    const initDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-cli-init-proof-"));
    try {
      const initDry = JSON.parse(await execPnpmOutputAsync(["exec", "j3w1-ui", "init", "--dir", initDir, "--framework", "vite", "--json"], { cwd: tmpDir }));
      assert.equal(initDry.dryRun, true, "j3w1-ui init must default to dry-run");
      assert.equal(initDry.applied, false, "j3w1-ui init dry-run must not apply");
      assert.ok(initDry.pendingChanges >= 4, `expected >= 4 planned changes on empty Vite dir, got ${initDry.pendingChanges}`);
      assert.equal(readdirSync(initDir).length, 0, "dry-run must leave empty target directory untouched");

      const initApply = JSON.parse(await execPnpmOutputAsync(["exec", "j3w1-ui", "init", "--dir", initDir, "--framework", "vite", "--apply", "--json"], { cwd: tmpDir }));
      assert.equal(initApply.dryRun, false, "j3w1-ui init --apply must not be dry-run");
      assert.equal(initApply.applied, true, "j3w1-ui init --apply must apply changes");
      const initPkg = JSON.parse(readFileSync(path.join(initDir, "package.json"), "utf8"));
      assert.equal(initPkg.dependencies["@j3w1/ui"], installedPkg.version, "j3w1-ui init must pin exact @j3w1/ui npm version (A37)");
      assert.equal(existsSync(path.join(initDir, "index.html")), true, "j3w1-ui init must scaffold index.html");
      assert.match(readFileSync(path.join(initDir, "src/main.ts"), "utf8"), /@j3w1\/ui\/styles\.css/);
      assert.match(readFileSync(path.join(initDir, "AGENTS.md"), "utf8"), /<!-- ui-rules:start -->/);

      const initAgain = JSON.parse(await execPnpmOutputAsync(["exec", "j3w1-ui", "init", "--dir", initDir, "--framework", "vite", "--apply", "--json"], { cwd: tmpDir }));
      assert.equal(initAgain.pendingChanges, 0, "second j3w1-ui init --apply must be idempotent");
      assert.equal(initAgain.applied, false, "idempotent second j3w1-ui init --apply must not rewrite files");

      const initCheck = JSON.parse(await execPnpmOutputAsync(["exec", "j3w1-ui", "check", "--dir", initDir, "--json"], { cwd: tmpDir }));
      assert.equal(initCheck.ok, true, "j3w1-ui check must pass on initialized empty Vite app");

      writeFileSync(path.join(initDir, ".npmrc"), `@j3w1:registry=${registryUrl}/\nverify-deps-before-run=false\n`);
      await execPnpmAsync(["install", "--ignore-workspace", "--no-lockfile"], { cwd: initDir, stdio: "inherit" });
      await execPnpmAsync(["exec", "vite", "build"], { cwd: initDir, stdio: "inherit" });
      const initAssetsDir = path.join(initDir, "dist/assets");
      const initCssFile = readdirSync(initAssetsDir).find((f) => f.endsWith(".css"));
      assert.ok(initCssFile, "initialized empty Vite app build must emit a CSS bundle");
      const initCss = readFileSync(path.join(initAssetsDir, initCssFile), "utf8");
      assert.match(initCss, /\.j3-button/, "initialized empty Vite app CSS must include J3Button styles");
      assert.match(initCss, /--color-v5-primary/, "initialized empty Vite app CSS must include theme tokens");
    } finally {
      rmSync(initDir, { recursive: true, force: true });
    }

    // Its own folder: VitePress brings Shiki, which the app above must not find.
    const docsDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-docs-site-proof-"));
    try {
      writeDocsSite(docsDir, { version: installedPkg.version, registryUrl });
      await execPnpmAsync(["install", "--ignore-workspace", "--no-lockfile"], { cwd: docsDir, stdio: "inherit" });
      await execPnpmAsync(["exec", "vitepress", "build", "docs"], { cwd: docsDir, stdio: "inherit" });
      await verifyDocsSite(path.join(docsDir, "docs/.vitepress/dist"));
    } finally {
      rmSync(docsDir, { recursive: true, force: true });
    }
    console.log(`Installed j3w1-ui bin (check + empty-dir init + Vite 8 build) verified (${cliVersion})`);
    await execPnpmAsync(["exec", "vue-tsc", "--noEmit"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    await execPnpmAsync(["exec", "vite", "build"], {
      cwd: tmpDir,
      stdio: "inherit",
    });

    const assetsDir = path.join(tmpDir, "dist/assets");
    const assets = readdirSync(assetsDir);
    const cssFile = assets.find((f) => f.endsWith(".css"));
    const jsFile = assets.find((f) => f.endsWith(".js"));
    assert.ok(cssFile, "vite build must emit a CSS bundle from @j3w1/ui/styles.css");
    assert.ok(jsFile, "vite build must emit a JS bundle");
    const builtCss = readFileSync(path.join(assetsDir, cssFile), "utf8");
    assert.match(builtCss, /\.j3-button/, "built CSS must include J3Button styles");
    assert.match(builtCss, /--color-v5-primary/, "built CSS must include theme tokens");

    await verifyRealBrowserMount(path.join(tmpDir, "dist"));
    await verifyComponentBudgets(tmpDir, stylesGzip);

    execFileSync(process.execPath, ["src/verify-code-fallback.mjs"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    console.log("Clean-install proof PASSED");
  } finally {
    if (localRegistry) {
      localRegistry.server.closeAllConnections?.();
      await new Promise((resolve) => localRegistry.server.close(resolve));
    }
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main(process.argv.slice(2));
}
