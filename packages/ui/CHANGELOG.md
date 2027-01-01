# @j3w1/ui

## 5.8.1

### Patch Changes

- 26cec7f: Make every resting container, bar, code block, inline code span, document page sheet, and layout true black (`#000000`): alias `color.v5.raised`, `color.v5.code-surface`, `color.v5.inline-tint`, and `color.v5.document-page` to `wine-0` (`#000000`), move resting `color.v5.strip` fills in `J3Code`, `J3Ledger`, `J3DocumentViewer`, and `J3SheetViewer` to `color.v5.canvas`, add 1 px separation lines where a resting fill was the only separation (`J3Chart` compact readouts, `J3Sparkline` readouts, `J3StackBar` tracks, `J3SheetViewer` sticky row-number columns and summary bars), preserve incoming chat bubbles at `#070303` via `color.v5.message-other`, and document the rose tint rules (#1151).

## 5.8.0

### Major Changes

- 3f7d329: Remove `J3DateRangePicker` and its `startPlaceholder`/`endPlaceholder` props. Use `<J3DatePicker range />` instead to pick a date range (`{ start, end }`) in one compact 24 px content-width field with one calendar popover on desktop and a stacked scrollable bottom sheet with a Confirm button on touch/narrow screens. Also tighten `J3DatePicker` (single and range) to 24 px pointer-screen height and content-sized widths (#1131).

### Minor Changes

- c96a929: - Add standard optional multi-select (`multiSelect`, off by default, backed by `useMultiSelect`) across `J3List`/`J3ListRow`, `J3Table` (including `stack` card mode), `J3DataTable` (`selectRows` kept as alias), `J3VirtualList`, `J3FileBrowser` (`v-model:selectedIds`), `J3MessageList` (`selection` kept as alias), and `J3DocumentGallery`, with hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges (including off-DOM virtualised rows), Escape/Done exit, polite `aria-live` count announcements, filtered "Select all", and automatic pruning of hidden selected rows (#1133).
  - Behaviour change: `J3MessageList` (`selection` / `multiSelect`) and `J3DataTable` (`selectRows` / `multiSelect`) now keep checkboxes hidden at rest on both mouse and touch (touch long-press starts selection mode) and prune hidden selected rows when filters narrow the list (emitting `update:selected` and announcing the updated count).
  - Draw a label-less `J3Checkbox`'s keyboard `:focus-visible` ring flush on its 16 px box (`outline-offset: -4px`; `#e53935` unchecked, `#f4eeee` checked/mixed) so it does not read as a second concentric square, with no focus frame on plain mouse press.
  - Fix flat `J3SidebarNav` items with a leading `J3Icon` so they use `--v5-size-control-icon-gap` (8 px) column-gap by default (`0px` unchanged for rows without icons).
- a36ff0f: Keep ordinary UI text (`color.v5.text`) at full rose (`#e99499`), add bold rose `color.v5.item-title` (`#e99499`) for item titles in lists, cards, and detail rows, and darken secondary, metadata, and hint roles (`color.v5.muted` and `color.v5.money-label` to `#bd787d`; `color.v5.subtle`, `color.v5.hint`, and `color.v5.money-note` to `#a66a6e`) across second lines and small labels (using `color.v5.muted` on filled `--color-v5-select` surfaces in `J3DocumentCard`, `J3DocumentViewer`, `J3AllocationSplit`, and `J3AssetRow` to keep contrast ≥ 4.5:1) while keeping headings, buttons, links, status colours, borders, and terminal/CLI colours unchanged (#1146).

### Patch Changes

- fa6292d: Make oversized 34 px single-line field controls (`J3TextField` action boxes, `J3SearchField`, `J3AmountField`, `J3ColorField`, `J3FxConverter`, `J3CommandPalette` input, `J3Select` filter, `J3MonthPicker`, and `J3DocsSearch` fallback height) compact 24 px high with inner buttons fitting inside their borders across pointer and touch screens while preserving non-field tap targets and growth for multi-line or enlarged text (#1137).
- f823e4a: Stabilize `J3Graph` narrow-width layout and settle flip animations so 412 px viewports do not overflow node boxes or cross edges over nodes (#1139).
- 9a09f90: Make `J3ApiTable` name chips click-to-copy and keyboard (`Enter`/`Space`) copy again via `J3Code inline`, showing the standard "Copied" confirmation popup (#1148).

## 5.7.0

### Minor Changes

- 836b4da: Add `J3DateRangePicker` for selecting start and end date ranges, and add a `range` option to `J3DatePicker` backed by the same shared calendar implementation. Single-date picking is unchanged.
- 502db0d: Add `J3FollowUpPicker` (Forms > Pickers and ranges) for setting a follow-up in one tap with quick choices (Later today, Tomorrow, This weekend, Next week) or an exact date and time in the same popover panel, with date-only mode, configurable choices/times/working days, time-zone and fixed-clock support, `min`/`max`/`disabledDays` enforcement, overdue indicators, and named form submission.
- a9565a6: Add `J3MonthPicker` for selecting one, several, or a span of whole months (`YYYY-MM`) in a compact 12-month grid with inline year jump, quick picks, Shift-interval selection, form submission support, and responsive bottom-sheet touch layout.
- 289ebbc: Add `variant="navigation"` to `J3Link` for menu and navigation links without underline, with `aria-current="page"` styling for the current page (#1121).
- a7aa481: - Wrap stacked table headers on touch screens while keeping sorting and filtering available.
  - Let chat unread counts, text fields and add-ons, and graph edge-label boxes accommodate larger text. Plain text fields still start at 24 px.
  - Use the same bright label colour for standalone text fields and textareas.
  - Use “No observations” for empty charts and operations plots.
  - Set `showNumbersToggle` to `false` to hide the data table's row-number switch. `showNumbers` still controls the numbered column.
  - `J3Status` now defaults to “Waiting” instead of “Waiting on j3w1” and supports `state="blocked"` with the word “Blocked” and a cross glyph. Custom labels still take precedence.

## 5.6.0

### Minor Changes

- Orca plugin 5.6.0: add generated plugin folder README, rename plugin to `j3w1 Theme` with contribution titles `j3w1 App` / `j3w1 Icons` / `j3w1 Terminal`, shorten listing description, drop duplicate workspace screenshot, and change plugin ID to `j3w1.theme` (#1101).

## 5.5.0

### Minor Changes

- Add sharp 1px square j3w1 file and folder icon theme (`j3w1-icons`) to the Orca plugin (#1090).
- Improve Orca open tab visibility, chat and chrome tokens, and button and selected-row readability (#1091).

## 5.4.0

### Minor Changes

- `J3DescriptionList` array items can set `labelTone` to `violet`, `sky` or `link` to colour and bold a label (#1085).

### Patch Changes

- Use the terminal’s dark red for selected text in Orca’s native chat and editor. Chat also uses the terminal’s light selection text. The editor keeps its syntax colours and uses a translucent fill so find highlights can show through. (#1080)

## 5.3.0

### Minor Changes

- Orca plugin listing update: bundled full-glyph Hack Nerd Font WOFF2 (`contributes.fonts`, minimum Orca `1.4.253`), plugin icon, cover, real screenshots, searchable description, and updated Orca install/Android/release documentation (#1069).

## 5.2.0

### Minor Changes

- b16441b: `J3ScrollArea`, `J3Panel`, and `J3SidebarNav` accept a `refreshing` prop (default `false`) so an open pane with a `scrollKey` keeps its scroll place while its content is emptied and refilled in place. Also fixes smooth `toTop()` and hidden/replaced scrolling-element edge cases in scroll memory.

### Patch Changes

- fc4f378: Install the Antigravity CLI theme from the shared setup menu and document how to update and verify the app themes.
- 212fb16: Improve the Telegram Desktop theme marker and Obsidian link and comment contrast. Target the named Windows Settings background panel across template wrappers.
- f77184c: Make rose (`color.v5.text`) the default text colour across `@j3w1/ui` and reserve near-white (`color.v5.heading`) for titles, current/selected/hovered/pressed items, and filled-surface contrast exceptions. `J3FileBrowser` parent folders now rest in rose and turn near-white only on hover or press, and `tone="bright"` on `J3Text`, `J3Chip`, and `J3Status` now renders `color.v5.bright` (`#ffa2a7`) instead of `color.v5.heading`.
- 5fcf0de: Use the v5 reading rose for ordinary terminal and agent prose. Keep the sixteen ANSI colors intact. Add an importable Antigravity CLI theme.

## 5.1.0

### Minor Changes

- 46549142: J3SidebarNav with a `scrollKey` also remembers which groups are open, for each page of the browser history and after a reload. Browsers without the Navigation API keep the old behaviour. Saving a scroll position (J3SidebarNav, J3Panel, J3ScrollArea) no longer erases the app's own Navigation API state.

### Patch Changes

- 7e85cab7: J3ScrollArea, J3Panel and J3SidebarNav with a `scrollKey` go to the saved scroll place as soon as their content has room for it, also when it arrives later than 1.5 seconds after opening. An app that replaces `history.state` no longer loses the place.
- 53e0d8a4: `J3TimeRange` disables its selection highlight transition under reduced motion (`prefers-reduced-motion: reduce` and `[data-j3-motion="reduce"]`), matching `J3Segmented`.

## 5.0.0

### Minor Changes

- 3954d24: J3Button gets the slot `mark`: a registered J3PlatformMark before the icon and the label. The button keeps its normal colours.
- 07848c4: The docs theme draws an app's plain Markdown pages. The new entry `@j3w1/ui/docs/vitepress-config` has `defineDocsConfig`, which turns code blocks and notes into kit components and writes each page's Markdown and an `llms.txt`.
- 74ce709: New entry `@j3w1/ui/docs/vitepress`: the page frame of the theme's own docs site as a VitePress theme, with `vitepress` as an optional peer. `@j3w1/ui/docs` still needs no VitePress. The frame takes the site's releases in `versions` and emits `openVersions` when its version menu opens, so a site can load that list only then.
- Finance components no longer show a status, day or period that the app did not give. J3Ledger leaves out the status of a row without one ("Recorded" before) and, in a grouped list, puts rows without a day first with no header ("Recent" before). J3PriceChart's `range` and J3TimeRange's `modelValue` have no default ("1M" before), so no range is marked; pass `range="1M"` or `model-value="1M"` to keep it.
- 9d197ff: Finance components no longer fill a missing prop with sample data. If your app relied on one of these defaults, pass the value yourself.
  
  - `J3FxRate`: `rate`, `asOf`, `source` and `ageMinutes` have no default. Without `rate` the card shows "No rate quoted". The line with bid, ask and spread shows only when you pass both `bid` and `ask`.
  - `J3FxConverter`: `rates`, `asOf`, `source`, `ageMinutes` and `feePct` have no default, and `amount` starts at 0. Without a rate for the pair it shows "—" and Convert is off. Without `feePct` no fee is taken and the fee line is left out.
  - `J3Watchlist`: `asOf` and `source` have no default. An item without a name shows its code.
  - `J3PriceChart`: `title` and `asOf` have no default. Without `title` the accessible name is "Price chart".
  - `J3AssetRow`: `name` has no default. Without it the row shows its code.
  - `J3Budget`: `limit` and `period` have no default, and `label` is "Budget". Without `limit` the card shows "No budget cap set".
  - `J3PnLCalendar`: `month` has no default, and `startOffset` is 0, so day 1 sits under Sunday.
  - `J3Reconcile`: without `state` the pair reads "Unmatched", not "Matched", and has no default note.
  
  "As of" and its dot are left out when there is no time. A stale quote without a time reads "⚠ Stale" and its source.
- 0e8f994: - `J3FxRate`: `base` and `quote` have no default. The pair, its coin and `data-pair` show only when you pass both; otherwise the card shows the rate alone.
  - `J3Reconcile`: an unknown `state` reads "Unmatched" without a note, like a missing one.
  - The counts on J3MessageList's jump button and in J3ChatRow, J3FileBrowser, J3Select, J3FileInput, J3Code and J3DocumentViewer read 1,200, not 1200.
  - Tab no longer gets stuck in J3Code's full screen inside a dialog or drawer.
- 36bccd2: J3SidebarNav draws the rows of a closed group when the group is first opened, and keeps them after that. A page with a long menu gets lighter; how the menu looks and works stays the same. Two things to know: server-rendered HTML no longer holds the links of closed groups, so link those pages from somewhere else too, and what the item slot holds in a closed group mounts when the group first opens.
- 74ce709: New Vue helpers: `useToast`, `useConfirm`, `useClipboard`, `useHotkeys`, `useScrollArea`, `useBreakpoint`, `useTokens` and the directive `v-j3-tooltip`.

### Patch Changes

- 042a20c: Reduced motion now also reaches `::before` and `::after`, such as the scroll bar's thumb. In J3FileBrowser the tablist owns only its tabs and the grid only its rows; the tablist is now an empty element that names its tabs with `aria-owns`, so a selector such as `[role=tablist] [role=tab]` finds nothing and should become `[role=tab]`. The button of J3DocsSearch is always named "Search Ctrl K", as it reads; `title` now names only the dialog and its field, so a test that finds the button by the title should use the new name. J3DocumentCard no longer sets `aria-selected`, which its element may not carry; a selected card holds the visually hidden word "Selected" instead, so a test or script that read the attribute should use the `j3-doc-card--selected` class.
- 5cd711e: J3AppBar keeps its controls inside the bar when the window gets narrower and reduced motion is on. Before, the last button could stand outside.
- 966bd19: A `J3Button` beside a `J3NumberField` keeps its light label. The field's own − and + no longer count as a row of buttons.
- 5de5082: `J3Callout` keeps the reading width. Before, it filled its container; set `max-width: none` on it for that.
- a927307: `J3Card` draws a plain card for an address the link rule refuses, such as `javascript:`. A named `J3NumberField` gives a native form the plain number (1234, -5) instead of the text shown, and shows its value again after a form reset, which used to leave it empty. The page no longer scrolls behind an open `J3CommandPalette`, and dragging over the query to a point outside no longer closes it.
- c3c9e66: J3MessageBubble sets its small text (the sender's note, link previews, file sizes and errors) at 11 px on a 16 px line, and leaves 4 px between pictures with a mouse and 3 px on touch. A link preview ends its title with the same arrow icon as J3Link and keeps the space before the "…" of a long description. J3MessageList shows only the day label at the top, with no band behind it, and hides an earlier one when the next touches it. An amount in J3Stat keeps J3Money's own size. Option counts in J3Select and J3Multiselect are 11 px.
- 9568a2c: Escape in J3Code's full screen no longer closes the dialog, drawer or popover around it. J3SheetViewer stays out of full screen after loading or an error. J3DiffView draws comments in italic.
- The label above `J3Composer` has the text colour unless its state is approved, proposed or held.
- 0b262ac: `J3CopyButton` takes the colours of the row it stands in, and its green check and red cross keep their colours there. `highlightCode` colours CSS declarations shown without a rule, such as `color: red;`, as declarations.
- f7e7ec7: A disabled `J3FileInput` and `J3TagInput` tell assistive technology that their dimmed text is disabled too. A `J3Popover` panel drawn in place, as in documentation, no longer grows past a narrow column. The spoken name of a `J3ChatRow` now includes the delivery state of your own message, the trailing value and the state word.
- a0eac2b: The VitePress docs theme follows the j3w1 docs site on touch screens of any width: a 48 px bar with a 44 px place for each button, one column with 12 px on both sides, and the sidebar and contents behind their buttons. With a mouse on a window wider than 840 px nothing changes.
- `J3FileBrowser` explorer: the tab's close button stands 6 px from the tab's edge, not 4, and a group's triangle has the shape and colours of the one in `J3Tree`.
- **J3Chart's gauge** shows its reading inside the ring again, as in the v1.38 design, and the ring stands at the left instead of in the middle. The gauge shows the item's `detail`, or the value and the maximum when there is none, no longer both; screen readers still get both. A text of more than 20 characters (a Chinese character counts as two) wraps below the ring. A gauge without a value and without a detail shows one dash instead of two. The classes `j3-chart-gauge-reading` and `j3-chart-gauge-detail` are gone.
  
  The lines of a **horizontal bar chart** (`type="hbar"`) are 18 px high, so a name that wraps has the design's spacing.
- 3066a86: J3Graph finds the lines of a large graph faster, so the page blocks for less time while it draws. The lines stay the same.
- 2247e48: J3Chart draws every horizontal bar in rose unless the bar has its own colour, and lights it when hovered. J3MessageBubble puts reactions 12 px below the bubble instead of over its edge.
- f2a57f7: - `J3Chart`, `J3Code` and `J3FileInput`: a table view, a code panel or a shortened file name keeps the focus when it stops being a tab stop, for example after a resize. The focus was lost to the page.
  - `J3ScrollArea`: an area that has the focus also keeps it after a change of window.
- 3463712: J3MessageBubble keeps 8 px of space below an attached file's box.
- b7907a4: A link card in J3MessageBubble is named by its own text (title, description and host) instead of a separate label, so a screen reader says what is on screen. A link with a full web address still ends with "(opens in a new tab)". A card without a safe address keeps its label.
- `J3MessageList` with `selection`: the checkbox has a 24 px column, so messages stand 4 px further in. With a mouse, an unchecked box shows while the pointer or the focus is in its row; a checked box always shows, and touch screens show all.
- 7cc7ce8: J3Multiselect's wrapped rows of chips stand 8 px apart, as in v1.38.
- 450770b: Counts and numbers in text read 1,234,567.89 whatever the provider's `locale` is, like money and charts already did, and a negative number gets the real minus sign. `locale` still sets the language of dates, times and sorting.
- c80bd91: Ship one module per source file behind the same entry points, so a bundler with lazy routes loads only the components each page uses. Public imports are unchanged.
- In `J3CommandPalette` every group after the first stands 4 px below the row before it, not 16. The column headings of the `J3FileBrowser` explorer start 8 px in, not 6, and on phones not 4. "Date modified" and its arrow stay whole at the normal text size.
- 214e198: Checkboxes inside J3Popover are rows with 4 px by 8 px of room and 16 px lines, like the options of a list. Its content is drawn sharp at browser zoom 125 % and 150 %.
- f779416: J3PriceChart follows a privacy scope and hides its amounts until a server-rendered page has taken over. J3DataTable sorts numbers by value, so 1.25 comes before 1.5 and -10 before -5.
- ddcfe1e: J3CodeEditor: the time limit of a regular expression search starts when its worker has started. A slow start no longer ends an ordinary search: the result appears once the worker has started.
- 494c6e3: J3ListRow and J3ActivityRow with an action now give `aria-expanded` and `aria-controls` to their button or link alone; before, the row's outer box carried them too, where they are not allowed. A selector that found them on the row should look at `.j3-row-action`. The last photo of a message with more than four photos is named "Open photo 4 of 6, +2 more", without brackets. When the mouse wheel sticks at the end of a scroll area on a page that scrolls as a whole, the page now moves on; before, this worked only inside another scroll area.
- 43363ea: Keep the bar of `v-j3-scroll` on its element for people who prefer reduced motion. Its offset added up there, which could also make the page taller.
- 632117a: The bar that `v-j3-scroll` draws over an element as wide as its page or pane no longer widens that page or pane for a moment when it gets narrower. This does not cover elements with `position: absolute` or `position: fixed`.
- 7803fc3: `J3ScrollArea`'s sideways bar no longer widens the page for a moment when the area gets narrower.
- 5844750: J3SheetViewer copies the selection it shows after a press is cancelled. A selection key used during the press now keeps its selection.
- 880c08a: `J3SheetViewer` gives four decimals only to a heading with the word "rate" or "rates". v1.38 matches those letters anywhere, so "Crates" was shown as a rate. A press cancelled after the sheet shrank no longer selects cells outside it.
- 6f10d5a: J3SidebarNav brings its current item into view when it is all a J3ScrollArea holds, as in a docs layout. Before, only a nav that scrolls itself did. A place the area remembers still wins on Back, Forward and reload.
- e5cf5af: J3SheetViewer draws its number cells in the text colour like the other cells, and J3MilestoneTrack its dates. J3Toolbar wraps its tools onto a second line when the row is too narrow for them.
- 9e6abab: J3Skeleton's lines set their own line height, as in the v1.38 design, instead of taking it from the text around them. Nothing looks different.
- J3Stat's example keeps its trend line clear of the value in a narrow card, and the fixed agents map in J3Graph's gallery example is larger on touch. The API tables describe `pasteLocale`.
- 46476ce: **J3Table and J3DataTable** draw the amounts of a money column at 14 px, as in the v1.38 design. A row whose height comes from its amount is 1 px taller. A J3Money in a `cell` slot now keeps its own size instead of always 12 px; for 12 px, use `size="row"`.
  
  **J3Chart's donut** has v1.38's columns: the legend is wider than the ring, and the chart is lower. When the chart is narrower than 192 px inside, the legend stands below the ring. In the legend the dot is 7 px, the values use the heading colour and line up at the right edge, and the rows stay 24 px high at every text size. A name that does not fit is shortened with "…" and gives way to its value; a value that is wider than its entry ends in "…". The full text stays in the entry's accessible name.
  
  **J3Chart's plot** of a histogram, waterfall, stacked, combo, multi-line or candlestick chart starts 1 px or more further left at the default text size, as in v1.38.
- 0772c77: J3DataTable: the filters under the column headers are drawn as in the v1.38 design. The row has the table's 6 px of padding, a text filter is 34 px high with a 32 px clear button, and a select is as wide as its content instead of its column. The row is 16 px taller with a text filter and 6 px with selects only, and its cells no longer paint the canvas colour, apart from the pinned first one. In a narrow table, the count of selected rows takes its own line only on touch screens; with a mouse it stays beside the first button.
- Erasing the text in J3TimePicker's filter returns to the selected time. Enter used to pick the first time in the list.
- J3TimePicker's arrow keys start from the selected time when the list opens. The first arrow used to jump to the start or the end of the list.
- The docs layout leaves 20 px between the page head and the text on touch, and 12 and 8 px around the page buttons. With a mouse nothing changes.
- 36012c3: The ids that `J3SidebarNav`, `J3CommandPalette`, `J3Graph` and `J3SheetViewer` give their parts can no longer match an id that Vue makes inside an async component. In a server-rendered page a group's button could point at the wrong element.
- b7613ab: - `J3DocumentViewer`, `J3ImageViewer`, `J3SheetViewer` and `J3TextViewer`: in full screen inside a dialog or drawer, Tab stays in the viewer. It could reach the close button of the dialog behind.
  - Dialogs and drawers leave a Tab alone that something inside them has already used, such as the cells of a spreadsheet.
  - `J3ScrollArea`: an area that has the focus keeps it when its content starts to fit, for example when a viewer goes full screen or the window grows. The focus was lost to the page.
- 9265344: J3VirtualList rows have no padding at their end, so end content stands 8 px further right, as in v1.38.
- 5de5082: `highlightCode` colours a part of a Vue template as inside a template, and the code between `{{ }}` in Vue samples.
- The docs layout keeps your place when a page you went Back to loads late and you have just used a section link. In a rare case it showed the older section.
- J3CopyButton with a `value` keeps its normal icon colour beside another button, unless both stand in a J3Cluster or another row container.
- A J3PlatformMark without text stands in the middle of a grouped J3ToggleButton. It stood 2 px too high.
- J3Link draws its letters at the same size as v1.38 at 115 % text size.
- A J3Card or J3Panel in a J3MessageBubble keeps its mono font. It took the font of the message. A J3Card there has 8 px of padding instead of 12, and 8 px of space above it.
- With reduced motion on, a table that an app hides and shows again by `visibility` keeps the colour of its striped rows. In Chrome only the first cell kept it.
- J3VirtualList sets its own 18 px line height. Its rows took the line height of whatever stood around the list.
