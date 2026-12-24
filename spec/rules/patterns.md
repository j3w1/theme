# Page patterns

## pattern.action-card

**Rule:** Action cards (drop zones, upload and import cards, empty states, connect cards): a 32 px lead icon
as tall as title + hint, no tile, in its own column; the text column on one left edge; the button on the
right, centred on the text (under the text on narrow screens). Hover and drag-over turn the icon red and the
frame soft red; the drag-over title reads "Drop to upload".

**Why:** the main action should be obvious from the icon.

**Do / Don't:** Do size the icon to the text block. Don't put the icon in a tile.

**Check:** `browser/states.spec.mjs`, `browser/file-input.spec.mjs`.

## pattern.action-rows

**Rule:** Action rows (docs example bars, card and dialog footers, table toolbars, page-head action rows,
code-block headers and the docs top bar) mirror their insets: 12 px from both ends in the example bar,
measured on ink. A → nudge stays inside the inset. Both example-bar actions rest rose and turn light on hover
and focus.

**Why:** a row that ends where it starts looks finished.

**Do / Don't:** Do measure the right inset on the last glyph. Don't let a nudge cross the inset.

**Check:** `browser/example-frame.spec.mjs`, review.

## pattern.states

**Rule:** Wait and error groups are centred both ways in their frame's content area: glyph centred over
centred text, at most 32 characters wide, within 1 px of centre; the same inside a finance card. An empty
state is the action card of `pattern.action-card`, placed centred in its frame, with its text on one left
edge. Inline variants stay on one line. Empty is never a skeleton: a chart or meter without data shows its
real resting shape (hairline track, "0" in neutral, one short caption); loading is the skeleton sweep.

**Why:** a state should look calm and finished, not broken.

**Do / Don't:** Do show "0" for empty. Don't show a skeleton for no data.

**Check:** `browser/states.spec.mjs`.

## pattern.page-integrity

**Rule:** No page shows an empty column, a misplaced block or a note that renders as code instead of text;
anatomy and accessibility notes are readable text. Any clipped content has a visible scroll cue.

**Why:** one broken block makes the whole page look unfinished.

**Do / Don't:** Do give every clipped area a cue. Don't leave a grid column empty on a page.

**Check:** site quality run; docs-lint in `scripts/site-check.mjs`.

## pattern.settings

**Rule:** Settings panel: search and grouped nav on the left (wine selected, help link pinned bottom); rows
are title + tag, caption description, control on the right and centred, inset hairlines; controls are switch,
quiet select, short field, segmented or quiet button; dependent rows indent 36 px and dim; search filters and
highlights; changes apply at once with "Saved"; drill-in on phones.

**Why:** one settings layout for every app.

**Do / Don't:** Do apply instantly. Don't add a Save button per row.

**Check:** `browser/settings-panel.spec.mjs`.

## pattern.phone

**Rule:** Every component page carries an "On phones" note in its Usage section. Phone patterns move and
regroup components, never resize them: pickers, menus and selects as bottom sheets with the same compact rows,
and a filter field on top from 5 options (it does not take the focus by itself); the command palette full
screen; scrolling tabs and chips with an edge fade; stacked table rows; API rows stacked (name and type on one
line when they fit, description below); swipe actions with visible alternatives; optional bottom tab bar;
toasts above bottom bars; breadcrumbs collapse to the parent; full-screen form dialogs with a sticky action
bar; tap-to-inspect charts; pinch and double-tap viewers; the sheet viewer selects by tap and long-press with
range handles; boards snap column by column; Gantt labels stay sticky; checklists keep the explanation aligned
to the label; "Load more" instead of page numbers.

**Why:** phones need different placement, not different components.

**Do / Don't:** Do turn a menu into a sheet. Don't enlarge its rows.

**Check:** site quality run, `browser/pagination-toolbar.spec.mjs`, review.

## pattern.dashboards

**Rule:** A Dashboards pattern page shows three invented dashboards (trade operations, shipping, developer
workboard) built only from existing components.

**Why:** it proves the kit composes without new private parts.

**Do / Don't:** Do use invented data. Don't add a component just for a dashboard.

**Check:** review.
