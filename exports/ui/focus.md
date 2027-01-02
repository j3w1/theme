# @j3w1/ui 5.8.1 — focus rings

Theme 5.8.1

A component's own ring is 1 px solid v5 focus red, or v5 heading where it sits on a red fill, shown on keyboard focus only, never after a mouse click; a part built from another component draws that component's ring. Offsets are exact values, outside or inside the part's edge. The check is packages/ui/tests/browser/focus.spec.mjs.

| Component | Part | Ring |
| --- | --- | --- |
| J3Cluster | none | no focusable element of its own |
| J3Grid | none | no focusable element of its own |
| J3Icon | none | no focusable element of its own |
| J3Kbd | none | no focusable element of its own |
| J3Match | none | no focusable element of its own |
| J3Popover | The default trigger | J3Button's ring |
| J3Popover | The panel, focused when it has no control of its own (tabindex -1) | no ring, as a programmatic focus target |
| J3Popover | The panel's scroll area viewport, when its content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Provider | none | no focusable element of its own |
| J3ScrollArea | The viewport, when its content scrolls (tabindex 0) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Stack | none | no focusable element of its own |
| J3Status | none | no focusable element of its own |
| J3Thumbnail | The zoom button | 1 px solid v5 focus red, 2 px outside its edge |
| J3Tooltip | none | no focusable element of its own |
| J3VirtualList | Its scroll area's viewport, when the list scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Button | The button (secondary, tertiary and danger) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Button | A primary button, whose frame clears while the ring shows | 1 px solid v5 focus red, 1 px outside its edge |
| J3Field | none | no focusable element of its own |
| J3Fieldset | none | no focusable element of its own |
| J3Checkbox | The row's button: the box and its label | 1 px solid v5 focus red, 1 px outside its edge |
| J3Switch | The switch row: the track and its label | 1 px solid v5 focus red, 2 px outside its edge |
| J3Wizard | Back | 1 px solid v5 focus red, 2 px outside its edge |
| J3Wizard | Next or Finish | 1 px solid v5 focus red, 1 px outside its edge |
| J3Wizard | The step body, focused when all actions become disabled (tabindex -1, out of Tab order) | 1 px solid v5 focus red, 1 px inside its edge |
| J3TextField | The input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3TextField | The clear ×, while there is a value to clear | 1 px solid v5 focus red, 1 px inside its edge |
| J3Textarea | The textarea | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3NumberField | The input (the − and + buttons sit outside the tab order) | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3SearchField | The input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3SearchField | The clear ×, while there is a query to clear | 1 px solid v5 focus red, 1 px inside its edge |
| J3RadioGroup | The group's one tab stop: the chosen row, else the first enabled row | 1 px solid v5 focus red, 1 px outside its edge |
| J3Segmented | The group's one tab stop: the chosen segment, else the first enabled segment | 1 px solid v5 focus red, 1 px inside its edge |
| J3FileInput | The native file input, with the ring drawn on Browse or Choose file | J3Button's ring |
| J3FileInput | A shortened file name | 1 px solid v5 focus red, 2 px outside its edge |
| J3FileInput | Remove file | J3Button's ring |
| J3CopyButton | The copy button, icon-only or labelled | 1 px solid v5 focus red, 2 px outside its edge |
| J3CopyButton | The value viewport when it scrolls | J3ScrollArea's ring |
| J3ToggleButton | The standalone toggle | 1 px solid v5 focus red, 1 px outside its edge |
| J3ButtonGroup | Each enabled button, including a busy button or toggle (v5 heading on a primary button and a pressed primary or danger toggle) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Select | The listbox trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3TimePicker | The time trigger button | 1 px solid v5 focus red, 2 px outside its edge |
| J3Range | The slider handle (whose border clears while the ring shows) | 1 px solid v5 focus red, 1 px outside its edge |
| J3RangeSlider | The lower handle (whose border clears while the ring shows) | 1 px solid v5 focus red, 1 px outside its edge |
| J3RangeSlider | The upper handle (whose border clears while the ring shows) | 1 px solid v5 focus red, 1 px outside its edge |
| J3Multiselect | The multiple selection trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3TagInput | Each tag's remove button (when populated and editable) | 1 px solid v5 focus red, 0 px outside its edge |
| J3TagInput | The input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3InlineEdit | The read-mode edit trigger | J3Button's ring |
| J3DatePicker | The date input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3DatePicker | The clear ×, while a date is chosen | 1 px solid v5 focus red, 1 px inside its edge |
| J3DatePicker | The calendar trigger button | 1 px solid v5 focus red, 1 px inside its edge |
| J3MonthPicker | The month picker trigger button | 1 px solid v5 focus red, 1 px inside its edge |
| J3MonthPicker | The clear ×, while months are chosen | 1 px solid v5 focus red, 1 px inside its edge |
| J3FollowUpPicker | The follow-up trigger button | 1 px solid v5 focus red, 1 px inside its edge |
| J3FollowUpPicker | The clear ×, while a follow-up is chosen | 1 px solid v5 focus red, 1 px inside its edge |
| J3ColorField | The hex input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3ColorField | The open-picker button | 1 px solid v5 focus red, 1 px inside its edge |
| J3ColorField | The saturation and value plane (while open) | 1 px solid v5 focus red, 1 px inside its edge |
| J3ColorField | The swatches group's one tab stop: the selected swatch, else the first | 1 px solid v5 focus red, 3 px inside its edge |
| J3SplitButton | The main action button (focus red on the outline variant) | 1 px solid v5 heading, 1 px inside its edge |
| J3SplitButton | The menu trigger button (focus red on the outline variant) | 1 px solid v5 heading, 1 px inside its edge |
| J3IconButton | The button, a J3Button with no label | J3Button's ring |
| J3Link | The link (a disabled link has no destination and takes no focus) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Text | none | no focusable element of its own |
| J3RelativeTime | The time (tabindex 0) | 1 px solid v5 focus red, 2 px outside its edge |
| J3SkipLink | The link, shown while it has focus | 1 px solid v5 focus red, 2 px outside its edge |
| J3Breadcrumbs | Each level's link, or the parent link or button on a coarse pointer | 1 px solid v5 focus red, 2 px outside its edge |
| J3Breadcrumbs | The … button of collapsed levels | J3Button's ring |
| J3SidebarNav | An item of a flat list (items) | 1 px solid v5 focus red, 2 px outside its edge |
| J3SidebarNav | An item in a group | 1 px solid v5 focus red, 3 px inside its edge |
| J3SidebarNav | A group's title, the button that opens and closes it | 1 px solid v5 focus red, 3 px inside its edge |
| J3Prose | A Markdown link | 1 px solid v5 focus red, 2 px outside its edge |
| J3Prose | A copyable inline code chip | 1 px solid v5 focus red, 2 px outside its edge |
| J3Prose | A table's or code block's scroll area viewport, when its content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Splitter | The divider | 1 px solid v5 focus red, 2 px outside its edge |
| J3Page | Its scroll area's viewport, when height is set and the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3PageHeader | none | no focusable element of its own |
| J3CommandPalette | The close button (when open) | 1 px solid v5 focus red, 2 px outside its edge |
| J3CommandPalette | The search combobox (when open) | 1 px solid v5 active red border on the search box (no outline on the input) |
| J3CommandPalette | The clear button (when open with a query) | 1 px solid v5 focus red, 1 px inside its edge |
| J3CommandPalette | The body scroll area viewport, when the modal is shorter than its content (tabindex 0) | J3ScrollArea's ring |
| J3CommandPalette | The results scroll area viewport, when results overflow (tabindex 0) | J3ScrollArea's ring |
| J3Tabs | The tablist's one tab stop: the selected tab, else the first enabled tab | 1 px solid v5 focus red, 3 px inside its edge |
| J3AppBar | The version stamp (tabindex 0, while shown inline) | 1 px solid v5 focus red, 2 px outside its edge |
| J3AppBar | The fallback More popover trigger (when the bar overflows with no inline menu) | J3Button's ring |
| J3WorkspaceSwitcher | The listbox trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3Disclosure | The disclosure trigger button | 1 px solid v5 focus red, 1 px inside its edge |
| J3Tree | The tree's one tab stop: the focused or first enabled tree item | 1 px solid v5 focus red, 3 px inside its edge |
| J3Menu | The default trigger | J3Button's ring |
| J3Menu | A menu item (roving tabindex) | 1 px solid v5 focus red, 1 px inside its edge |
| J3Panel | The content, when the panel has a height and its content scrolls (the browser makes the scroller a tab stop) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Card | The link card (href) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Dialog | The close button (when open) | J3Button's ring |
| J3Dialog | The body scroll area viewport, when the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Drawer | The close button (when open) | J3Button's ring |
| J3Drawer | The body scroll area viewport, when the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3NavRail | An enabled destination button or link | 1 px solid v5 focus red, 2 px inside its edge |
| J3DockPanel | The close button (when open in docked mode) | J3Button's ring |
| J3DockPanel | The body scroll area viewport, when the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3ConfirmDialog | The close button (when open) | J3Button's ring |
| J3ConfirmDialog | The body scroll area viewport, when the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3ConfirmDialog | The safe action (when open) | J3Button's ring |
| J3ConfirmDialog | The danger confirm button (when open) | J3Button's ring |
| J3Pagination | An enabled pagination button (Previous, page number, Next, or Show more / Load more) | 1 px solid v5 focus red, 1 px inside its edge |
| J3Toolbar | The toolbar's one tab stop: the focused or active enabled tool button | 1 px solid v5 focus red, 1 px inside its edge |
| J3HoverCard | The close button (on the phone sheet, when open) | J3Button's ring |
| J3HoverCard | The card's scroll area viewport, when open and its content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3ShortcutsDialog | The close button (when open) | J3Button's ring |
| J3ShortcutsDialog | The body scroll area viewport, when the rows scroll (tabindex 0) | J3ScrollArea's ring |
| J3Badge | A toggle badge (when pressed is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Badge | The remove button (when removable) | J3Button's ring |
| J3Chip | A toggle chip (when pressed is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Chip | The remove button (when removable is set) | 1 px solid v5 focus red, 0 px outside its edge |
| J3Avatar | none | no focusable element of its own |
| J3Skeleton | none | no focusable element of its own |
| J3LoadingIndicator | none | no focusable element of its own |
| J3Progress | The retry button on a failed item | J3Button's ring |
| J3RouteProgress | none | no focusable element of its own |
| J3Money | none | no focusable element of its own |
| J3CurrencyCoin | none | no focusable element of its own |
| J3EmptyState | The inline details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3EmptyState | The inline Retry button | J3Button's ring |
| J3EmptyState | The inline Dismiss button | J3Button's ring |
| J3ErrorState | The Retry button (primary J3Button) | 1 px solid v5 focus red, 1 px outside its edge |
| J3ErrorState | The inline Retry button (tertiary J3Button) | J3Button's ring |
| J3ErrorState | The Show details toggle button | J3Button's ring |
| J3ErrorState | The Dismiss button | J3Button's ring |
| J3WaitState | The details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3WaitState | The Retry button | J3Button's ring |
| J3WaitState | The Dismiss button | J3Button's ring |
| J3Stat | none | no focusable element of its own |
| J3StatList | none | no focusable element of its own |
| J3DescriptionList | none | no focusable element of its own |
| J3Timeline | none | no focusable element of its own |
| J3Board | Each enabled task button (and each enabled ←/→ move button on coarse pointers) | J3Button's ring |
| J3Alert | The details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3Alert | The Retry button | J3Button's ring |
| J3Alert | The Dismiss button | J3Button's ring |
| J3Banner | The details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3Banner | The Retry button | J3Button's ring |
| J3Banner | The Dismiss button | J3Button's ring |
| J3Toast | The details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3Toast | The Retry button | J3Button's ring |
| J3Toast | The Dismiss button | J3Button's ring |
| J3Chart | The interactive chart surface (role slider) | 1 px solid v5 focus red, 2 px inside its edge |
| J3Chart | The accessible data table region, when its content overflows (tabindex 0) | 1 px solid v5 focus red, 2 px inside its edge |
| J3Chart | The View as table toggle button | J3Button's ring |
| J3Chart | The special-plot slider surface (multi-line, combo, waterfall, stacked, histogram, candlestick) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Chart | A horizontal bar row (hbar) | 1 px solid v5 focus red, 1 px inside its edge |
| J3Chart | A treemap tile (treemap) | 1 px solid v5 focus red, 1 px inside its edge |
| J3Chart | The interactive donut surface (role slider, when at least one drawable slice exists) | 1 px solid v5 focus red, 2 px inside its edge |
| J3Chart | Each enabled donut legend item button (donut) | J3Button's ring |
| J3List | The reorder grip (when sortable) | J3Button's ring |
| J3ListRow | The row action overlay (when interactive, href, or activate is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3ListRow | The mobile actions toggle (coarse pointer, when actions slot is set) | J3Button's ring |
| J3ActivityRow | The row action overlay (when interactive, href, or activate is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3ActivityRow | The mobile actions toggle (coarse pointer, when actions slot is set) | J3Button's ring |
| J3Sparkline | The interactive sparkline surface (role slider) | 1 px solid v5 focus red, 2 px inside its edge |
| J3StackBar | Each legend segment button (populated) | J3Button's ring |
| J3Gauge | none | no focusable element of its own |
| J3Latency | The recent-samples sparkline surface (when items contains at least one finite sample) | 1 px solid v5 focus red, 2 px inside its edge |
| J3Heatmap | The interactive heatmap surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Heatmap | The View as table toggle button | J3Button's ring |
| J3Funnel | The interactive funnel surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Funnel | The View as table toggle button | J3Button's ring |
| J3Gantt | The interactive schedule surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Gantt | The horizontal schedule scroll viewport on coarse pointers (tabindex 0) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Gantt | The View as table toggle button | J3Button's ring |
| J3MilestoneTrack | The interactive milestone track surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3MilestoneTrack | The View as table toggle button | J3Button's ring |
| J3UptimeBar | The interactive uptime history surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3UptimeBar | The View as table toggle button | J3Button's ring |
| J3Table | Its horizontal scroll area viewport, when columns overflow (tabindex 0) | J3ScrollArea's ring |
| J3DataTable | The toolbar search input (when filterable without inline column filters) | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3DataTable | The Show numbers switch | 1 px solid v5 focus red, 2 px outside its edge |
| J3DataTable | The bulk apply button (when rows are selected) | J3Button's ring |
| J3DataTable | The Clear selection button (when rows are selected) | J3Button's ring |
| J3DataTable | The select-all header checkbox (when selectRows is enabled; focus red while no row is selected) | 1 px solid v5 heading, 3 px inside its edge |
| J3DataTable | Each sortable column header button | 1 px solid v5 focus red, 3 px inside its edge |
| J3DataTable | Each enabled row selection checkbox (when selectRows is enabled; focus red while unchecked) | 1 px solid v5 heading, 3 px inside its edge |
| J3DataTable | The Next page button (when paginated) | 1 px solid v5 focus red, 1 px inside its edge |
| J3DataTable | The current page button (when paginated) | 1 px solid v5 focus red, 1 px inside its edge |
| J3DataTable | An inactive page button (when paginated) | 1 px solid v5 focus red, 1 px inside its edge |
| J3FilterBar | The search input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3FilterBar | The active quick-filter tab stop (when filters are provided) | 1 px solid v5 focus red, 3 px inside its edge |
| J3FilterBar | The Clear button | J3Button's ring |
| J3AgentGraph | Filter agents segmented control | 1 px solid v5 focus red, 1 px inside its edge |
| J3AgentGraph | View mode segmented control | 1 px solid v5 focus red, 1 px inside its edge |
| J3AgentGraph | Flagged attention jump button | 1 px solid v5 focus red, 1 px inside its edge |
| J3AgentGraph | Table fallback scroll container | 1 px solid v5 focus red, 1 px inside its edge |
| J3AgentGraph | Table fallback agent or tool button | 1 px solid v5 focus red, 1 px inside its edge |
| J3Graph | The Zoom out toolbar button (when controls is true) | J3Button's ring |
| J3Graph | The Zoom in toolbar button (when controls is true) | J3Button's ring |
| J3Graph | The Fit to view toolbar button (when controls is true) | J3Button's ring |
| J3Graph | Each routed edge group (tabindex 0; also highlights its label pill stroke) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Graph | The active node chip inside the graph plane (roving tabindex 0) | 1 px solid v5 focus red, 1 px inside its edge |
| J3NodeChip | The standalone node chip button | 1 px solid v5 focus red, 2 px outside its edge |
| J3FxRate | none | no focusable element of its own |
| J3FxConverter | The send amount input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3FxConverter | The source currency selector trigger | 1 px solid v5 focus red, 1 px inside its edge |
| J3FxConverter | The currency swap button | J3Button's ring |
| J3FxConverter | The target currency selector trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3FxConverter | The primary convert or refresh button | 1 px solid v5 focus red, 1 px outside its edge |
| J3TimeRange | The group's one tab stop: the chosen period, else the first enabled period | 1 px solid v5 focus red, 1 px inside its edge |
| J3AssetRow | The interactive asset row button | 1 px solid v5 focus red, 2 px outside its edge |
| J3Watchlist | The active market filter tab stop | 1 px solid v5 focus red, 3 px inside its edge |
| J3Watchlist | Each interactive tracked asset row button | 1 px solid v5 focus red, 2 px outside its edge |
| J3PriceChart | The interactive price chart slider (area canvas or candlestick plot) | 1 px solid v5 focus red, 2 px outside its edge |
| J3PriceChart | The time-range group's one tab stop (area mode) | 1 px solid v5 focus red, 1 px inside its edge |
| J3PriceChart | The View as table toggle button | J3Button's ring |
| J3Ledger | Its scroll area's viewport, when height is set and the list scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Ledger | Each movement row select button | 1 px solid v5 focus red, 2 px inside its edge |
| J3Ledger | A movement's evidence (with an address or an evidence listener) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Reconcile | Secondary or tertiary action button (Resolve, Unlink) | J3Button's ring |
| J3Reconcile | Primary action button (Confirm match, Find match) | 1 px solid v5 focus red, 1 px outside its edge |
| J3BalanceHero | The session privacy toggle button (in the live state) | J3Button's ring |
| J3AmountField | The Max shortcut button (when max is set) | J3Button's ring |
| J3AmountField | The amount input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3AmountField | The currency selector trigger (when multiple currencies are configured) | 1 px solid v5 focus red, 1 px inside its edge |
| J3AmountField | Each quick-amount preset button (when quickAmounts is set) | J3Button's ring |
| J3QuickActions | Each enabled circular action button | J3Button's ring |
| J3AllocationSplit | Each category row button | 1 px solid v5 focus red, 2 px outside its edge |
| J3AllocationSplit | The View as table toggle button | J3Button's ring |
| J3CashFlow | Each period column button | 1 px solid v5 focus red, 2 px outside its edge |
| J3CashFlow | The View as table toggle button | J3Button's ring |
| J3Budget | none | no focusable element of its own |
| J3PnLCalendar | The calendar heat-map slider surface (role slider) | 1 px solid v5 focus red, 2 px outside its edge |
| J3PnLCalendar | The View as table toggle button | J3Button's ring |
| J3PlatformMark | none | no focusable element of its own |
| J3BarcodeLabel | none | no focusable element of its own |
| J3DocumentCard | The document card | 1 px solid v5 focus red, 1 px outside its edge |
| J3DocumentCard | The selection checkbox | 1 px solid v5 focus red, 1 px outside its edge |
| J3DocumentCard | The press-and-hold reveal button (when redacted) | J3Button's ring |
| J3DocumentGallery | The filter search input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3DocumentGallery | The Type filter trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocumentGallery | The Status filter trigger | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocumentGallery | The layout segmented control's one tab stop | 1 px solid v5 focus red, 1 px inside its edge |
| J3DocumentGallery | The Compare selected button (when two or more documents are selected) | J3Button's ring |
| J3DocumentGallery | The Clear selection button (when one or more documents are selected) | J3Button's ring |
| J3DocumentGallery | The gallery scroll viewport (when rows overflow) | J3ScrollArea's ring |
| J3DocumentGallery | A rendered document card | 1 px solid v5 focus red, 1 px outside its edge |
| J3DocumentGallery | A rendered document card's selection checkbox | 1 px solid v5 focus red, 1 px outside its edge |
| J3FileBrowser | Each pinned place button (when places is set in classic mode) | 1 px solid v5 focus red, 1 px inside its edge |
| J3FileBrowser | The folder tree's one tab stop: the focused or first enabled tree item | 1 px solid v5 focus red, 3 px inside its edge |
| J3FileBrowser | The pane splitter handle (classic mode) | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocumentViewer | The Previous page button (when not on the first page) | J3Button's ring |
| J3DocumentViewer | The Next page button (when not on the last page) | J3Button's ring |
| J3DocumentViewer | The Zoom out button | J3Button's ring |
| J3DocumentViewer | The Zoom in button | J3Button's ring |
| J3DocumentViewer | The 1:1 button | J3Button's ring |
| J3DocumentViewer | The Fit button | J3Button's ring |
| J3DocumentViewer | The Rotate 90 degrees button | J3Button's ring |
| J3DocumentViewer | The Compare versions button (when comparePages has pages) | J3Button's ring |
| J3DocumentViewer | The Copy page text button | J3Button's ring |
| J3DocumentViewer | The Copy link button (when docId is set) | J3Button's ring |
| J3DocumentViewer | The Download PDF button | J3Button's ring |
| J3DocumentViewer | The Print document button | J3Button's ring |
| J3DocumentViewer | The ? button, which opens the shortcuts sheet | J3Button's ring |
| J3DocumentViewer | The Full screen button, which reads Exit in full screen | J3Button's ring |
| J3DocumentViewer | The search field (when Find is on) | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3DocumentViewer | The previous match button (when Find has matches) | J3Button's ring |
| J3DocumentViewer | The next match button (when Find has matches) | J3Button's ring |
| J3DocumentViewer | The search field's Clear button (when it has text) | 1 px solid v5 focus red, 1 px inside its edge |
| J3DocumentViewer | The Find text in document button | J3Button's ring |
| J3DocumentViewer | The thumbnail list's scroll viewport (when it overflows) | J3ScrollArea's ring |
| J3DocumentViewer | The current page's thumbnail button | J3Button's ring |
| J3DocumentViewer | The first page's thumbnail button | J3Button's ring |
| J3DocumentViewer | The last page's thumbnail button | J3Button's ring |
| J3DocumentViewer | A page's scroll viewport (when the page overflows) | J3ScrollArea's ring |
| J3DocumentViewer | The Retry button (in the error state) | 1 px solid v5 focus red, 1 px outside its edge |
| J3ImageViewer | The viewer itself (its ring moves 1 px inside in full screen) | 1 px solid v5 focus red, 2 px outside its edge |
| J3ImageViewer | The Zoom out button | J3Button's ring |
| J3ImageViewer | The Zoom in button | J3Button's ring |
| J3ImageViewer | The 1:1 button | J3Button's ring |
| J3ImageViewer | The Fit button | J3Button's ring |
| J3ImageViewer | The Rotate button | J3Button's ring |
| J3ImageViewer | The Info button (when the image has details) | J3Button's ring |
| J3ImageViewer | The ? button, which opens the shortcuts sheet | J3Button's ring |
| J3ImageViewer | The Full screen or Exit button | J3Button's ring |
| J3ImageViewer | The stage that pans and zooms the image | 1 px solid v5 focus red, 2 px outside its edge |
| J3ImageViewer | The Previous image button (when there is one) | J3Button's ring |
| J3ImageViewer | The Next image button (when there is one) | J3Button's ring |
| J3ImageViewer | The thumbnail strip's scroll area viewport, when it scrolls (tabindex 0) | J3ScrollArea's ring |
| J3ImageViewer | The first thumbnail | J3Button's ring |
| J3ImageViewer | A thumbnail between the first and the last | J3Button's ring |
| J3ImageViewer | The last thumbnail | J3Button's ring |
| J3Lightbox | The close button (when open) | J3Button's ring |
| J3Lightbox | The body scroll area viewport, when the content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Lightbox | The view that holds the image and takes focus on opening | 1 px solid v5 focus red, 2 px outside its edge |
| J3Lightbox | The Previous image button (when there is one) | J3Button's ring |
| J3Lightbox | The Next image button (when there is one) | J3Button's ring |
| J3RemoteFrame | The Send keys button (while connected) | J3Button's ring |
| J3RemoteFrame | The Rotate button (phone, while connected) | J3Button's ring |
| J3RemoteFrame | The Full screen button (while connected) | J3Button's ring |
| J3RemoteFrame | The Pause button (while connected) | J3Button's ring |
| J3RemoteFrame | Connect, Reconnect or Resume on the screen (its frame clears while the ring shows) | 1 px solid v5 focus red, 1 px outside its edge |
| J3SheetViewer | The workbook, where spreadsheet keys work (the ring moves to -1 px in full screen) | 1 px solid v5 focus red, 2 px outside its edge |
| J3SheetViewer | The Copy selection button | J3Button's ring |
| J3SheetViewer | The Copy sheet button | J3Button's ring |
| J3SheetViewer | The ? button, which opens the shortcuts sheet | J3Button's ring |
| J3SheetViewer | The Full screen button | J3Button's ring |
| J3SheetViewer | The grid's scroll viewport (when the sheet overflows) | J3ScrollArea's ring |
| J3SheetViewer | The sheet tabs' one tab stop (when the workbook has two or more sheets) | 1 px solid v5 focus red, 3 px inside its edge |
| J3TextViewer | The viewer, whose keys work while it or a control inside it has focus (the ring moves 1 px inside the edge in full screen) | 1 px solid v5 focus red, 2 px outside its edge |
| J3TextViewer | The Find in text input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3TextViewer | The Wrap button | J3Button's ring |
| J3TextViewer | The Lines button | J3Button's ring |
| J3TextViewer | The Copy text button | J3Button's ring |
| J3TextViewer | The ? button, which opens the shortcuts sheet | J3Button's ring |
| J3TextViewer | The Full screen button (Exit in full screen) | J3Button's ring |
| J3TextViewer | The text's scroll viewport (when the text overflows) | J3ScrollArea's ring |
| J3Code | The active header tab (when tabs are provided) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Code | The wrap toggle button in the header strip | 1 px solid v5 focus red, 3 px inside its edge |
| J3Code | The fullscreen toggle and exit button in the header strip (when not folded) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Code | The expand or collapse button in the header strip (when over 20 lines) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Code | The copy button in the header strip | 1 px solid v5 focus red, 3 px inside its edge |
| J3Code | Its scroll area's viewport when lines overflow, or the active tab panel (pre[role="tabpanel"][tabindex="0"]) when short and non-scrolling (both use a 3 px inset ring) | J3ScrollArea's ring |
| J3Code | The footer fold toggle button (when over 20 lines) | J3Button's ring |
| J3Code | An inline copyable code chip | 1 px solid v5 focus red, 2 px outside its edge |
| J3DiffView | Its scroll area's viewport, when the diff scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Terminal | Its scroll area's viewport, when the terminal scrolls (tabindex 0) | J3ScrollArea's ring |
| J3CodeEditor | The Copy source button in the toolbar | J3Button's ring |
| J3CodeEditor | Its scroll area's viewport, when the source scrolls (tabindex 0) | J3ScrollArea's ring |
| J3CodeEditor | The editable source textarea | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3CodeEditor | The Find toggle button in the toolbar | J3Button's ring |
| J3EditorSearch | The Find input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3EditorSearch | The Match case option button | J3Button's ring |
| J3EditorSearch | The Whole words option button | J3Button's ring |
| J3EditorSearch | The Regular expression option button | J3Button's ring |
| J3EditorSearch | The Previous match button | J3Button's ring |
| J3EditorSearch | The Next match button | J3Button's ring |
| J3EditorSearch | The Close search button | J3Button's ring |
| J3EditorSearch | The Replace input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3EditorSearch | The Replace button | J3Button's ring |
| J3EditorSearch | The Replace all button | J3Button's ring |
| J3EditorSearch | The Replace disclosure toggle | 1 px solid v5 focus red, 1 px inside its edge |
| J3LogViewer | The filter search input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3LogViewer | The Follow tail switch | 1 px solid v5 focus red, 2 px outside its edge |
| J3LogViewer | The log window viewport, when the list scrolls (tabindex 0) | J3ScrollArea's ring |
| J3JsonViewer | The active tree row (roving tabindex 0) | 1 px solid v5 focus red, 1 px inside its edge |
| J3JsonViewer | The Copy button (when copyable) | J3Button's ring |
| J3Diagnostics | Each diagnostic row button | 1 px solid v5 focus red, 1 px inside its edge |
| J3SettingsPanel | The settings search input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3SettingsPanel | Each section button | 1 px solid v5 focus red, 2 px outside its edge |
| J3SettingsPanel | The footer link (when its destination is safe) | 1 px solid v5 focus red, 2 px outside its edge |
| J3SettingsPanel | A switch row's J3Switch | 1 px solid v5 focus red, 2 px outside its edge |
| J3SettingsPanel | A button row's J3Button | J3Button's ring |
| J3SettingsPanel | The Reset button (while changes are unsaved) | J3Button's ring |
| J3SettingsPanel | The Save changes button (while changes are unsaved) | 1 px solid v5 focus red, 1 px outside its edge |
| J3ExampleFrame | The Show code / Hide code toggle button | J3Button's ring |
| J3ExampleFrame | The Open in Playground link (when playground is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocsSearch | The Search trigger button (opens J3CommandPalette) | J3Button's ring |
| J3VersionSwitch | The version switch trigger button (opens J3Menu) | J3Button's ring |
| J3PageActions | The Copy page as Markdown button | J3Button's ring |
| J3PageActions | The View as Markdown / View page toggle button | J3Button's ring |
| J3PageActions | The Edit on GitHub link (when editHref is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3PageActions | The Open in Playground link (when playground is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocsLayout | none | no focusable element of its own |
| J3DocsOutline | The current section link | 1 px solid v5 focus red, 2 px outside its edge |
| J3DocsOutline | Other section links | 1 px solid v5 focus red, 2 px outside its edge |
| J3Pager | The Previous destination link | 1 px solid v5 focus red, 2 px outside its edge |
| J3Pager | The Next destination link | 1 px solid v5 focus red, 2 px outside its edge |
| J3ApiTable | Its horizontal scroll area viewport, when the table scrolls (tabindex 0) | J3ScrollArea's ring |
| J3ApiTable | Each row's copyable name chip | 1 px solid v5 focus red, 2 px outside its edge |
| J3DosAndDonts | none | no focusable element of its own |
| J3Callout | none | no focusable element of its own |
| J3MessageBubble | A reply quote button | 1 px solid v5 focus red, 3 px inside its edge |
| J3MessageBubble | A media grid photo button | 1 px solid v5 focus red, 2 px inside its edge |
| J3MessageBubble | A validated link card anchor | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | The forward button | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | A reaction chip button | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | The Retry button on a failed message | J3Button's ring |
| J3MessageList | Its scroll area's viewport, when the thread scrolls (tabindex 0) | J3ScrollArea's ring |
| J3MessageList | The Load earlier button (when hasMore is set) | J3Button's ring |
| J3MessageList | A message selection checkbox (when selection is enabled) | 1 px solid v5 focus red, 4 px inside its edge |
| J3MessageList | The jump-to-latest button | 1 px solid v5 focus red, 2 px outside its edge |
| J3ChatRow | The conversation row hit button or link | 1 px solid v5 focus red, 3 px inside its edge |
| J3ChatRow | The mobile actions toggle (coarse pointer, when actions slot is set) | J3Button's ring |
| J3Composer | The emoji button inside the pill (when emoji is enabled) | J3Button's ring |
| J3Composer | The message draft textarea | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3Composer | The attach file button inside the pill (when attach is enabled) | J3Button's ring |
| J3Composer | The camera button inside the pill (when camera is enabled and draft is empty) | J3Button's ring |
| J3Composer | The primary record or send button beside the pill | 1 px solid v5 focus red, 1 px outside its edge |
