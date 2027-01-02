/**
 * Where each component draws its keyboard focus ring (spec focus.ring). A component's own ring is 1 px solid
 * v5 focus red (--color-v5-focus), shown on keyboard focus only, never after a mouse click; a part built from
 * another component draws that component's ring. The offset is in pixels: positive outside the part's border box,
 * negative inside it.
 *
 * Offsets are v1.38's exact values, measured in Chromium from the final cascade of the v1.38 distribution's
 * theme.css (checked against its SHA256SUMS) with v1.38's markup for each part:
 * - the scroll area's .viewport: -3 px (inside, so a ring on a clipped viewport is never cut off);
 * - the thumbnail's button.j3-thumb: 2 px (outside, the default);
 * - J3Button's button.btn: 2 px for secondary, tertiary and danger, and 1 px for primary, whose frame turns
 *   transparent while the ring shows (theme.css:1512);
 * - the text field's clear button (.input-box > .btn.icon-only): -1 px (inside).
 *
 * A field's own control draws no ring (spec focus.ring, field.look): the frame its part names, the field's box, turns
 * its 1 px border v5 active red on any focus, keyboard or pointer, inside the same box (v1.38 .input-box:focus-within
 * and .j3-scroll-input:focus-within, outline none).
 *
 * A component with no parts adds no focusable element of its own. A part with ring null is a programmatic focus
 * target (tabindex -1) and shows no ring. A part whose ring is another component's name draws that component's ring.
 * ink "heading" marks a ring that sits on or crosses a red fill, where it is v5 heading instead of focus red.
 */
export type J3FocusRing =
  | { offset: number; ink?: "heading" }
  | { frame: string }
  | { border: string; target: string }
  | null
  | "J3Button"
  | "J3ScrollArea";

export interface J3FocusPart {
  /** What the part is, for the docs. */
  part: string;
  /** The part's selector inside the component's root element, for the check. */
  selector: string;
  ring: J3FocusRing;
  /** False when the part is a keyboard-triggered fallback (tabindex -1) kept out of Tab order. */
  tabStop?: boolean;
  /** Rendered only on coarse pointers (pointer: coarse). */
  coarse?: true;
}

