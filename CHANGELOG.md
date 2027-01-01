# Changelog

## [Unreleased]

## [5.8.1] - 2027-01-02

### Added

- **Incoming chat bubble role (`color.v5.message-other`):** added `color.v5.message-other` (`wine-50`, `#070303`) so other people's chat bubbles in `J3MessageBubble` and Telegram (`android:chat_inBubble`, `desktop:msgInBg`) stay visibly distinct from the true-black wallpaper while `color.v5.raised` becomes `#000000` (#1151).

### Changed

- **True black at rest and rose tint rules:** changed `color.v5.raised`, `color.v5.code-surface`, `color.v5.inline-tint`, and `color.v5.document-page` (previously `#0d0707`) to `wine-0` (`#000000`), moved resting `color.v5.strip` fills in `J3Code`, `J3Ledger`, `J3DocumentViewer`, `J3SheetViewer`, and native app themes (Orca, Obsidian, Telegram, Windows) to `color.v5.canvas` (`#000000`), added thin 1 px lines where a resting fill was the only separation (`J3Chart` compact readouts, `J3Sparkline` readouts, `J3StackBar` tracks, `J3SheetViewer` sticky row-number columns and summary bars), preserved wine tints for hover/press/selection/drop targets and the Desktop PNG transparency checkerboard, and documented the rose tint rules in `spec/rules/colour.md`, `spec/identity.md`, and `spec/decisions.md` (#1151).

### Fixed

- **Spec and metadata alignment:** updated `spec/identity.md` secondary rose hex values (`#a66a6e / #bd787d`) and aligned `J3ListRow` and `J3DescriptionList` metadata prose in `scripts/lib/ui-metadata.mjs` with `color.v5.subtle` (#1151).

## [5.8.0] - 2027-01-01

### Added

- **Standard multi-select across listing components (`multiSelect`):** added one optional multi-select switch (off by default, backed by `useMultiSelect`) across `J3List`/`J3ListRow`, `J3Table` (including `stack` card mode), `J3DataTable` (`selectRows` kept as alias), `J3VirtualList`, `J3FileBrowser` (`v-model:selectedIds`), `J3MessageList` (`selection` kept as alias), and `J3DocumentGallery`, with hidden-until-hover checkboxes (zero layout shift on reveal), selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges (including off-DOM virtualised rows), Escape/Done exit, polite `aria-live` count announcements, filtered "Select all", and automatic pruning of hidden selected rows (#1133).

### Changed

- **Darker rose second lines with full-rose primary text and item titles:** kept ordinary UI text (`color.v5.text`) at full rose (`#e99499`), added bold rose `color.v5.item-title` (`#e99499`) for item titles in lists, cards, and detail rows, and darkened secondary, metadata, and hint roles — `color.v5.muted` and `color.v5.money-label` to `#bd787d` (`rose-200`), and `color.v5.subtle`, `color.v5.hint`, and `color.v5.money-note` to `#a66a6e` (`rose-125`) — across second lines and small labels in rows, cards, and details (using `color.v5.muted` on filled `--color-v5-select` surfaces in `J3DocumentCard`, `J3DocumentViewer`, `J3AllocationSplit`, and `J3AssetRow` to keep contrast ≥ 4.5:1) while keeping headings, buttons, links, status colours, borders, and terminal/CLI colours unchanged (#1146).
- **Date range in `J3DatePicker`:** consolidated range picking into `<J3DatePicker range />` as one compact 24 px content-width field with one calendar popover on desktop and a stacked scrollable bottom sheet with a Confirm button on touch/narrow screens, and tightened single-date `J3DatePicker` to 24 px pointer-screen height and content-sized widths (#1131).
- **Compact 24 px single-line fields:** reduced oversized 34 px single-line field controls (`J3TextField` action boxes, `J3SearchField`, `J3AmountField`, `J3ColorField`, `J3FxConverter`, `J3CommandPalette` input, `J3Select` filter, `J3MonthPicker`, and `J3DocsSearch` fallback height) to the standard 24 px compact height with inner buttons fitting inside their borders across pointer and touch screens while preserving non-field tap targets and growth for multi-line or enlarged text (#1137).
- **Multi-select resting behaviour:** `J3MessageList` and `J3DataTable` now keep selection checkboxes hidden at rest on both mouse and touch (touch long-press starts selection mode) and prune hidden selected rows when filters narrow the list (#1133).

### Removed

- **`J3DateRangePicker`:** removed the separate two-input `J3DateRangePicker` component and its `startPlaceholder`/`endPlaceholder` props. Replace `<J3DateRangePicker>` with `<J3DatePicker range />`, which keeps the `{ start, end }` model, limits, form field names, presets, and keyboard/screen-reader support in a single field (#1131).

### Fixed

- **Click-to-copy API table names:** `J3ApiTable` name cells now render through `J3Code inline` so clicking or pressing `Enter`/`Space` on an API name copies it and shows the standard "Copied" confirmation popup (#1148).
- **Label-less `J3Checkbox` focus ring and `J3SidebarNav` icon gap:** drew a label-less `J3Checkbox` keyboard `:focus-visible` ring flush on its 16 px box (no second concentric square, no mouse-press focus frame) and restored the 8 px icon gap (`--v5-size-control-icon-gap`) for flat `J3SidebarNav` items with a leading `J3Icon` (#1133).
- **`J3Graph` narrow layout stability:** scoped `J3Graph` narrow-width refresh and settled flip animations so narrow viewports (412 px) no longer overflow node boxes or cross edges over nodes (#1139).

## [5.7.0] - 2027-01-01

### Added

- **Date range picker (`J3DateRangePicker` and `J3DatePicker` range mode):** added `J3DateRangePicker` for picking start and end date ranges, plus a `range` option on `J3DatePicker` backed by the same shared calendar implementation; single-date picking is unchanged (#1111).
- **Month picker (`J3MonthPicker`):** added `J3MonthPicker` for selecting one, several, or a span of whole months (`YYYY-MM`) in a compact 12-month grid with inline year jump, quick picks, Shift-interval selection, named form submission, and a responsive bottom-sheet touch layout, and split the docs catalogue's Forms > Date and time subgroup (#1118).
- **Follow-up picker (`J3FollowUpPicker`):** added `J3FollowUpPicker` for setting a follow-up in one tap with quick choices (Later today, Tomorrow, This weekend, Next week) or an exact date and time in the same popover panel, with date-only mode, configurable choices/times/working days, time-zone and fixed-clock support, `min`/`max`/`disabledDays` enforcement, overdue indicators, and named form submission (#1120).
- **Navigation link variant (`J3Link`):** added `variant="navigation"` to `J3Link` for menu and navigation links without underline, with `aria-current="page"` styling for the current page (#1121).
- **Data table and status controls:** hide the data table's row-number switch with `showNumbersToggle=false` (`showNumbers` still controls the numbered column), and add `state="blocked"` on `J3Status` with the word “Blocked” and a cross glyph (#1116).

### Changed

- **Wording and field label contrast:** changed the default `J3Status` waiting text from “Waiting on j3w1” to “Waiting” (caller-supplied labels keep their wording), updated empty charts and operations plots to show “No observations”, and aligned standalone text field labels with textarea labels (#1116).

### Fixed

- **Responsive growth and touch layout:** stacked table headers now wrap on touch screens while keeping sorting and filtering available; chat unread counts, text field inputs and add-ons, and graph edge-label boxes grow with larger text while plain text fields remain 24 px tall at the default text size (#1116).
- **Reduced motion in `J3DateRangePicker`:** disabled CSS transitions on `J3DateRangePicker` day buttons under reduced motion so pressed or focused days update immediately (#1126).
- **Docs site speed and test stability:** deferred syntax highlighting in collapsed `J3ExampleFrame` source panels (#1107), stabilized the edge-label pill browser test (#1119), and recorded the `v5.6.0` release commit in port guides (#1113).

## [5.6.0] - 2027-01-01

### Added

- **Orca plugin folder README:** generated `ports/orca/dist/README.md` with install, turn-on, update, and remove steps using relative links only so "Read the README" works at a pinned commit (#1101).

### Changed

- **Orca plugin ID, names, description, and screenshots:** changed the manifest ID from `j3w1-theme` to `theme` (published as `j3w1.theme`, keeping the old `j3w1.j3w1-theme` catalog entry frozen), renamed the plugin to **j3w1 Theme** with contribution titles **j3w1 App**, **j3w1 Icons**, and **j3w1 Terminal**, shortened the listing description, and dropped the duplicate workspace screenshot (#1101).
- **Agent handover and entrance alignment:** put release selection first in `agents/consume.md`, generated one shared short start across all seven entrances (`README.md`, `AGENTS.md`, repo and site `llms.txt`, `packages/ui/README.md`, `SKILL.md`, `j3w1-ui init` metadata, and `/use-with-agents/`), added UX pattern links, a pinned no-build HTML route, and a pre-show checklist, and fixed stale copy-mode, SauceCodePro, exception, and floating-pin texts (#1102).

## [5.5.0] - 2026-12-29

### Added

- **Orca file and folder icon theme:** added sharp 1px square j3w1 file and folder icons (`j3w1-icons`) with red folder outlines and rose/semantic file icons (#1090).

### Changed

- **Orca colours and chrome:** made the open editor tab clearly visible, improved chat and chrome token clarity, and made buttons and selected rows readable against theme contrast rules (#1091).
- **Orca plugin listing:** renewed the listing screenshots and description to show the 5.5.0 colours and file and folder icon theme (#1094).

## [5.4.0] - 2026-12-28

### Added

- **Description list label tones:** `J3DescriptionList` array items can set `labelTone` to `violet`, `sky` or `link` to colour and bold a label (#1085).

### Fixed

- **Orca selection:** selected text in chat and the editor uses the theme’s dark red. Chat also uses the theme’s light selection text. The editor keeps syntax colours and lets find highlights show through (#1080).
- **Agent setup guide:** link Claude Code instructions to `AGENTS.md` (#1082).

### Changed

- Updated the development dependencies Shiki and Node.js type definitions (#1076, #1077).

## [5.3.0] - 2026-12-27

### Added

- **Orca plugin page, bundled font, and real screenshots:** added the j3w1 plugin icon, 1600×1000 cover image, real 16:10 Orca screenshots (workspace, diff, and settings), a searchable description from the theme specification, and bundled full-glyph Hack Nerd Font WOFF2 faces (`contributes.fonts`, four faces with prompt icons and license; raises minimum Orca to `1.4.253`) (#1069).
- **Orca Android fallback guide:** documented the recommended server-side **Tango Dark** + **Hack Nerd Font** setup for the Orca Android app until upstream [Orca #84176](https://github.com/stablyai/orca/issues/84176) adds plugin theme support (#1069).

### Changed

- **Orca install and release documentation:** reorganized `ports/orca/README.md` with user installation, theme/font selection, and screenshots first, updated the shell prompt override path to `~/.config/ce-dev/zshrc.local`, and documented renewing Orca plugin pictures, fonts, and descriptions in `docs/release.md` (#1069).

## [5.2.0] - 2026-12-26

### Added

- **Scroll place while refreshing:** `J3ScrollArea`, `J3Panel`, and `J3SidebarNav` accept a `refreshing` prop (default `false`) so an open pane with a `scrollKey` stays put while its content is emptied and refilled in place (#1034).
- **Antigravity CLI theme:** added an importable Antigravity CLI theme installed from the shared setup menu (`node setup.mjs --ports antigravity-cli`), using the reading rose for ordinary terminal and agent text while keeping the sixteen ANSI colors intact.

### Changed

- **Less near-white:** rose (`color.v5.text`) is now the default text colour across `@j3w1/ui`, reserving near-white (`color.v5.heading`) for titles, current/selected/hovered/pressed items, and filled-surface contrast exceptions. `J3FileBrowser` parent folders rest in rose and turn near-white only on hover or press, and `tone="bright"` on `J3Text`, `J3Chip`, and `J3Status` now renders `color.v5.bright` (`#ffa2a7`) (#1051).

### Fixed

- **Scroll memory edge cases:** fixed smooth `toTop()` and hidden or replaced scrolling-element edge cases in scroll memory (#1034).
- **App theme readability:** improved the Telegram Desktop theme marker, Obsidian link and comment contrast, and Windows Settings background panel targeting across template wrappers; updated the Antigravity CLI README install URL to pin `v5.2.0` and documented refreshing `orca-plugin` and `orca-catalog.json` during releases.

## [5.1.0] - 2026-12-25

### Added

- **Remembered sidebar groups:** `J3SidebarNav` with a `scrollKey` now remembers which groups are open per browser history entry and across reloads (via the Navigation API when available), while preserving the app's own Navigation API entry state across scroll saves (#585).

### Fixed

- **Late-loading scroll restoration:** `J3ScrollArea`, `J3Panel`, and `J3SidebarNav` with a `scrollKey` restore the saved scroll place as soon as content has room for it, even when content arrives more than 1.5 seconds after opening, and keep the place when an app replaces `history.state` (#1028).
- **Reduced motion in `J3TimeRange`:** disabled the selection highlight transition under `prefers-reduced-motion: reduce` and `[data-j3-motion="reduce"]`, matching `J3Segmented` (#1024).
- **Docs site and documentation:** fixed two docs site layout issues caught by expanded page and phone checks (#990), recorded phone choices (D-096), and documented the `pnpm` skills notice (#1032).

## [5.0.0] - 2026-12-25

5.0 is a new kit. `@j3w1/ui` is now a Vue 3.5 component library, the tokens have
new names, and the docs site is rebuilt. The last tagged release is `v3.0.0`;
4.0.0 was never tagged. The smaller changes between the 5.0 alpha and 5.0.0 are
listed one by one in `packages/ui/CHANGELOG.md`.

### Changed: you need to act

- **Vue components instead of Custom Elements.** `@j3w1/ui` 4.x registered
  `<j3w1-…>` elements. 5.0 exports 153 Vue components, such as `J3Button`, and
  needs `vue` 3.5. Migration: import the component from `@j3w1/ui` (the ten for
  docs pages from `@j3w1/ui/docs`) and `@j3w1/ui/styles.css` once. The entries `register`, `components/*`,
  `styles/*`, `enhance/*`, `frameworks/*`, `examples/*` and `contracts/*` are
  gone, and so is copying component source into an app.
- **The 4.x tokens are gone** (D-095). Every 4.x role and primitive is removed,
  with the profiles `heritage-ansi` and `extended` and every `[data-profile]`
  block. Migration: use `--color-v5-*` for colours and `--v5-*` for sizes, type
  and motion. `--color-terminal-*`, `--font-weight-*`, `--radius-none` and
  `--density-compact-*` keep their names and values.
- **Compact is the only density** (D-038, D-087). The larger mode and its
  `--density-comfortable-*` tokens are removed. The `data-density` attribute can
  be deleted.
- **`J3MessageList`'s empty thread** (since the alpha). The `empty` slot is drawn
  as it is; the list no longer puts padding, centring and a muted colour around
  it. Migration: slot text is now start-aligned, in the normal text colour and at
  the reading size; an app that wants the old look sets it on its own content.
  Without the slot the list now shows a `J3EmptyState` titled "No messages"
  instead of a plain line.
- **Finance components no longer fill a missing prop with sample data** (since
  the alpha). Rates, fees, limits, dates, sources and the "1M" range have no
  default, and without a rate `J3FxConverter` keeps Convert off. Migration: pass
  each value your app shows, for example `range="1M"` on `J3PriceChart`. The full
  list per component is in `packages/ui/CHANGELOG.md`.

### Added

- **Components** for layout, forms, navigation, data, charts, finance, documents,
  messaging, developer tools and docs pages. Each has a brief in
  `exports/ui/briefs/` and a contract in `exports/ui/contracts/`.
- **Optional entries.** `@j3w1/ui/code` (Shiki), `@j3w1/ui/documents` (PDF.js),
  `@j3w1/ui/docs`, and `@j3w1/ui/docs/vitepress` with
  `@j3w1/ui/docs/vitepress-config` for an app's own docs site.
- **Command line.** `j3w1-ui init` wires an app, and `j3w1-ui check` finds native
  controls, colours outside the palette and copied core styles.
- **Docs site** with a page for every component, token group, pattern and app
  theme. Old links are redirected.

### App themes

- All app themes use the 5.0 tokens and are generated again.
- **Telegram port**, experimental after integration with D-033; the prior
  3.1.0 files were accepted on Telegram for Android 12.10.6 and Telegram Desktop
  7.2.9 on Windows (cloud route, 2026-10-06). Both regenerated files need new
  import checks; direct file import and Linux/macOS were not exercised. It retains Android text selection with the
  D-036 tint. `ports/telegram/` generates the official
  Telegram for Android `.attheme` and Telegram Desktop `.tdesktop-theme`
  (palette plus a 1×2 background in a stored, fixed-date zip) from one
  mapping of default roles. Every upstream key at the pinned DrKLO/Telegram and
  lib_ui revisions is mapped, inherits from a mapped key or is listed with a
  reason, so unmapped keys cannot fall back to Telegram's light defaults
  unnoticed. Rose body text, bright-rose names, dark bubbles above a black to
  red-black wallpaper. It consumes canonical roles only, including D-035's
  accent surface, with no blends or alpha of its own.
- One Telegram Cloud Theme serves both clients from one `t.me/addtheme/<slug>`
  link. The owner fills it with Telegram's own Theme Editor (Import file, then
  save; no API application), or optionally with `npm run telegram:publish`.
  The publisher needs `api_id`/`api_hash`, adopts the same recorded theme and
  verifies both documents by download. `cloud.json` records the theme the owner
  created in the editor; the README leads with file import until the owner has
  verified the link on both clients. Because the editor fills every key a file
  leaves out with Telegram's stock colours, the files now write inherited keys
  with the value they inherit. They also set the 77 legacy Android keys the
  editor still writes, so no Telegram blue or green enters the cloud theme. The
  Android file and voice buttons draw the canonical on-action foreground on a
  dark-red circle, as Desktop does, instead of rose on rose. An opt-in `telegram` job publishes changed
  files after `release-gate` on `main` only; it is not configured. The pinned
  `teleproto` MTProto client is used only by the publisher.
- Port emitters may return byte artifacts (`{path, bytes}`), written and
  drift-checked byte for byte.

## [4.0.0] - 2026-09-28

- Windows: admit the first existing native Notepad caption without touching its
  public title API, tabs, geometry or window buttons. Under the owner-approved
  Notepad-only policy, an unknown original caption resets to Windows' default
  on rollback; known originals and later app requests keep exact restoration.

- Windows: admit the measured WebView2 154.0.4258.62 public rendering boundaries
  after its runtime update left Markdown previews in native gray. Preserve full
  module identity checks, document bytes and existing background restoration.

- Windows: attach Notepad's system-composition dependency to its existing WinUI
  dispatcher before creating the tab-island brush. WinUI owns queue shutdown;
  exact original backdrop restoration and native caption boundaries remain.

- Windows: retain Notepad's tab ContentIsland as a strong COM peer; the observed
  object does not support weak references. Preserve closed-target and recovery
  guards, and cover non-weak-reference lifetime in the native regression.

- Windows: theme the observed Notepad tab ContentIsland backing through its
  public composition property, reusing exact brush ownership and recovery.
  The separate first-window native caption strip remains unresolved.

- Windows: map the input-language picker outer control and popup border through
  the existing pinned taskbar adapter and single installer journal.

- Windows: map hardware volume/brightness flyout backgrounds and tracks and
  input-language picker backgrounds and native list states through the existing
  pinned taskbar adapter and single installer journal.

- Windows: correct Paint Selection and Brushes' custom split-button outer
  transitions and cached neutral edge stops, preserving exact native recovery,
  protected artwork resources and later application color writes.

- Windows: remove owned cosmetic button background transitions instead of
  assigning zero duration, which still permits compositor interpolation.
  Retain native transition objects for recovery and refuse later app replacements.

- Windows: retain the original transition contract when normalizing transparent
  button backgrounds after the owned hover-transition replacement, avoiding
  interference between the two corrections while preserving native recovery.

- Windows: refresh stable SplitButton parent brush bindings through the existing
  owned chrome-property lifecycle, preserving native hover states and exact
  local-value recovery rather than painting over each inner button.

- Windows: route Calculator caption and toggle controls through the shared
  button hover correction and theme cached checked-state storyboards with the
  same state palette as setters in Calculator, Notepad, Paint and Terminal;
  include independently animated RootGrid fills in the owned transition scope.

- Windows: prevent the observed neutral button-background interpolation in
  admitted templates using a private immediate transition, preserving exact
  original objects for the existing single-script rollback lifecycle.

- Site: restore the token inspector when a native token link receives focus
  before enhancement startup; retain that focus and the existing keyboard order.

- Windows: render exact generic folder glyphs in Explorer clipped-label popups
  through the existing owner-checked folder renderer and single-script lifecycle.

- Windows: preserve transparent button hit testing and native animation while
  normalizing observed white transition endpoints to the mapped normal
  background RGB, with exact local-value rollback.

- Rose prose and inherited bold across the canonical theme; dedicated heading
  and highlight roles (D-033), with audited selection/on-fill exceptions.
- Generated Windows native and Windhawk port with pinned installation lifecycle
  (D-034). See the Windows guide and typography migration note.
- Windows classic-menu keyboard focus uses the strong red menu fill and a red
  outline on the recorded host. Downstream installations receive this bounded
  correction through the existing single-script update and rollback actions.

- Settings standard-button templates use the complete secondary-action state
  ladder instead of retaining native accent/gray brushes. Commands and layout
  remain native; setup and offline rollback share the existing installer.

- Settings owns its focus and tooltip resource overrides, preserving native
  focus geometry and leaving the other shell stylers unchanged. The existing
  single installer applies and restores these mappings.

- Settings tooltips map the observed template brush aliases and owning control,
  preserving native timing and content while using square raised/rose surfaces.

- Settings maps native switch state brushes and ordinary progress track/fill
  resources to existing component roles, retaining values and status semantics.

## [3.1.0] - 2026-09-27

Additive minor preparation, following the first downloadable application-port
precedent (1.2.0): Obsidian joins the public port contract. This prepares
`v3.1.0`; no tag, release, Community-directory submission or publication is
performed. `theme.json.release` continues to identify the published v3.0.0.

- **Obsidian port** (experimental). `ports/obsidian/` generates native
  `manifest.json` and dark-only `theme.css` from default semantic roles, with a
  complete mapping/capability partition. The visible theme and author are
  j3w1. Public minimum 1.13.4 is backed by source audits of 1.13.4 and 1.13.7;
  status stays experimental and `testedVersions` empty until a real import.
- Native variables preserve the surface/text hierarchy, separate focus and
  selection, square geometry, monochrome code and all mono fallback families.
  Scoped gaps cover prose roots, compact command results, selected indicators
  and filled-focus colors; user font sizes/zoom and keyboard behavior remain
  native. The README records every selector and host deviation.
- Emitters now return complete arrays of text artifacts. Safe, unique declared
  and emitted paths must agree before writing any port artifact. Same-input
  hashes preserve all six existing port files; version-only headers/metadata
  and current token-export digests change separately for 3.1.0.
- Downloads, capabilities, usage and site copies follow existing generators.
  Downstream: native Obsidian installation copies two files at one pinned
  revision into the vault theme folder and selects the Dark base scheme;
  restore the previous two files or select the previous theme to roll back.
  Published v3.1.0 links require the separately authorized release action.
  Canonical roles, values, focus/selection rules and licensing do not change.
- **Obsidian on Android** uses the same port and the same two artifacts. A
  reviewed POSIX `sh` helper, `ports/obsidian/install-android.sh`, is served
  beside `install.ps1` for Termux and device-storage vaults. It keeps the
  Windows helper's checks and messages, and replaces the whole `j3w1` folder
  by renaming within `themes/`. It refuses a folder holding anything but the
  pair, reports success only once the pair is exactly in `j3w1`, and deletes
  nothing when a swap fails, is stopped by a signal it can catch, or notices
  the vault folders changed. `ANDROID.md` covers storage, a manual fallback,
  recovery after an abrupt stop and rollback. Its tests run the real script
  against scratch vaults; no Android import is recorded.
- Ports and real-import evidence can name `android` as a platform. Obsidian's
  `targetVersions` are now the audited 1.13.4 and 1.13.7 instead of `1.13.x`,
  which no recorded version could ever match.

## [3.0.0] - 2026-09-26

Major under the versioning rule: D-032 changes approved values (terminal slot
6 and the prompt text) and removes `color.primitive.ansi-readable.6`.
Consumers pinned to 2.x keep the old values until they upgrade. The terminal
kit is replaced by one folder per app under `ports/`. Backups made by the
v2.0.0 terminal kit restore with the new installers (on the devbox, set
`J3W1_THEME_STATE_DIR` first; see Downstream below).

- **ChatGPT port** (experimental). `ports/chatgpt/` sets the ChatGPT desktop
  app's Appearance to two presets: **j3w1 Signature** (bright rose
  `color.text.bright` on true black, contrast 46, recommended) and **j3w1
  Reading** (`color.text.default`, contrast 52). Each has a settings table and
  a `codex-theme-v1` import string, generated from `ports/chatgpt/src/presets.json`
  and checked by a strict schema. A theme string ChatGPT itself exported can be
  recorded in `ports/chatgpt/evidence/`; generation then stops if the port's
  format differs from the newest one. Until then the port stays experimental,
  and the strings count as verified only once imported into a real build.
- D-031 **Faster CI.** CI now picks the checks each change needs
  (`scripts/ci/select.mjs`, `scripts/ci/proofs.json`), and `release-gate` is the
  only required check. On `main`, a change to the site runs the whole browser
  matrix in parallel jobs by project, merged into one evidence report; a change that
  does not touch the site deploys nothing. Tests run in parallel, and the page
  axe scan is split into two halves that together cover the same rules.
- **One folder per app.** Everything for Orca is in `ports/orca/`, for Claude
  Code in `ports/claude-code/`, for Codex in `ports/codex/`: the theme file,
  the installer and one plain guide (install, update, restore, what it
  changes, limits). `ports/README.md` says which one you need.
  `tools/terminal-kit/` is removed; its role maps are now each port's
  `host.json`, its devbox library is `scripts/lib/host-install/`, and its tests
  are `tests/orca-install.test.js` and `tests/host-install.test.js`.
- **Values come from the same commit as the installer.** `kit.json` and its
  separate release pin are gone. The Windows bootstrap, now
  `ports/orca/install/Get-J3w1Orca.ps1`, downloads `ports/orca` and the export
  at one commit into `%LOCALAPPDATA%\j3w1-theme\orca\releases\`, checks the
  export against `exports/digests.json` from that commit, and with `-Apply`
  installs and checks in one step. The devbox installers read git objects at
  HEAD, at `--revision`, or at a release tag. Update takes tags from v3.0.0
  on (earlier tags have no installer and are refused). The Windows state
  folder is unchanged, so backups made by the terminal kit still restore.
- **Claude Code and Codex are ports** (experimental): generated
  `ports/claude-code/dist/j3w1.json` and `ports/codex/dist/j3w1.tmTheme`, a
  full role mapping and capabilities, and installers
  (`node ports/claude-code/install.mjs`, `node ports/codex/install.mjs`) that
  share one implementation with the emitters. Each installer restores only its
  own host. Their state defaults to `${XDG_STATE_HOME:-~/.local/state}/j3w1-theme`
  (`J3W1_THEME_STATE_DIR`; the old `J3W1_TERMINAL_KIT_STATE_DIR` still works,
  with a warning). `schemas/port.mjs` now lists the port formats as a closed
  list.
- `theme.json` gains an optional `release` (tag and commit). The port guides
  print copy-paste install commands pinned to that commit, with nothing to
  fill in; until it is recorded they say the commands come with v3.0.0.
- The Orca Test specimen shows the Agnoster prompt in the D-032 prompt roles,
  and its Codex preview follows the Codex theme's own scopes.
- Downstream: install from the new guides. On the devbox, set
  `J3W1_THEME_STATE_DIR` to the folder `J3W1_TERMINAL_KIT_STATE_DIR` named.
- D-032 **Coral slot 6 and a fixed prompt background.** Terminal slot 6 is coral
  `#ff7a66` (7.77:1), so names that code highlighters draw in slot 6, such as
  PowerShell cmdlets in Claude Code, stand apart from the rose text. A new role,
  `color.terminal.prompt-bg`, keeps the Agnoster prompt on the heritage
  `#8c1212` in every profile; its text, `color.terminal.prompt-text`, is bright
  rose `#ffa2a7` in the default profile. `heritage-ansi` values are unchanged.
  Downstream: set your prompt's directory segment to these two colours (24-bit),
  not to slot 4. Major under the versioning rule: this changes approved values
  (slot 6, prompt text) and removes `color.primitive.ansi-readable.6`.

## [2.0.0] - 2026-09-26

Major under the versioning rule: D-029 changes approved values (ten terminal
slots and five syntax reds). Consumers pinned to 1.x keep the old values until
they upgrade.


- D-029 **Readable terminal and code reds.** The default profile's terminal
  roles now carry the readable heritage sixteen: every slot that fell below
  4.5:1 keeps its hue and saturation with its lightness raised, and slot 8
  stays the deliberately dim tier (3.01:1). Slots 1 `#e84b4b`, 4 `#e53131`,
  6 `#bb696c`, 8 `#b71c17`, 9 `#ea3833`, 10 `#dc4f49`, 12 `#db433a`,
  13 `#ed5360`, 14 `#e6565a`, 15 `#b17e81`; slots 0, 2, 3, 5, 7 and 11 are
  unchanged. Inline code, links and keywords that programs draw in slots 4
  and 12 become readable (2.1:1 → 4.6:1).
- The code editor's syntax reds lift slightly so they stay readable inside a
  selection: keywords and tags `#f73f35` → `#f7463c`, properties, headings
  and invalid text `#e53935` → `#e95551` (4.51–4.52:1 in the selection, up
  from 3.81–4.38:1). Interface reds are unchanged.
- D-030 **Hued syntax roles.** `color.code.hued.*` is an opt-in set for hosts
  that want coloured code: strings green `#86a46f`; numbers, constants,
  functions, attributes and escapes amber `#c9973f`; types and properties blue
  `#7e9ebb`; operators `#ffa2a7`. The reference code editor stays monochrome;
  the terminal kit's Codex theme opts in with its 2.0.0 pin.
- New role `color.terminal.prompt-text` (D-029): the prompt's path segment draws
  dark text on the brighter slot 4 in the default profile and keeps the
  historical light text in `heritage-ansi`.
- The `heritage-ansi` profile keeps every historical value byte for byte;
  `color.primitive.ansi.*` is unchanged, and the new values live in
  `color.primitive.ansi-readable.*`, `color.primitive.red.810` and
  `color.primitive.red.860`.
- The Orca, Ghostty and Warp ports regenerate with the new slots. Hosts that
  set their own palette (CE Devbox's shell palette, an Agnoster prompt's
  directory text) follow in their own repositories.
- `tools/terminal-kit/`: installs the default profile into Orca on Windows,
  Claude Code and Codex, with backups, verification and key-level restore
  (#53). In this release it still pins 1.2.0; a follow-up moves the pin to
  2.0.0 and maps the Codex theme to `code.hued.*`.
- Downstream: consumers of `color.terminal.ansi.*` and the five `code.syntax`
  reds receive new values; hosts that mirror the palette (shell palettes,
  prompts with light text on slot 4) should update with the release.
- Install pins in `docs/ui-consumption.md` and the package README now name
  2.0.0. The version moves to 2.0.0, so version-stamped exports and every
  component's version and implementation id regenerate once.

## [1.2.0] - 2026-09-25

- Add the first application ports, all experimental, for the default profile's
  terminal colours:
  - `ports/orca/`: a Ghostty-format config for Orca's **Import from Ghostty**.
    It carries the colours, selection, pane divider, and the terminal font
    family and size. That import has no parse time limit, unlike Orca's YAML
    import, which can time out on slower Windows machines.
  - `ports/warp/`: a Warp custom theme, which Orca's **Import from YAML** and
    **Import from Warp** also read.
  - `ports/ghostty/`: a Ghostty theme file.

  Each role a format cannot carry is recorded with a reason. The files pass
  Orca 1.4.209's own parsers, but no real import is recorded yet, so none is
  verified.
- `npm run generate` now writes port files from their mappings
  (`scripts/lib/port-artifacts.mjs`), so no port hex is hand-edited.
- Make theme files easy to download:
  - a generated Downloads table in the README with links pinned to the release tag
  - a copy of each file served at `/theme/ports/<id>/<file>`
  - a download link on the Ports page
- `@j3w1/ui`: each component's `implementationId` now hashes its definition
  and the exact emitted modules its class reaches, instead of the whole
  lockfile and every build script (#50). A dependency or tooling change that
  leaves a component's runtime code alone no longer changes its id. Repeat
  registration still requires identical runtime code.
- `@j3w1/ui`: the bundled `entities` licence notice now comes from the copy
  parse5 actually bundles. The licence text is unchanged.
- Install pins in `docs/ui-consumption.md` and the package README now name
  1.2.0.
- Downstream: no token values change. The version moves to 1.2.0, so
  version-stamped exports and every component's version and implementation
  id regenerate once.

- #2: add pinned semantic release comparisons, explicit dependency impact,
  Markdown/JSON migration reports, and static historical specimen comparisons.
  Missing historical evidence remains unsupported; proposed/heritage status
  remains visible. Downstream: additive derived report schemas and build-time
  diagnostics only; no token values, consumer writes or port verification.

## [1.1.0] - 2026-09-09

- D-025: theme single and multiple choice controls in the package, portal and
  Vue demo. Preserve native form ownership, constraints, events and reset behind
  the themed interface, with the original control as a no-JavaScript fallback.
  Provide a supported enhancement for existing application controls and document
  its lifecycle. Keep the immutable 1.0.0 package and tag intact.
- Give command palettes a full-width search field beneath a clear label.
- Add a themed date calendar, time editor and step buttons, including explicit
  parsing and constraint support where the browser treats date/time inputs as text.
  Theme checkbox, radio, range and file-button chrome with the shared control styles.

## [1.0.0] - 2026-09-09

- Correct the Vue demo's shared grid minimum size at narrow widths and use
  semantic command actions for its navigation palette. Verify every demo
  destination at desktop, narrow and zoom widths. This website correction
  leaves the versioned component package and canonical token values unchanged.

- **#37:** ship all 67 inventory entries through `@j3w1/ui`, with typed modular
  exports, complete standalone copy bundles, framework examples and bounded
  package/copy/mapping task kits. Agents can consume the release tarball without
  reconstructing component behavior or dependencies. npm publication remains an
  owner release action.
- Replace the homepage with a static design-system portal and retain the full
  specification at `/theme/reference/`. Add the Vue 3 JavaScript demo at
  `/theme/demo/`, with resettable synthetic workflows and complete component
  discovery. Document installation, copying, native forms, framework binding,
  lifecycle, dependency closure, migration and artifact verification.
- **D-024:** give links the existing strong red `#f73f35` role, persistent
  underlines and near-white hover text. Preserve the heritage link assignment.
  Use existing approved roles for red graphs, bright rose table headings,
  regular rose table values, near-white page titles and muted supporting text.
  Downstream: update token and component styles together; pinned consumers retain
  their previous appearance until they deliberately upgrade.
- Add isolated packed HTML/Vue/React/Astro consumers, cross-browser runtime and
  copy checks, payload budgets, and evidence tied to the exact tarball and
  verification protocol. CI requires these checks before Pages deployment.

- **1.0.0 / #37 / D-023:** adopt the owner-selected True Black / Rose foundation.
  Canvas, sunken, input, surface-code and surface-terminal become true black;
  chrome becomes `#090707` and panels become `#100c0c`. Preserve original
  foreground, red accents, other semantic colors and historical ANSI profile.
  This is a major contract change. Existing pinned consumers do not update
  automatically; see `docs/true-black-rose-migration.md` for the exact impact.

- #15, #16, #19: add a pinned one-way Figma Variables bridge with external
  ownership receipts, a local validation/recovery composition, and a draft
  five-field form builder. Reuse canonical field templates and bounded JSON
  definitions; preserve values through recovery and exclude them from exports.
  Publish explicit API, account, no-JS and simulation limits. No token values,
  profile approvals, native port claims or persistence behavior change.

- #3: preserve optional target Sass settings through the private framework
  style plugin, verify its installed/locked toolchain, and record adapter
  entry points and aliases for reproducibility.

- #14: generate a capability explorer and shared task-kit mapping catalogue
  from real port inputs. Keep empty catalogues honest, require explicit role
  classifications, separate declared status from fresh import evidence, and
  withhold resolved artifact values when their token digest is stale.
- #3: add an independently authored private framework diagnostic command.
  Licensed prerequisites and results stay private; public checks exercise
  prerequisite reporting, exact mismatch detection and guarded preparation.
  A completed diagnostic run does not certify an application port.

- #6, #8, #9, #10, #12, #17, #18: add bounded component workbenches,
  isolated revision-aware previews, real viewport comparisons, anatomy
  measurements, contrast and motion inspection, and reviewed public issue
  drafts for components and tokens. Shared links omit entered specimen text
  by default; reporting always omits it. Static normative content remains
  available without JavaScript. These are diagnostic tools, not new theme
  rules or accessibility certification.
- Apply the owner-directed D-015 clarification while preserving current
  component appearance: document actual pressed button borders and focus
  roles, distinguish dialog semantics from destructive tone, and correct the
  default confirmation's alertdialog role. Formal decision status remains
  owner-managed. Complete overflow-tab panel relationships and share parsed
  specimen ID rewriting with recipe generation.

- Fix inline swatch interaction when hover media queries report false despite
  working mouse input. CSS hover controls the morph; mouse and pen events
  control the popup, excluding touch. Downstream: D-014 compatibility only;
  the 16px to 17.4px scale and token values are unchanged.

- #13: add a deterministic task-kit builder shared by the browser and CLI,
  with selected contracts, preserved global rules, token closure, pinned
  source hashes and separate derived-file digests. Standard/minimal modes
  differ only in optional recipes. Both kit commands refuse existing output
  directories and redirected paths; legacy `--strict` keeps its meaning.

- #7: generate scoped standalone button, text-field and dialog references from
  maintained sources, with token closure, source digests, license notices and
  no-JavaScript downloads. Copying with distinct instance prefixes preserves
  labels and ARIA relationships. Dialog modal behavior remains host-owned.

- Make inline color-match popups follow the pointer within their circle and
  dismiss on hover loss, with post-scroll hit testing. Document this D-014
  feature on the single-page specification. Downstream: presentation only;
  token values and the keyboard token inspector retain their contracts.

- #5: generate a semantic token usage index with source locations, aliases,
  declared component/port references and contrast declarations. Add exact
  filters and persistent token detail pages with a static no-JavaScript path.
  Downstream: additive schema-version-1 `exports/token-usage.json`; consumers
  fetch it at the same revision as their existing contracts.

- Keep specification tables compact with readable columns, intact copy labels
  and keyboard-accessible local scrolling, including tables rendered from
  Markdown. Token and component values are unchanged.

- #11: preserve test-file coverage and publish separate, digest-bound execution
  evidence with a static matrix, explicit manual gaps and progressive filtering.
  Downstream: schemaVersion 1 coverage adds `testImplemented`; `tested` keeps
  its original meaning. Execution evidence has its own schema and is published
  after tests without changing the specimen artifact.

- #1: generate exact inline hex previews throughout the static page and token
  inspector, including alpha, all matching token paths and reduced motion.
  Downstream: presentation only; copy text, token values and CSS exports are
  unchanged. D-014 records the owner-authorized preview geometry exception.

- #4: unify pending-role consumption around pinned use-and-report, separate
  approval from deprecation and release numbering, and expose decision links.
  Downstream: resolved tokens and component values gain additive `decisionId`
  and `eligibility` metadata; existing status/value fields and schemaVersion 1
  retain their meanings. Blocked mappings have no automatic replacement.

All notable changes to the j3w1 theme specification. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow the
policy in `README.md` (roles and approved values are the public contract).

## [0.1.0] - 2026-09-06

The first public specification: the j3w1 identity as versioned tokens,
component rules, one generated page and machine exports for agents.

### Added

- **Tokens.** `default` (approved), `heritage-ansi` (the sixteen historical
  slots, exact) and the proposed `extended` overlay, in DTCG 2025.10 form with
  provenance on every primitive. The D-001 status hues (amber, green, blue)
  and the D-003 text corrections (`text.subtle`, `text.disabled`).
- **Specification.** Identity, foundations with the state rules and the focus
  contract, accessibility with the recorded limitations, portability, and the
  decision log D-000 to D-012.
- **Components.** 47 across nine families, every one specified and
  demonstrated with a full state matrix; ten core components carry browser
  tests. Four composed specimens: settings panel, administrative form,
  filterable table, i3 window frame.
- **The page.** One long specification at https://j3w1.github.io/theme/ with
  token tables, specimens, stress fixtures, sixteen non-examples, the contrast
  report and the coverage ledger. Everything normative is in the initial HTML.
- **For agents.** `agents/consume.md`, the compact and full Markdown exports,
  per-component JSON and briefs, resolved tokens, CSS custom properties,
  `llms.txt`, digests, and the `theme.lock.json` convention. The fresh-agent
  consumption test passes on `text-field`.
- **Gates.** 853 declared contrast pairs measured unrounded; base-path,
  consistency, private-material, keyboard, axe, reflow, reduced-motion, no-JS
  and print checks; generated artifacts committed and drift-checked.

### Notes

- No native application ports are published. Historical implementations are
  catalogued in `references/` and are not supported downloads.
- Decisions D-005 to D-012 are still `proposed`; the roles they cover are
  implemented as listed and named in the compact export.

[0.1.0]: https://github.com/j3w1/theme/releases/tag/v0.1.0
[1.0.0]: https://github.com/j3w1/theme/releases/tag/v1.0.0