export const focusRings = {
  J3Cluster: [],
  J3Grid: [],
  J3Icon: [],
  J3Kbd: [],
  J3Match: [],
  J3Popover: [
    { part: "The default trigger", selector: ".j3-popover-trigger > .j3-button", ring: "J3Button" },
    { part: "The panel, focused when it has no control of its own (tabindex -1)", selector: ".j3-popover-panel", ring: null },
    { part: "The panel's scroll area viewport, when its content scrolls (tabindex 0)", selector: ".j3-popover-panel .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3Provider: [],
  J3ScrollArea: [
    { part: "The viewport, when its content scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: { offset: -3 } },
  ],
  J3Stack: [],
  J3Status: [],
  J3Thumbnail: [
    { part: "The zoom button", selector: "button.j3-thumbnail", ring: { offset: 2 } },
  ],
  J3Tooltip: [],
  J3VirtualList: [
    { part: "Its scroll area's viewport, when the list scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // C1 components (C1 coordinator).
  J3Button: [
    { part: "The button (secondary, tertiary and danger)", selector: "button.j3-button:not(.j3-button--primary)", ring: { offset: 2 } },
    { part: "A primary button, whose frame clears while the ring shows", selector: "button.j3-button--primary", ring: { offset: 1 } },
  ],
  J3Field: [],
  J3Fieldset: [],
  // v1.38 html:1006 (.j3-check [role=checkbox]:focus-visible), measured on the real J3Checkbox under Tab.
  J3Checkbox: [
    { part: "The row's button: the box and its label", selector: "button.j3-checkbox-control", ring: { offset: 1 } },
  ],
  // v1.38 html:3453 (.toggle[role=switch]:focus-visible, outline-offset 2px !important), measured on the real J3Switch.
  J3Switch: [
    { part: "The switch row: the track and its label", selector: "button.j3-switch", ring: { offset: 2 } },
  ],
  J3Wizard: [
    { part: "Back", selector: ".j3-wizard-actions > button:first-child", ring: { offset: 2 } },
    { part: "Next or Finish", selector: ".j3-wizard-actions > button:last-child", ring: { offset: 1 } },
    { part: "The step body, focused when all actions become disabled (tabindex -1, out of Tab order)", selector: ".j3-wizard-body", ring: { offset: -1 }, tabStop: false },
  ],
  J3TextField: [
    { part: "The input", selector: ".j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The clear ×, while there is a value to clear", selector: ".j3-text-field-clear", ring: { offset: -1 } },
  ],
  J3Textarea: [
    { part: "The textarea", selector: ".j3-textarea-input", ring: { frame: ".j3-textarea-box" } },
  ],
  // Measured on v1.38 like the entries above: the stepper and the search box turn their frame v5 active on any focus
  // inside them (.stepper:focus-within, .input-box:focus-within); the search clear × (.input-box > .btn.icon-only) is -1 px.
  J3NumberField: [
    { part: "The input (the − and + buttons sit outside the tab order)", selector: ".j3-number-field-input", ring: { frame: ".j3-number-field-box" } },
  ],
  J3SearchField: [
    { part: "The input", selector: ".j3-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The clear ×, while there is a query to clear", selector: ".j3-search-field .j3-text-field-clear", ring: { offset: -1 } },
  ],
  // v1.38 html:1480 (.j3-rad[role=radio]:focus-visible, outline-offset 1px !important), measured on the real J3RadioGroup
  // under Tab: the ring goes around the whole row. One tab stop: the chosen row, else the first enabled one.
  J3RadioGroup: [
    { part: "The group's one tab stop: the chosen row, else the first enabled row", selector: 'button.j3-radio[tabindex="0"]', ring: { offset: 1 } },
  ],
  // v1.38 html:3596 (segments button:focus-visible, outline-offset -1px !important; A14 inset inside groups), measured on
  // the real J3Segmented under Tab. One tab stop: the chosen segment, else the first enabled one.
  J3Segmented: [
    { part: "The group's one tab stop: the chosen segment, else the first enabled segment", selector: 'button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
  ],
  J3FileInput: [
    { part: "The native file input, with the ring drawn on Browse or Choose file", selector: ".j3-file-input-picker input", ring: "J3Button" },
    { part: "A shortened file name", selector: ".j3-file-input-name > [tabindex]", ring: { offset: 2 } },
    { part: "Remove file", selector: ".j3-file-input .j3-button[aria-label]", ring: "J3Button" },
  ],
  J3CopyButton: [
    { part: "The copy button, icon-only or labelled", selector: "button.j3-button", ring: { offset: 2 } },
    { part: "The value viewport when it scrolls", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3ToggleButton: [
    { part: "The standalone toggle", selector: "button.j3-toggle-button", ring: { offset: 1 } },
  ],
  J3ButtonGroup: [
    { part: "Each enabled button, including a busy button or toggle (v5 heading on a primary button and a pressed primary or danger toggle)", selector: ".j3-button-group > button.j3-button:not(:disabled)", ring: { offset: -3 } },
  ],
  J3Select: [
    { part: "The listbox trigger", selector: ".j3-select-trigger", ring: { offset: 2 } },
  ],
  // v1.38 html:1451+late focus rule (.btn.j3-clock:focus-visible, outline-offset 2px), measured on the real J3TimePicker.
  J3TimePicker: [
    { part: "The time trigger button", selector: "button.j3-time-picker-trigger", ring: { offset: 2 } },
  ],
  // v1.38 html:1521 (.j3-track button[role=slider]:focus-visible, outline-offset 1px !important, border-color transparent)
  // with html:3434 (outline 1px solid var(--focus) !important).
  J3Range: [
    { part: "The slider handle (whose border clears while the ring shows)", selector: "button.j3-range-thumb", ring: { offset: 1 } },
  ],
  J3RangeSlider: [
    { part: "The lower handle (whose border clears while the ring shows)", selector: "button.j3-range-slider-thumb--min", ring: { offset: 1 } },
    { part: "The upper handle (whose border clears while the ring shows)", selector: "button.j3-range-slider-thumb--max", ring: { offset: 1 } },
  ],
  J3Multiselect: [
    { part: "The multiple selection trigger", selector: ".j3-multiselect-trigger", ring: { offset: 2 } },
  ],
  J3TagInput: [
    { part: "Each tag's remove button (when populated and editable)", selector: ".j3-chip-remove", ring: { offset: 0 } },
    { part: "The input", selector: ".j3-tag-input-input", ring: { frame: ".j3-tag-input-box" } },
  ],
  J3InlineEdit: [
    { part: "The read-mode edit trigger", selector: "button.j3-inline-edit-trigger", ring: "J3Button" },
  ],
  // v1.38 html:1447 (.j3-date .field .input-box:has(>input:focus)), :1355/:1697 (.j3-date .input-box .j3-date-end:focus-visible, -1px).
  J3DatePicker: [
    { part: "The date input", selector: ".j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The clear ×, while a date is chosen", selector: ".j3-text-field-clear", ring: { offset: -1 } },
    { part: "The calendar trigger button", selector: "button.j3-date-picker-trigger", ring: { offset: -1 } },
  ],
  J3MonthPicker: [
    { part: "The month picker trigger button", selector: "button.j3-month-picker-trigger", ring: { offset: -1 } },
    { part: "The clear ×, while months are chosen", selector: "button.j3-month-picker-clear", ring: { offset: -1 } },
  ],
  J3FollowUpPicker: [
    { part: "The follow-up trigger button", selector: "button.j3-follow-up-picker-trigger", ring: { offset: -1 } },
    { part: "The clear ×, while a follow-up is chosen", selector: "button.j3-follow-up-picker-clear", ring: { offset: -1 } },
  ],
  // v1.38 html:1447 (hex input frame), html:1451 (.j3-open-picker -1 px), html:3437 (.j3-swatch -3 px).
  J3ColorField: [
    { part: "The hex input", selector: ".j3-color-field-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The open-picker button", selector: "button.j3-color-field-open", ring: { offset: -1 } },
    { part: "The saturation and value plane (while open)", selector: ".j3-color-field-sv", ring: { offset: -1 } },
    { part: "The swatches group's one tab stop: the selected swatch, else the first", selector: 'button.j3-color-field-swatch[tabindex="0"]', ring: { offset: -3 } },
  ],
  // v1.38 html:3596 (.j3-split-button button:focus-visible, outline-offset -1px !important; SPEC A14 inset inside joined rows).
  J3SplitButton: [
    { part: "The main action button (focus red on the outline variant)", selector: "button.j3-split-button-main", ring: { offset: -1, ink: "heading" } },
    { part: "The menu trigger button (focus red on the outline variant)", selector: "button.j3-split-button-trigger", ring: { offset: -1, ink: "heading" } },
  ],
  // J3IconButton is a J3Button and draws its ring (v1.38: 2 px out on the tertiary and secondary specimens, by a real
  // Tab). Inside a table, menu or button row v1.38 insets a .btn ring 3 px (html:3454) and inside a toolbar row 1 px
  // (html:3596), measured -3 px on J3DataTable's filter-clear button; its toolbars and menus hold no icon button. Those
  // insets belong to the containers, which come later. J3Link: 2 px out (html:1007), by a real Tab on the standalone
  // and the prose link.
  J3IconButton: [
    { part: "The button, a J3Button with no label", selector: "button.j3-icon-button", ring: "J3Button" },
  ],
  J3Link: [
    { part: "The link (a disabled link has no destination and takes no focus)", selector: "a.j3-link[href]", ring: { offset: 2 } },
  ],
  // C2 components (C2 coordinator).
  J3Text: [],
  J3RelativeTime: [
    { part: "The time (tabindex 0)", selector: "time.j3-relative-time-label", ring: { offset: 2 } },
  ],
  // Links take v1.38's link ring, 1 px solid at 2 px outside (html:3424), measured on the skip link and a trail link.
  J3SkipLink: [
    { part: "The link, shown while it has focus", selector: "a.j3-skip-link", ring: { offset: 2 } },
  ],
  J3Breadcrumbs: [
    { part: "Each level's link, or the parent link or button on a coarse pointer", selector: ":is(a.j3-breadcrumbs-link, button.j3-breadcrumbs-parent)", ring: { offset: 2 } },
    { part: "The … button of collapsed levels", selector: ".j3-breadcrumbs-more button.j3-icon-button", ring: "J3Button" },
  ],
  // J3SidebarNav: v1.38's final cascade (A15): a flat list's row (.j3-side > button) rings 2 px outside, as J3Button;
  // every row of a list of groups (.docnav button, a) rings 3 px inside (html body .docnav *:focus-visible).
  J3SidebarNav: [
    { part: "An item of a flat list (items)", selector: ".j3-sidebar-nav:not(.j3-sidebar-nav--groups) > .j3-sidebar-nav-item", ring: { offset: 2 } },
    { part: "An item in a group", selector: ".j3-sidebar-nav-rows .j3-sidebar-nav-item", ring: { offset: -3 } },
    { part: "A group's title, the button that opens and closes it", selector: ".j3-sidebar-nav-title", ring: { offset: -3 } },
  ],
  J3Prose: [
    { part: "A Markdown link", selector: "a.j3-prose-link", ring: { offset: 2 } },
    { part: "A copyable inline code chip", selector: "code[data-copy-chip]", ring: { offset: 2 } },
    { part: "A table's or code block's scroll area viewport, when its content scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3Splitter: [
    { part: "The divider", selector: ".j3-splitter-handle", ring: { offset: 2 } },
  ],
  J3Page: [
    { part: "Its scroll area's viewport, when height is set and the content scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3PageHeader: [],
  // While closed J3CommandPalette renders no trigger or page tab stop; when open its Close button draws a 2 px ring,
  // the search combobox highlights its search box border in v5 active red, Clear draws a -1 px inset ring, and
  // overflowing results draw J3ScrollArea's -3 px ring.
  J3CommandPalette: [
    { part: "The close button (when open)", selector: "button.j3-command-palette-close", ring: { offset: 2 } },
    {
      part: "The search combobox (when open)",
      selector: "input.j3-command-palette-input",
      ring: {
        border: "1 px solid v5 active red border on the search box (no outline on the input)",
        target: ".j3-command-palette-input-box",
      },
    },
    { part: "The clear button (when open with a query)", selector: "button.j3-command-palette-clear", ring: { offset: -1 } },
    {
      part: "The body scroll area viewport, when the modal is shorter than its content (tabindex 0)",
      selector: ".j3-command-palette-body > .j3-scroll-area-viewport",
      ring: "J3ScrollArea",
    },
    {
      part: "The results scroll area viewport, when results overflow (tabindex 0)",
      selector: ".j3-command-palette-scroll > .j3-scroll-area-viewport",
      ring: "J3ScrollArea",
    },
  ],
  // v1.38 html:3428 (.j3-row *:focus-visible, outline-offset -3px !important), measured on the real J3Tabs under Tab.
  // One tab stop: the selected tab, else the first enabled one.
  J3Tabs: [
    { part: "The tablist's one tab stop: the selected tab, else the first enabled tab", selector: 'button.j3-tabs-tab[tabindex="0"]', ring: { offset: -3 } },
  ],
  // v1.38 html:1128 (.j3-bar .j3-stamp-host small:focus-visible, outline-offset 2px) and J3Button fallback More trigger.
  J3AppBar: [
    {
      part: "The version stamp (tabindex 0, while shown inline)",
      selector: '.j3-app-bar-row:not([data-fit="more"], [data-fit="dense"], [data-fit^="fallback"]) small.j3-app-bar-version',
      ring: { offset: 2 },
    },
    {
      part: "The fallback More popover trigger (when the bar overflows with no inline menu)",
      selector: '.j3-app-bar-row[data-fit^="fallback"] .j3-app-bar-stamp-fallback .j3-button',
      ring: "J3Button",
    },
  ],
  // v1.38 html:1454 on the select field it is built from; the open list's options draw J3Select's own ring.
  J3WorkspaceSwitcher: [
    { part: "The listbox trigger", selector: ".j3-select-trigger", ring: { offset: 2 } },
  ],
  // v1.38 html:4677/4703 (.j3-fold-btn:focus-visible, outline-offset -1px !important), measured on J3Disclosure under Tab.
  J3Disclosure: [
    { part: "The disclosure trigger button", selector: "button.j3-disclosure-trigger", ring: { offset: -1 } },
  ],
  // v1.38 html:3437 (.j3-option:focus-visible, outline-offset -3px !important), measured on J3Tree under Tab.
  // One tab stop: the focused or first enabled treeitem.
  J3Tree: [
    { part: "The tree's one tab stop: the focused or first enabled tree item", selector: 'button.j3-tree-option[tabindex="0"]', ring: { offset: -3 } },
  ],
  J3Menu: [
    { part: "The default trigger", selector: ".j3-popover-trigger > .j3-button", ring: "J3Button" },
    { part: "A menu item (roving tabindex)", selector: '[role="menuitem"]', ring: { offset: -1 } },
  ],
  J3Panel: [
    { part: "The content, when the panel has a height and its content scrolls (the browser makes the scroller a tab stop)", selector: ".j3-panel-body", ring: { offset: -3 } },
  ],
  J3Card: [
    { part: "The link card (href)", selector: "a.j3-card", ring: { offset: 2 } },
  ],
  // While closed J3Dialog and J3Drawer add no page tab stop; when open the header Close button is a tertiary J3Button
  // (2 px ring) and an overflowing body draws J3ScrollArea's -3 px ring.
  J3Dialog: [
    { part: "The close button (when open)", selector: "button.j3-dialog-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the content scrolls (tabindex 0)", selector: ".j3-dialog-body > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3Drawer: [
    { part: "The close button (when open)", selector: "button.j3-dialog-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the content scrolls (tabindex 0)", selector: ".j3-dialog-body > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3NavRail: [
    { part: "An enabled destination button or link", selector: ".j3-nav-rail-btn:not(:disabled):not(.j3-nav-rail-btn--disabled)", ring: { offset: -2 } },
  ],
  J3DockPanel: [
    { part: "The close button (when open in docked mode)", selector: "button.j3-dock-panel-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the content scrolls (tabindex 0)", selector: ".j3-dock-panel-body .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // A standard confirm button is a primary J3Button, so it draws J3Button's primary ring (1 px outside) instead.
  J3ConfirmDialog: [
    { part: "The close button (when open)", selector: "button.j3-dialog-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the content scrolls (tabindex 0)", selector: ".j3-dialog-body > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The safe action (when open)", selector: ".j3-dialog-footer > button.j3-button--secondary", ring: "J3Button" },
    { part: "The danger confirm button (when open)", selector: ".j3-dialog-footer > button.j3-button--danger", ring: "J3Button" },
  ],
  // v1.38 html:3596 (.j3-pagination .j3-btn:focus-visible, outline-offset -1px inset inside the joined strip).
  J3Pagination: [
    { part: "An enabled pagination button (Previous, page number, Next, or Show more / Load more)", selector: "button.j3-button:not(:disabled)", ring: { offset: -1 } },
  ],
  // v1.38 html:3596 (.j3-toolbar > .j3-btn:focus-visible, outline-offset -1px inset; one roving tab stop).
  J3Toolbar: [
    { part: "The toolbar's one tab stop: the focused or active enabled tool button", selector: 'button.j3-toolbar-item[tabindex="0"]', ring: { offset: -1 } },
  ],
  // The wrapper adds no tab stop. Close is drawn only on the coarse-pointer bottom sheet.
  J3HoverCard: [
    { part: "The close button (on the phone sheet, when open)", selector: "button.j3-hovercard-close", ring: "J3Button" },
    { part: "The card's scroll area viewport, when open and its content scrolls (tabindex 0)", selector: ".j3-hovercard-scroll > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // Closed, J3ShortcutsDialog adds no tab stop. Open, it has J3Dialog's two and no other: the rows and keys are text.
  J3ShortcutsDialog: [
    { part: "The close button (when open)", selector: "button.j3-dialog-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the rows scroll (tabindex 0)", selector: ".j3-dialog-body > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // C3 components (C3 coordinator).
  J3Badge: [
    { part: "A toggle badge (when pressed is set)", selector: "button.j3-badge", ring: { offset: 2 } },
    { part: "The remove button (when removable)", selector: ".j3-badge-remove", ring: "J3Button" },
  ],
  J3Chip: [
    { part: "A toggle chip (when pressed is set)", selector: "button.j3-chip", ring: { offset: 2 } },
    { part: "The remove button (when removable is set)", selector: "button.j3-chip-remove", ring: { offset: 0 } },
  ],
  J3Avatar: [],
  J3Skeleton: [],
  J3LoadingIndicator: [],
  J3Progress: [
    { part: "The retry button on a failed item", selector: ".j3-progress-item-actions > .j3-button", ring: "J3Button" },
  ],
  J3RouteProgress: [],
  J3Money: [],
  J3CurrencyCoin: [],
  J3EmptyState: [
    { part: "The inline details toggle button", selector: "button.j3-empty-state-details-toggle", ring: { offset: -1 } },
    { part: "The inline Retry button", selector: "button.j3-empty-state-retry", ring: "J3Button" },
    { part: "The inline Dismiss button", selector: "button.j3-empty-state-close", ring: "J3Button" },
  ],
  J3ErrorState: [
    { part: "The Retry button (primary J3Button)", selector: "button.j3-error-state-retry", ring: { offset: 1 } },
    { part: "The inline Retry button (tertiary J3Button)", selector: "button.j3-error-state-quiet-retry", ring: "J3Button" },
    { part: "The Show details toggle button", selector: "button.j3-error-state-toggle", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-error-state-close", ring: "J3Button" },
  ],
  // Private inline details toggle matches v1.38 html:4677 (outline-offset -1 px); swapped for J3Disclosure when C2-10 lands.
  J3WaitState: [
    { part: "The details toggle button", selector: "button.j3-wait-state-details-toggle", ring: { offset: -1 } },
    { part: "The Retry button", selector: "button.j3-wait-state-retry", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-wait-state-close", ring: "J3Button" },
  ],
  J3Stat: [],
  J3StatList: [],
  J3DescriptionList: [],
  J3Timeline: [],
  J3Board: [
    {
      part: "Each enabled task button (and each enabled ←/→ move button on coarse pointers)",
      selector: ":is(button.j3-board-task, button.j3-board-move):not(:disabled)",
      ring: "J3Button",
    },
  ],
  // Private inline details toggle matches v1.38 html:4677 (outline-offset -1 px); swapped for J3Disclosure when C2-10 lands.
  J3Alert: [
    { part: "The details toggle button", selector: "button.j3-alert-details-toggle", ring: { offset: -1 } },
    { part: "The Retry button", selector: "button.j3-alert-retry", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-alert-close", ring: "J3Button" },
  ],
  J3Banner: [
    { part: "The details toggle button", selector: "button.j3-banner-details-toggle", ring: { offset: -1 } },
    { part: "The Retry button", selector: "button.j3-banner-retry", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-banner-close", ring: "J3Button" },
  ],
  J3Toast: [
    { part: "The details toggle button", selector: "button.j3-toast-details-toggle", ring: { offset: -1 } },
    { part: "The Retry button", selector: "button.j3-toast-retry", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-toast-close", ring: "J3Button" },
  ],
  J3Chart: [
    { part: "The interactive chart surface (role slider)", selector: "figure.j3-chart:not(.j3-chart--donut) > svg.j3-point", ring: { offset: -2 } },
    { part: "The accessible data table region, when its content overflows (tabindex 0)", selector: '.j3-plot-table-wrap[tabindex="0"]', ring: { offset: -2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
    { part: "The special-plot slider surface (multi-line, combo, waterfall, stacked, histogram, candlestick)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "A horizontal bar row (hbar)", selector: "button.j3-hbar", ring: { offset: -1 } },
    { part: "A treemap tile (treemap)", selector: ".j3-treemap button", ring: { offset: -1 } },
    { part: "The interactive donut surface (role slider, when at least one drawable slice exists)", selector: 'figure.j3-chart--donut > svg.j3-point[role="slider"]', ring: { offset: -2 } },
    { part: "Each enabled donut legend item button (donut)", selector: ".j3-donut-key > .j3-button:not(:disabled)", ring: "J3Button" },
  ],
  J3List: [
    { part: "The reorder grip (when sortable)", selector: ".j3-sort-grip", ring: "J3Button" },
  ],
  J3ListRow: [
    { part: "The row action overlay (when interactive, href, or activate is set)", selector: ".j3-row-action", ring: { offset: 2 } },
    { part: "The mobile actions toggle (coarse pointer, when actions slot is set)", selector: ".j3-row-more", ring: "J3Button", coarse: true },
  ],
  J3ActivityRow: [
    { part: "The row action overlay (when interactive, href, or activate is set)", selector: ".j3-row-action", ring: { offset: 2 } },
    { part: "The mobile actions toggle (coarse pointer, when actions slot is set)", selector: ".j3-row-more", ring: "J3Button", coarse: true },
  ],
  J3Sparkline: [
    { part: "The interactive sparkline surface (role slider)", selector: "svg.j3-point", ring: { offset: -2 } },
  ],
  J3StackBar: [
    { part: "Each legend segment button (populated)", selector: ".j3-stack-bar-legend > button.j3-button", ring: "J3Button" },
  ],
  J3Gauge: [],
  J3Latency: [
    { part: "The recent-samples sparkline surface (when items contains at least one finite sample)", selector: "figure.j3-chart > svg.j3-point", ring: { offset: -2 } },
  ],
  // Slider precedes toggle because focus.spec.mjs clicks closed parts sequentially on one specimen and clicking
  // View as table unmounts the slider surface; DOM Tab order puts View as table before the slider.
  J3Heatmap: [
    { part: "The interactive heatmap surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3Funnel: [
    { part: "The interactive funnel surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3Gantt: [
    { part: "The interactive schedule surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The horizontal schedule scroll viewport on coarse pointers (tabindex 0)", selector: ".j3-gantt-scroll > .j3-scroll-area-viewport", ring: { offset: -3 }, coarse: true },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3MilestoneTrack: [
    { part: "The interactive milestone track surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3UptimeBar: [
    { part: "The interactive uptime history surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3Table: [
    { part: "Its horizontal scroll area viewport, when columns overflow (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // The pager is J3Pagination, whose ring matches v1.38 html:3596 (outline-offset -1 px).
  // page-next precedes page-btn entries because focus.spec.mjs clicks closed parts sequentially on one specimen.
  J3DataTable: [
    { part: "The toolbar search input (when filterable without inline column filters)", selector: ".j3-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Show numbers switch", selector: "button.j3-switch", ring: { offset: 2 } },
    { part: "The bulk apply button (when rows are selected)", selector: ".j3-data-table-bulk > button.j3-data-table-bulk-apply", ring: "J3Button" },
    { part: "The Clear selection button (when rows are selected)", selector: ".j3-data-table-bulk > button.j3-data-table-bulk-clear", ring: "J3Button" },
    { part: "The select-all header checkbox (when selectRows is enabled; focus red while no row is selected)", selector: ".j3-table thead th button.j3-checkbox-control", ring: { offset: -3, ink: "heading" } },
    { part: "Each sortable column header button", selector: ".j3-table thead th > button.j3-table-sort-btn", ring: { offset: -3 } },
    { part: "Each enabled row selection checkbox (when selectRows is enabled; focus red while unchecked)", selector: ".j3-table tbody td button.j3-checkbox-control:not(:disabled)", ring: { offset: -3, ink: "heading" } },
    { part: "The Next page button (when paginated)", selector: ".j3-pagination > button.j3-pagination-next", ring: { offset: -1 } },
    { part: "The current page button (when paginated)", selector: '.j3-pagination .j3-pagination-page[aria-current="page"]', ring: { offset: -1 } },
    { part: "An inactive page button (when paginated)", selector: '.j3-pagination .j3-pagination-page:not([aria-current="page"])', ring: { offset: -1 } },
  ],
  J3FilterBar: [
    { part: "The search input", selector: ".j3-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The active quick-filter tab stop (when filters are provided)", selector: '.j3-tabs button.j3-tabs-tab[tabindex="0"]', ring: { offset: -3 } },
    { part: "The Clear button", selector: "button.j3-filter-bar-clear", ring: "J3Button" },
  ],
  J3AgentGraph: [
    { part: "Filter agents segmented control", selector: '[aria-label="Filter agents"] button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
    { part: "View mode segmented control", selector: '[aria-label="View mode"] button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
    { part: "Flagged attention jump button", selector: "button.j3-agent-graph-flag", ring: { offset: -1 } },
    { part: "Table fallback scroll container", selector: ".j3-agent-graph-table-wrap", ring: { offset: -1 } },
    { part: "Table fallback agent or tool button", selector: "button.j3-agent-graph-row-btn", ring: { offset: -1 } },
  ],
  J3Graph: [
    { part: "The Zoom out toolbar button (when controls is true)", selector: "button.j3-graph-zoom-out", ring: "J3Button" },
    { part: "The Zoom in toolbar button (when controls is true)", selector: "button.j3-graph-zoom-in", ring: "J3Button" },
    { part: "The Fit to view toolbar button (when controls is true)", selector: "button.j3-graph-fit", ring: "J3Button" },
    { part: "Each routed edge group (tabindex 0; also highlights its label pill stroke)", selector: "g.j3-graph-edge-group", ring: { offset: 2 } },
    { part: "The active node chip inside the graph plane (roving tabindex 0)", selector: 'button.j3-node-chip[tabindex="0"]', ring: { offset: -1 } },
  ],
  J3NodeChip: [
    { part: "The standalone node chip button", selector: "button.j3-node-chip", ring: { offset: 2 } },
    ],
  J3FxRate: [],
  J3FxConverter: [
    { part: "The send amount input", selector: "input.j3-fxc-amt-input", ring: { frame: ".j3-fxc-amt-box" } },
    { part: "The source currency selector trigger", selector: ".j3-fxc-amt-cur .j3-select-trigger", ring: { offset: -1 } },
    { part: "The currency swap button", selector: "button.j3-fxc-swap", ring: "J3Button" },
    { part: "The target currency selector trigger", selector: ".j3-fxc-to-cur .j3-select-trigger", ring: { offset: 2 } },
    { part: "The primary convert or refresh button", selector: "button.j3-fxc-submit", ring: { offset: 1 } },
  ],
  J3TimeRange: [
    { part: "The group's one tab stop: the chosen period, else the first enabled period", selector: 'button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
  ],
  J3AssetRow: [
    { part: "The interactive asset row button", selector: "button.j3-asset-row--interactive", ring: { offset: 2 } },
  ],
  J3Watchlist: [
    { part: "The active market filter tab stop", selector: '.j3-tabs button.j3-tabs-tab[tabindex="0"]', ring: { offset: -3 } },
    { part: "Each interactive tracked asset row button", selector: "button.j3-asset-row--interactive", ring: { offset: 2 } },
  ],
  // Toggle is listed after slider and time-range stops so focus.spec.mjs clicks slider/range before toggling table view.
  J3PriceChart: [
    { part: "The interactive price chart slider (area canvas or candlestick plot)", selector: '.j3-price-chart-slider[role="slider"]', ring: { offset: 2 } },
    { part: "The time-range group's one tab stop (area mode)", selector: '.j3-time-range button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
    { part: "The View as table toggle button", selector: "button.j3-price-chart-toggle", ring: "J3Button" },
  ],
  J3Ledger: [
    { part: "Its scroll area's viewport, when height is set and the list scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "Each movement row select button", selector: "button.j3-ledger-select", ring: { offset: -2 } },
    { part: "A movement's evidence (with an address or an evidence listener)", selector: ".j3-ledger-ev", ring: { offset: 2 } },
  ],
  J3Reconcile: [
    { part: "Secondary or tertiary action button (Resolve, Unlink)", selector: ".j3-reconcile-actions > button.j3-button:not(.j3-button--primary)", ring: "J3Button" },
    { part: "Primary action button (Confirm match, Find match)", selector: ".j3-reconcile-actions > button.j3-button--primary", ring: { offset: 1 } },
  ],
  J3BalanceHero: [
    { part: "The session privacy toggle button (in the live state)", selector: "button.j3-balance-hero-eye", ring: "J3Button" },
  ],
  J3AmountField: [
    { part: "The Max shortcut button (when max is set)", selector: "button.j3-amount-field-max", ring: "J3Button" },
    { part: "The amount input", selector: "input.j3-amount-field-input", ring: { frame: ".j3-amount-field-box" } },
    { part: "The currency selector trigger (when multiple currencies are configured)", selector: ".j3-amount-field-cur .j3-select-trigger", ring: { offset: -1 } },
    { part: "Each quick-amount preset button (when quickAmounts is set)", selector: "button.j3-amount-field-chip", ring: "J3Button" },
  ],
  J3QuickActions: [
    { part: "Each enabled circular action button", selector: "button.j3-quick-actions-btn:not(:disabled)", ring: "J3Button" },
  ],
  // Interactive chart parts precede j3-plot-toggle because focus.spec.mjs clicks entries sequentially on one specimen
  // and clicking j3-plot-toggle switches to table view; Tab order is verified independently by DOM order.
  J3AllocationSplit: [
    { part: "Each category row button", selector: "button.j3-allocation-split-row", ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3CashFlow: [
    { part: "Each period column button", selector: "button.j3-cash-flow-col", ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  J3Budget: [],
  J3PnLCalendar: [
    { part: "The calendar heat-map slider surface (role slider)", selector: '.j3-plot-body[role="slider"]', ring: { offset: 2 } },
    { part: "The View as table toggle button", selector: "button.j3-plot-toggle", ring: "J3Button" },
  ],
  // C5 components (C5 coordinator).
  J3PlatformMark: [],
  J3BarcodeLabel: [],
  J3DocumentCard: [
    { part: "The document card", selector: 'section.j3-doc-card[tabindex="0"]', ring: { offset: 1 } },
    { part: "The selection checkbox", selector: ".j3-doc-card-check > .j3-checkbox > button.j3-checkbox-control", ring: { offset: 1 } },
    { part: "The press-and-hold reveal button (when redacted)", selector: "button.j3-doc-card-redact", ring: "J3Button" },
  ],
  J3DocumentGallery: [
    { part: "The filter search input", selector: ".j3-doc-gallery-toolbar .j3-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Type filter trigger", selector: ".j3-doc-gallery-type .j3-select-trigger", ring: { offset: 2 } },
    { part: "The Status filter trigger", selector: ".j3-doc-gallery-status .j3-select-trigger", ring: { offset: 2 } },
    { part: "The layout segmented control's one tab stop", selector: '.j3-doc-gallery-toolbar button.j3-segmented-option[tabindex="0"]', ring: { offset: -1 } },
    { part: "The Compare selected button (when two or more documents are selected)", selector: "button.j3-doc-gallery-compare", ring: "J3Button" },
    { part: "The Clear selection button (when one or more documents are selected)", selector: "button.j3-doc-gallery-clear", ring: "J3Button" },
    { part: "The gallery scroll viewport (when rows overflow)", selector: ".j3-doc-gallery-scroll > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "A rendered document card", selector: '.j3-doc-gallery-window section.j3-doc-card[tabindex="0"]', ring: { offset: 1 } },
    { part: "A rendered document card's selection checkbox", selector: ".j3-doc-gallery-window .j3-doc-card-check > .j3-checkbox > button.j3-checkbox-control", ring: { offset: 1 } },
  ],
  J3FileBrowser: [
    { part: "Each pinned place button (when places is set in classic mode)", selector: ".j3-files-places > button", ring: { offset: -1 } },
    { part: "The folder tree's one tab stop: the focused or first enabled tree item", selector: 'button.j3-tree-option[tabindex="0"]', ring: { offset: -3 } },
    { part: "The pane splitter handle (classic mode)", selector: ".j3-splitter-handle", ring: { offset: 2 } },
  ],
  // Find follows the search controls because focus.spec.mjs clicks entries in turn and pressing Find hides them;
  // Tab order is verified independently by DOM order.
  J3DocumentViewer: [
    { part: "The Previous page button (when not on the first page)", selector: "button.j3-doc-viewer-prev", ring: "J3Button" },
    { part: "The Next page button (when not on the last page)", selector: "button.j3-doc-viewer-next", ring: "J3Button" },
    { part: "The Zoom out button", selector: "button.j3-doc-viewer-zoom-out", ring: "J3Button" },
    { part: "The Zoom in button", selector: "button.j3-doc-viewer-zoom-in", ring: "J3Button" },
    { part: "The 1:1 button", selector: "button.j3-doc-viewer-actual", ring: "J3Button" },
    { part: "The Fit button", selector: "button.j3-doc-viewer-fit", ring: "J3Button" },
    { part: "The Rotate 90 degrees button", selector: "button.j3-doc-viewer-rotate", ring: "J3Button" },
    { part: "The Compare versions button (when comparePages has pages)", selector: "button.j3-doc-viewer-compare", ring: "J3Button" },
    { part: "The Copy page text button", selector: ".j3-doc-viewer-copy-text > button", ring: "J3Button" },
    { part: "The Copy link button (when docId is set)", selector: ".j3-doc-viewer-copy-link > button", ring: "J3Button" },
    { part: "The Download PDF button", selector: "button.j3-doc-viewer-download", ring: "J3Button" },
    { part: "The Print document button", selector: "button.j3-doc-viewer-print", ring: "J3Button" },
    { part: "The ? button, which opens the shortcuts sheet", selector: "button.j3-doc-viewer-help", ring: "J3Button" },
    { part: "The Full screen button, which reads Exit in full screen", selector: "button.j3-doc-viewer-screen", ring: "J3Button" },
    { part: "The search field (when Find is on)", selector: ".j3-doc-viewer-search .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The previous match button (when Find has matches)", selector: "button.j3-doc-viewer-match-prev:not(:disabled)", ring: "J3Button" },
    { part: "The next match button (when Find has matches)", selector: "button.j3-doc-viewer-match-next:not(:disabled)", ring: "J3Button" },
    { part: "The search field's Clear button (when it has text)", selector: ".j3-doc-viewer-search button.j3-text-field-clear", ring: { offset: -1 } },
    { part: "The Find text in document button", selector: "button.j3-doc-viewer-find", ring: "J3Button" },
    { part: "The thumbnail list's scroll viewport (when it overflows)", selector: '.j3-doc-viewer-rail > .j3-scroll-area-viewport[tabindex="0"]', ring: "J3ScrollArea" },
    { part: "The current page's thumbnail button", selector: 'button.j3-doc-viewer-thumb[aria-current="page"]', ring: "J3Button" },
    { part: "The first page's thumbnail button", selector: "button.j3-doc-viewer-thumb:first-child", ring: "J3Button" },
    { part: "The last page's thumbnail button", selector: "button.j3-doc-viewer-thumb:last-child", ring: "J3Button" },
    { part: "A page's scroll viewport (when the page overflows)", selector: '.j3-doc-viewer-view > .j3-scroll-area-viewport[tabindex="0"]', ring: "J3ScrollArea" },
    { part: "The Retry button (in the error state)", selector: "button.j3-error-state-retry", ring: { offset: 1 } },
  ],
  J3ImageViewer: [
    { part: "The viewer itself (its ring moves 1 px inside in full screen)", selector: "section.j3-image-viewer", ring: { offset: 2 } },
    { part: "The Zoom out button", selector: '.j3-image-viewer-tools > button[aria-label="Zoom out"]', ring: "J3Button" },
    { part: "The Zoom in button", selector: '.j3-image-viewer-tools > button[aria-label="Zoom in"]', ring: "J3Button" },
    { part: "The 1:1 button", selector: ".j3-image-viewer-tools > button:nth-child(4)", ring: "J3Button" },
    { part: "The Fit button", selector: ".j3-image-viewer-tools > button:nth-child(5)", ring: "J3Button" },
    { part: "The Rotate button", selector: '.j3-image-viewer-tools > button[aria-label="Rotate 90 degrees"]', ring: "J3Button" },
    { part: "The Info button (when the image has details)", selector: ".j3-image-viewer-tools > button:nth-child(7):not(:disabled)", ring: "J3Button" },
    { part: "The ? button, which opens the shortcuts sheet", selector: '.j3-image-viewer-tools > button[aria-label="Keyboard shortcuts"]', ring: "J3Button" },
    { part: "The Full screen or Exit button", selector: ".j3-image-viewer-tools > button:last-child", ring: "J3Button" },
    { part: "The stage that pans and zooms the image", selector: ".j3-image-viewer-stage", ring: { offset: 2 } },
    { part: "The Previous image button (when there is one)", selector: "button.j3-image-viewer-nav--previous", ring: "J3Button" },
    { part: "The Next image button (when there is one)", selector: "button.j3-image-viewer-nav--next", ring: "J3Button" },
    { part: "The thumbnail strip's scroll area viewport, when it scrolls (tabindex 0)", selector: ".j3-image-viewer-strip > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The first thumbnail", selector: "button.j3-image-viewer-thumb:first-child", ring: "J3Button" },
    { part: "A thumbnail between the first and the last", selector: "button.j3-image-viewer-thumb:not(:first-child, :last-child)", ring: "J3Button" },
    { part: "The last thumbnail", selector: "button.j3-image-viewer-thumb:last-child", ring: "J3Button" },
  ],
  // The focus fixture shows the lightbox inline (j3-specimen), as the docs do, so its parts are page tab stops there.
  J3Lightbox: [
    { part: "The close button (when open)", selector: "button.j3-dialog-close", ring: "J3Button" },
    { part: "The body scroll area viewport, when the content scrolls (tabindex 0)", selector: ".j3-dialog-body > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The view that holds the image and takes focus on opening", selector: ".j3-lightbox-view", ring: { offset: 2 } },
    { part: "The Previous image button (when there is one)", selector: "button.j3-lightbox-step--previous:not(:disabled)", ring: "J3Button" },
    { part: "The Next image button (when there is one)", selector: "button.j3-lightbox-step--next:not(:disabled)", ring: "J3Button" },
  ],
  J3RemoteFrame: [
    { part: "The Send keys button (while connected)", selector: '.j3-remote-frame-tools > button[aria-label="Send keys"]', ring: "J3Button" },
    { part: "The Rotate button (phone, while connected)", selector: '.j3-remote-frame-tools > button[aria-label="Rotate"]', ring: "J3Button" },
    { part: "The Full screen button (while connected)", selector: '.j3-remote-frame-tools > button[aria-label="Full screen"]', ring: "J3Button" },
    { part: "The Pause button (while connected)", selector: '.j3-remote-frame-tools > button:last-child', ring: "J3Button" },
    { part: "Connect, Reconnect or Resume on the screen (its frame clears while the ring shows)", selector: ".j3-remote-frame-action > button.j3-button", ring: { offset: 1 } },
  ],
  J3SheetViewer: [
    { part: "The workbook, where spreadsheet keys work (the ring moves to -1 px in full screen)", selector: 'section.j3-sheet-viewer[tabindex="0"]', ring: { offset: 2 } },
    { part: "The Copy selection button", selector: ".j3-sheet-viewer-actions > .j3-copy-button:nth-child(1) > button", ring: "J3Button" },
    { part: "The Copy sheet button", selector: ".j3-sheet-viewer-actions > .j3-copy-button:nth-child(2) > button", ring: "J3Button" },
    { part: "The ? button, which opens the shortcuts sheet", selector: "button.j3-sheet-viewer-help", ring: "J3Button" },
    { part: "The Full screen button", selector: "button.j3-sheet-viewer-full", ring: "J3Button" },
    { part: "The grid's scroll viewport (when the sheet overflows)", selector: ".j3-sheet-viewer-scroll > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The sheet tabs' one tab stop (when the workbook has two or more sheets)", selector: '.j3-tabs button.j3-tabs-tab[tabindex="0"]', ring: { offset: -3 } },
  ],
  J3TextViewer: [
    { part: "The viewer, whose keys work while it or a control inside it has focus (the ring moves 1 px inside the edge in full screen)", selector: 'section.j3-text-viewer[tabindex="0"]', ring: { offset: 2 } },
    { part: "The Find in text input", selector: ".j3-text-viewer-actions .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Wrap button", selector: "button.j3-text-viewer-wrap", ring: "J3Button" },
    { part: "The Lines button", selector: "button.j3-text-viewer-numbers", ring: "J3Button" },
    { part: "The Copy text button", selector: ".j3-text-viewer-actions > .j3-copy-button > button.j3-button", ring: "J3Button" },
    { part: "The ? button, which opens the shortcuts sheet", selector: "button.j3-text-viewer-help", ring: "J3Button" },
    { part: "The Full screen button (Exit in full screen)", selector: "button.j3-text-viewer-screen", ring: "J3Button" },
    { part: "The text's scroll viewport (when the text overflows)", selector: ".j3-text-viewer-scroll > .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // C6 components (C5/C6 coordinator).
  // fullscreen precedes expand because focus.spec.mjs clicks entries sequentially on one expanded specimen and
  // clicking expand folds the block, hiding fullscreen; Tab order is verified independently by DOM order.
  J3Code: [
    { part: "The active header tab (when tabs are provided)", selector: 'button.j3-code-tab[tabindex="0"]', ring: { offset: -3 } },
    { part: "The wrap toggle button in the header strip", selector: "button.j3-code-wrap", ring: { offset: -3 } },
    { part: "The fullscreen toggle and exit button in the header strip (when not folded)", selector: "button.j3-code-screen", ring: { offset: -3 } },
    { part: "The expand or collapse button in the header strip (when over 20 lines)", selector: "button.j3-code-expand", ring: { offset: -3 } },
    { part: "The copy button in the header strip", selector: ".j3-copy-button > button.j3-button", ring: { offset: -3 } },
    { part: 'Its scroll area\'s viewport when lines overflow, or the active tab panel (pre[role="tabpanel"][tabindex="0"]) when short and non-scrolling (both use a 3 px inset ring)', selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The footer fold toggle button (when over 20 lines)", selector: "button.j3-code-fold", ring: "J3Button" },
    { part: "An inline copyable code chip", selector: "code.j3-code--inline[data-copy-chip]", ring: { offset: 2 } },
  ],
  J3DiffView: [
    { part: "Its scroll area's viewport, when the diff scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3Terminal: [
    { part: "Its scroll area's viewport, when the terminal scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3CodeEditor: [
    { part: "The Copy source button in the toolbar", selector: ".j3-copy-button > button.j3-button", ring: "J3Button" },
    { part: "Its scroll area's viewport, when the source scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The editable source textarea", selector: "textarea.j3-code-editor-input", ring: { frame: ".j3-code-editor-view" } },
    { part: "The Find toggle button in the toolbar", selector: "button.j3-code-editor-find-btn", ring: "J3Button" },
  ],
  J3EditorSearch: [
    { part: "The Find input", selector: ".j3-editor-search-row:first-child .j3-editor-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Match case option button", selector: 'button.j3-editor-search-mode[aria-label="Match case"]', ring: "J3Button" },
    { part: "The Whole words option button", selector: 'button.j3-editor-search-mode[aria-label="Whole words"]', ring: "J3Button" },
    { part: "The Regular expression option button", selector: 'button.j3-editor-search-mode[aria-label="Regular expression"]', ring: "J3Button" },
    { part: "The Previous match button", selector: 'button.j3-editor-search-nav[aria-label="Previous match"]', ring: "J3Button" },
    { part: "The Next match button", selector: 'button.j3-editor-search-nav[aria-label="Next match"]', ring: "J3Button" },
    { part: "The Close search button", selector: "button.j3-editor-search-close", ring: "J3Button" },
    { part: "The Replace input", selector: ".j3-editor-search-replace-row .j3-editor-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Replace button", selector: "button.j3-editor-search-replace", ring: "J3Button" },
    { part: "The Replace all button", selector: "button.j3-editor-search-replace-all", ring: "J3Button" },
    { part: "The Replace disclosure toggle", selector: "button.j3-editor-search-toggle", ring: { offset: -1 } },
  ],
  J3LogViewer: [
    { part: "The filter search input", selector: ".j3-search-field .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "The Follow tail switch", selector: "button.j3-switch", ring: { offset: 2 } },
    { part: "The log window viewport, when the list scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3JsonViewer: [
    { part: "The active tree row (roving tabindex 0)", selector: '.j3-json-line[role="treeitem"][tabindex="0"]', ring: { offset: -1 } },
    { part: "The Copy button (when copyable)", selector: ".j3-json-actions .j3-button", ring: "J3Button" },
  ],
  J3Diagnostics: [
    { part: "Each diagnostic row button", selector: "button.j3-diagnostics-row", ring: { offset: -1 } },
  ],
  J3SettingsPanel: [
    { part: "The settings search input", selector: ".j3-settings-panel-nav .j3-text-field-input", ring: { frame: ".j3-text-field-box" } },
    { part: "Each section button", selector: "button.j3-settings-panel-item", ring: { offset: 2 } },
    { part: "The footer link (when its destination is safe)", selector: "a.j3-settings-panel-foot--link", ring: { offset: 2 } },
    { part: "A switch row's J3Switch", selector: ".j3-settings-panel-control > button.j3-switch", ring: { offset: 2 } },
    { part: "A button row's J3Button", selector: ".j3-settings-panel-control > button.j3-button", ring: "J3Button" },
    { part: "The Reset button (while changes are unsaved)", selector: ".j3-settings-panel-bar > button.j3-button--tertiary", ring: "J3Button" },
    { part: "The Save changes button (while changes are unsaved)", selector: ".j3-settings-panel-bar > button.j3-button--primary", ring: { offset: 1 } },
  ],
  J3ExampleFrame: [
    { part: "The Show code / Hide code toggle button", selector: "button.j3-example-frame-toggle", ring: "J3Button" },
    { part: "The Open in Playground link (when playground is set)", selector: "a.j3-example-frame-link", ring: { offset: 2 } },
  ],
  J3DocsSearch: [
    { part: "The Search trigger button (opens J3CommandPalette)", selector: "button.j3-docs-search-trigger", ring: "J3Button" },
  ],
  J3VersionSwitch: [
    { part: "The version switch trigger button (opens J3Menu)", selector: ".j3-popover-trigger > .j3-button", ring: "J3Button" },
  ],
  J3PageActions: [
    { part: "The Copy page as Markdown button", selector: ".j3-page-actions-copy > button.j3-button", ring: "J3Button" },
    { part: "The View as Markdown / View page toggle button", selector: "button.j3-page-actions-toggle", ring: "J3Button" },
    { part: "The Edit on GitHub link (when editHref is set)", selector: "a.j3-page-actions-edit", ring: { offset: 2 } },
    { part: "The Open in Playground link (when playground is set)", selector: "a.j3-page-actions-playground", ring: { offset: 2 } },
  ],
  J3DocsLayout: [],
  J3DocsOutline: [
    { part: "The current section link", selector: 'a.j3-docs-outline-link[href][aria-current="location"]', ring: { offset: 2 } },
    { part: "Other section links", selector: "a.j3-docs-outline-link[href]:not([aria-current])", ring: { offset: 2 } },
  ],
  J3Pager: [
    { part: "The Previous destination link", selector: "a.j3-pager-prev", ring: { offset: 2 } },
    { part: "The Next destination link", selector: "a.j3-pager-next", ring: { offset: 2 } },
  ],
  J3ApiTable: [
    { part: "Its horizontal scroll area viewport, when the table scrolls (tabindex 0)", selector: '.j3-scroll-area-viewport[tabindex="0"]', ring: "J3ScrollArea" },
    { part: "Each row's copyable name chip", selector: ".j3-api-table-name > code.j3-code--inline[data-copy-chip]", ring: { offset: 2 } },
  ],
  J3DosAndDonts: [],
  J3Callout: [],
  // C4 components (C4 coordinator).
  J3MessageBubble: [
    { part: "A reply quote button", selector: "button.j3-message-bubble-quote", ring: { offset: -3 } },
    { part: "A media grid photo button", selector: "button.j3-message-bubble-media-cell", ring: { offset: -2 } },
    { part: "A validated link card anchor", selector: "a.j3-message-bubble-link-card", ring: { offset: 2 } },
    { part: "The forward button", selector: "button.j3-message-bubble-forward", ring: { offset: 2 } },
    { part: "A reaction chip button", selector: "button.j3-message-bubble-reaction", ring: { offset: 2 } },
    { part: "The Retry button on a failed message", selector: ".j3-message-bubble-failed-row > .j3-button", ring: "J3Button" },
  ],
  J3MessageList: [
    { part: "Its scroll area's viewport, when the thread scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The Load earlier button (when hasMore is set)", selector: "button.j3-message-list-older", ring: "J3Button" },
    { part: "A message selection checkbox (when selection is enabled)", selector: ".j3-message-list-slot > .j3-checkbox > button.j3-checkbox-control", ring: { offset: -4 } },
    { part: "The jump-to-latest button", selector: "button.j3-message-list-latest", ring: { offset: 2 } },
  ],
  J3ChatRow: [
    { part: "The conversation row hit button or link", selector: ".j3-chat-row-hit", ring: { offset: -3 } },
    { part: "The mobile actions toggle (coarse pointer, when actions slot is set)", selector: ".j3-row-more", ring: "J3Button", coarse: true },
  ],
  J3Composer: [
    { part: "The emoji button inside the pill (when emoji is enabled)", selector: "button.j3-composer-emoji", ring: "J3Button" },
    { part: "The message draft textarea", selector: "textarea.j3-composer-textarea", ring: { frame: ".j3-composer-pill" } },
    { part: "The attach file button inside the pill (when attach is enabled)", selector: "button.j3-composer-attach", ring: "J3Button" },
    { part: "The camera button inside the pill (when camera is enabled and draft is empty)", selector: "button.j3-composer-camera", ring: "J3Button" },
    { part: "The primary record or send button beside the pill", selector: "button.j3-composer-send", ring: { offset: 1 } },
  ],
} as const satisfies Record<string, readonly J3FocusPart[]>;

export type J3FocusTableComponent = keyof typeof focusRings;
